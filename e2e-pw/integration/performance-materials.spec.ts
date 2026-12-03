// ----------------------------------------------------------------------
// 팀 자료실 연동(team-materials T-11, 리드) — 실서버 + 로컬 DB. INT_SCENARIO 와 무관하게 돈다(팀 기능은 서버 TEAM_PASSWORD_KEY 필요).
// 대시보드 공연 상세 '자료실' 탭을 UI 로 고친 결과가 저장(관리 GET)과 팀 API 응답(GET /team-materials)에
// 같은 순서로 나오는지 본다 — AC-1(추가 → 그 종류 묶음 끝 · 새로고침 유지) · AC-2(▲▼ · 수정 · 종류 변경 · 삭제).
// 팀 응답은 홈페이지 BFF 를 거치지 않고 서버에 직접(중계 비밀 + 팀 Bearer) — 홈페이지 화면은 client 연동 스펙이 본다.
// 정리는 이 파일 접두사만(홈페이지 연동과 같은 DB).
// ----------------------------------------------------------------------
import { expect, test, type Page } from '@playwright/test';

import {
  adminApi,
  cleanupFixtures,
  fixturePrefix,
  INT_API_BASE_URL,
} from '@/e2e-pw/integration/support/integration-api';

const PREFIX = fixturePrefix('materials-admin');
const DRIVE = `https://drive.google.com/drive/folders/${PREFIX}`;
const RELAY = { 'x-relay-secret': process.env.INT_RELAY_SECRET ?? '' };

type Kind = 'SCRIPT' | 'SCORE' | 'MR' | 'AR' | 'OTHER';

interface Created {
  id: string;
}
interface TeamItem {
  username: string;
  password: string | null;
}
interface MaterialList {
  items: { title: string; kind: Kind }[];
}
interface TeamMaterialList {
  performanceTitle: string;
  items: { id: string; kind: Kind; title: string; url: string }[];
}

/** 접두사를 뗀 이름 */
const short = (title: string) => title.replace(PREFIX, '');

/** 보이는 묶음 종류 순서(표 tbody) */
function visibleKinds(page: Page): Promise<string[]> {
  return page
    .locator('[data-testid^="material-group-"]')
    .filter({ visible: true })
    .evaluateAll((nodes) =>
      nodes.map((node) =>
        (node.getAttribute('data-testid') ?? '').replace(/^material-group-/, '')
      )
    );
}

/** 보이는 묶음 하나의 행 이름 순서(▲ 버튼 aria-label "위로 — <이름>") */
function groupTitles(page: Page, kind: Kind): Promise<string[]> {
  return page
    .locator(`[data-testid="material-group-${kind}"]`)
    .filter({ visible: true })
    .locator('button[data-move-dir="-1"]')
    .evaluateAll(
      (buttons, prefix) =>
        buttons.map((button) =>
          (button.getAttribute('aria-label') ?? '')
            .replace(/^위로 — /, '')
            .replace(prefix, '')
        ),
      PREFIX
    );
}

/** 화면에 보이는 전체 순서 — 묶음 순서대로 펼친 이름 */
async function screenOrder(page: Page): Promise<string[]> {
  const kinds = (await visibleKinds(page)) as Kind[];
  const titles: string[] = [];
  for (const kind of kinds) titles.push(...(await groupTitles(page, kind)));
  return titles;
}

function rowButton(page: Page, label: string) {
  return page
    .getByRole('button', { name: label, exact: true })
    .filter({ visible: true });
}

async function chooseKind(page: Page, label: string) {
  await page.getByRole('dialog').getByRole('combobox').click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

test.describe('팀 자료실 관리 — 실서버(team-materials)', () => {
  test.describe.configure({ mode: 'serial' });

  let performanceId = '';
  let teamToken = '';

  /** 저장된 순서(관리 GET = sort_order) */
  async function savedTitles(): Promise<string[]> {
    const list = await adminApi<MaterialList>(
      'GET',
      `/admin/performances/${performanceId}/materials`
    );
    return list.items.map((item) => short(item.title));
  }

  /** 팀 API 응답 순서(서버 직접 — 중계 비밀 + 팀 Bearer) */
  async function teamTitles(): Promise<string[]> {
    const response = await fetch(`${INT_API_BASE_URL}/api/v1/team-materials`, {
      headers: { ...RELAY, authorization: `Bearer ${teamToken}` },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    const body = (await response.json()) as TeamMaterialList;
    expect(body.performanceTitle).toBe(`${PREFIX}작품`);
    return body.items.map((item) => short(item.title));
  }

  test.beforeAll(async () => {
    cleanupFixtures(PREFIX);
    performanceId = (
      await adminApi<Created>('POST', '/admin/performances', {
        title: `${PREFIX}작품`,
        type: 'PLAY',
        status: 'ONGOING',
        description: null,
        posterImageUrl: null,
        detailImageUrls: [],
        isVisible: true,
      })
    ).id;
    // sort_order: a(0) p1(1) b(2) — 대본 묶음 사이에 악보가 끼어 있다
    for (const [kind, name] of [
      ['SCRIPT', 'a'],
      ['SCORE', 'p1'],
      ['SCRIPT', 'b'],
    ] as const) {
      await adminApi('POST', `/admin/performances/${performanceId}/materials`, {
        kind,
        title: `${PREFIX}${name}`,
        url: `${DRIVE}${name}`,
      });
    }
    const teamsPath = `/admin/performances/${performanceId}/team-accounts`;
    const teams = await adminApi<{ items: TeamItem[] }>('GET', teamsPath);
    const team =
      teams.items[0] ?? (await adminApi<TeamItem>('POST', teamsPath));
    const login = await fetch(`${INT_API_BASE_URL}/api/v1/team-auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...RELAY },
      body: JSON.stringify({
        username: team.username,
        password: team.password,
      }),
    });
    expect(login.status).toBe(200);
    teamToken = ((await login.json()) as { accessToken: string }).accessToken;
  });
  test.afterAll(() => cleanupFixtures(PREFIX));

  test('UI 로 추가하면 그 종류 묶음 끝에 붙고, ▲▼ 이동이 새로고침 뒤에도 남으며 팀 API 응답이 화면과 같은 순서다(AC-1·AC-2)', async ({
    page,
  }) => {
    await page.goto(`/performances/${performanceId}/materials`);
    await expect.poll(() => visibleKinds(page)).toEqual(['SCRIPT', 'SCORE']);
    expect(await groupTitles(page, 'SCRIPT')).toEqual(['a', 'b']);
    // 서버 팀 응답도 처음부터 종류 묶음 순서
    expect(await teamTitles()).toEqual(['a', 'b', 'p1']);

    // 추가 — 대본 c 는 대본 묶음 끝
    await page.getByRole('button', { name: '자료 추가' }).click();
    const dialog = page.getByRole('dialog', { name: '자료 추가' });
    await chooseKind(page, '대본');
    await dialog.getByPlaceholder('예) Requiem MR-A').fill(`${PREFIX}c`);
    await dialog
      .getByPlaceholder('https://drive.google.com/…')
      .fill(`${DRIVE}c`);
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['a', 'b', 'c']);
    await page.reload();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['a', 'b', 'c']);
    expect(await savedTitles()).toEqual(['a', 'p1', 'b', 'c']);
    expect(await teamTitles()).toEqual(['a', 'b', 'c', 'p1']);

    // ▲▼ — 묶음 첫 ▲·끝 ▼ 비활성, 같은 묶음 안에서만 옮긴다
    await expect(rowButton(page, `위로 — ${PREFIX}a`)).toBeDisabled();
    await expect(rowButton(page, `아래로 — ${PREFIX}c`)).toBeDisabled();
    await expect(rowButton(page, `위로 — ${PREFIX}p1`)).toBeDisabled();
    await rowButton(page, `위로 — ${PREFIX}c`).click();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['a', 'c', 'b']);
    // 이동 PUT 은 묶음 순서대로 펼친 전체 목록 → 저장 순서 = 화면 순서
    await expect.poll(savedTitles).toEqual(['a', 'c', 'b', 'p1']);
    await rowButton(page, `아래로 — ${PREFIX}a`).click();
    await expect.poll(savedTitles).toEqual(['c', 'a', 'b', 'p1']);

    await page.reload();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['c', 'a', 'b']);
    const onScreen = await screenOrder(page);
    expect(onScreen).toEqual(['c', 'a', 'b', 'p1']);
    expect(await teamTitles()).toEqual(onScreen);
  });

  test('수정·종류 변경·삭제가 목록과 팀 API 응답에 그대로 반영된다(AC-2)', async ({
    page,
  }) => {
    await page.goto(`/performances/${performanceId}/materials`);
    await expect.poll(() => screenOrder(page)).toEqual(['c', 'a', 'b', 'p1']);

    // 이름 수정 — 자리 그대로
    await rowButton(page, `${PREFIX}p1 수정`).click();
    const edit = page.getByRole('dialog', { name: '자료 수정' });
    await edit.getByPlaceholder('예) Requiem MR-A').fill(`${PREFIX}p1x`);
    await edit.getByRole('button', { name: '저장' }).click();
    await expect(edit).toBeHidden();
    await expect.poll(() => groupTitles(page, 'SCORE')).toEqual(['p1x']);

    // 종류 변경 — 대본 a → 악보 묶음 끝(지휘자 결정 3)
    await rowButton(page, `${PREFIX}a 수정`).click();
    await chooseKind(page, '악보');
    await edit.getByRole('button', { name: '저장' }).click();
    await expect(edit).toBeHidden();
    await expect.poll(() => groupTitles(page, 'SCORE')).toEqual(['p1x', 'a']);

    // 삭제 — 확인창을 거친다
    await rowButton(page, `${PREFIX}b 삭제`).click();
    const confirm = page.getByRole('alertdialog');
    await confirm.getByRole('button', { name: '삭제' }).click();
    await expect(confirm).toBeHidden();
    await expect.poll(() => groupTitles(page, 'SCRIPT')).toEqual(['c']);

    await page.reload();
    await expect.poll(() => screenOrder(page)).toEqual(['c', 'p1x', 'a']);
    expect(await savedTitles()).toEqual(['c', 'p1x', 'a']);
    expect(await teamTitles()).toEqual(['c', 'p1x', 'a']);
  });
});
