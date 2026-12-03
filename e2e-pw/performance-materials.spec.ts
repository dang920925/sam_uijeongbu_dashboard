// ----------------------------------------------------------------------
// SCR-TM2 공연 상세 '자료실' 탭 E2E(목 백엔드) — team-materials T-10.
// 수용 기준: AC-1(종류 묶음 표 · 추가 → 그 종류 묶음 끝 · 새로고침 유지) · AC-2(수정·삭제·묶음 안 ▲▼ ·
// 묶음 첫/끝 비활성 · 보이는 순서 = 저장된 순서, 수정으로 종류가 바뀌면 새 종류 묶음 끝 — 지휘자 결정 3) ·
// AC-3(폼 오류 문구 — javascript:·http:·data:·빈 값·2001자·이름 0/101자, 요청하지 않음) · AC-12(탭 동작).
// desktop(1440)은 묶음 표, mobile(Pixel 7)은 카드 — 보이는 요소만 골라 같은 테스트로 돈다.
// ----------------------------------------------------------------------
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-tm-';
const DRIVE = 'https://drive.google.com/drive/folders/fixture-tm';

const MSG = {
  empty: '등록된 자료가 없습니다. 자료 추가로 드라이브 주소를 넣어주세요.',
  saved: '저장되었습니다',
  deleted: '자료를 삭제했습니다.',
  deleteConfirm:
    '이 자료를 목록에서 지울까요? 드라이브 파일은 지워지지 않아요.',
  kindRequired: '종류를 선택해주세요.',
  titleRequired: '이름을 입력해주세요.',
  titleTooLong: '이름은 100자까지 입력할 수 있어요.',
  urlHttps: 'https:// 로 시작하는 주소를 입력해주세요.',
  urlTooLong: '주소는 2000자까지 입력할 수 있어요.',
} as const;

type Kind = 'SCRIPT' | 'SCORE' | 'MR' | 'AR' | 'OTHER';

interface Created {
  id: string;
}

interface MaterialList {
  items: { id: string; title: string; kind: Kind; sortOrder: number }[];
}

async function createPerformance(request: APIRequestContext) {
  const performance = await adminApi<Created>(
    request,
    'POST',
    '/admin/performances',
    {
      title: `${PREFIX}작품`,
      type: 'PLAY',
      status: 'UPCOMING',
      isVisible: false,
    }
  );
  return performance.id;
}

/** API 로 자료를 순서대로 넣는다(서버처럼 맨 뒤 sort_order) — 이름은 PREFIX 뒤 글자 */
async function seedMaterials(
  request: APIRequestContext,
  performanceId: string,
  materials: [Kind, string][]
) {
  for (const [kind, name] of materials) {
    await adminApi(
      request,
      'POST',
      `/admin/performances/${performanceId}/materials`,
      { kind, title: `${PREFIX}${name}`, url: `${DRIVE}/${name}` }
    );
  }
}

/** 저장된 순서(관리 GET = sort_order 순)의 이름 — PREFIX 뺀 값 */
async function savedTitles(
  request: APIRequestContext,
  performanceId: string
): Promise<string[]> {
  const list = await adminApi<MaterialList>(
    request,
    'GET',
    `/admin/performances/${performanceId}/materials`
  );
  return list.items.map((item) => item.title.replace(PREFIX, ''));
}

/** 화면에 보이는 묶음 종류 순서(표 tbody 또는 카드 묶음) */
function visibleKinds(page: Page): Promise<string[]> {
  return page
    .locator(
      '[data-testid^="material-group-"], [data-testid^="material-card-group-"]'
    )
    .filter({ visible: true })
    .evaluateAll((nodes) =>
      nodes.map((node) =>
        (node.getAttribute('data-testid') ?? '').replace(
          /^material-(card-)?group-/,
          ''
        )
      )
    );
}

/** 보이는 묶음 하나의 행 이름 순서(▲ 버튼 aria-label "위로 — <이름>") — 묶음이 없으면 [] */
function groupTitles(page: Page, kind: Kind): Promise<string[]> {
  return page
    .locator(
      `[data-testid="material-group-${kind}"], [data-testid="material-card-group-${kind}"]`
    )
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

/** 보이는 행 버튼 — aria-label 정확히 일치 */
function rowButton(page: Page, label: string) {
  return page
    .getByRole('button', { name: label, exact: true })
    .filter({ visible: true });
}

const up = (page: Page, name: string) =>
  rowButton(page, `위로 — ${PREFIX}${name}`);
const down = (page: Page, name: string) =>
  rowButton(page, `아래로 — ${PREFIX}${name}`);

async function chooseKind(page: Page, label: string) {
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox').click();
  await page.getByRole('option', { name: label, exact: true }).click();
}

function titleInput(page: Page) {
  return page.getByRole('dialog').getByPlaceholder('예) Requiem MR-A');
}

function urlInput(page: Page) {
  return page
    .getByRole('dialog')
    .getByPlaceholder('https://drive.google.com/…');
}

test.describe('SCR-TM2 공연 상세 자료실', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('공연 상세 탭 끝 "자료실"로 들어가고, 자료가 없으면 빈 상태와 안내를 보인다(AC-12)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    await page.goto(`/performances/${performanceId}`);

    const tabs = page.getByRole('tab');
    await expect(tabs.last()).toHaveText('자료실');
    await page.getByRole('tab', { name: '자료실' }).click();

    await expect(page).toHaveURL(`/performances/${performanceId}/materials`);
    await expect(page.getByRole('tab', { name: '자료실' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expect(page.getByText(MSG.empty)).toBeVisible();
    await expect(
      page.getByText(
        '배우는 이 작품 팀 계정으로 홈페이지 연습실에 로그인해야 자료 목록을 볼 수 있어요.'
      )
    ).toBeVisible();

    // 다른 탭은 그대로 이동된다
    await page.getByRole('tab', { name: '팀 계정' }).click();
    await expect(page).toHaveURL(`/performances/${performanceId}/teams`);
  });

  test('종류 묶음(대본→악보→MR→AR→기타)으로 보이고, 추가하면 그 종류 묶음 끝에 붙고 새로고침 뒤에도 남는다(AC-1)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    await seedMaterials(request, performanceId, [
      ['OTHER', '기타1'],
      ['MR', 'MR1'],
      ['SCRIPT', '대본1'],
      ['SCORE', '악보1'],
    ]);
    await page.goto(`/performances/${performanceId}/materials`);

    await expect
      .poll(() => visibleKinds(page))
      .toEqual(['SCRIPT', 'SCORE', 'MR', 'OTHER']);
    await expect(page.getByText('4개 · 작품당 최대 100개')).toBeVisible();

    await page.getByRole('button', { name: '자료 추가' }).click();
    const dialog = page.getByRole('dialog', { name: '자료 추가' });
    await expect(dialog).toBeVisible();
    await chooseKind(page, '대본');
    await titleInput(page).fill(`${PREFIX}대본2`);
    await urlInput(page).fill(`${DRIVE}/대본2`);
    await dialog.getByRole('button', { name: '저장' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(MSG.saved)).toBeVisible();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['대본1', '대본2']);
    await expect(page.getByText('5개 · 작품당 최대 100개')).toBeVisible();

    await page.reload();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['대본1', '대본2']);
    await expect
      .poll(() => visibleKinds(page))
      .toEqual(['SCRIPT', 'SCORE', 'MR', 'OTHER']);
    expect(await groupTitles(page, 'SCORE')).toEqual(['악보1']);

    // 열기 링크는 새 탭 + noopener noreferrer
    const open = page
      .getByRole('link', { name: `${PREFIX}대본2 열기 (새 탭)` })
      .filter({ visible: true });
    await expect(open).toHaveAttribute('href', `${DRIVE}/대본2`);
    await expect(open).toHaveAttribute('target', '_blank');
    await expect(open).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('▲▼ 는 같은 묶음 안에서만 — 묶음 첫 행 ▲·끝 행 ▼ 는 비활성이고, 이동은 저장돼 보이는 순서와 저장 순서가 같다(AC-2)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    await seedMaterials(request, performanceId, [
      ['SCRIPT', 'a'],
      ['SCRIPT', 'b'],
      ['SCRIPT', 'c'],
      ['SCORE', 'd'],
    ]);
    await page.goto(`/performances/${performanceId}/materials`);
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['a', 'b', 'c']);

    await expect(up(page, 'a')).toBeDisabled();
    await expect(down(page, 'a')).toBeEnabled();
    await expect(up(page, 'c')).toBeEnabled();
    // 다음 행(d)이 다른 묶음이라 묶음 끝 ▼ 는 막힌다
    await expect(down(page, 'c')).toBeDisabled();
    await expect(up(page, 'd')).toBeDisabled();
    await expect(down(page, 'd')).toBeDisabled();

    await down(page, 'a').click();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['b', 'a', 'c']);
    await expect
      .poll(() => savedTitles(request, performanceId))
      .toEqual(['b', 'a', 'c', 'd']);
    await expect(up(page, 'a')).toBeEnabled();

    await up(page, 'c').click();
    await expect
      .poll(() => savedTitles(request, performanceId))
      .toEqual(['b', 'c', 'a', 'd']);

    await page.reload();
    await expect
      .poll(() => groupTitles(page, 'SCRIPT'))
      .toEqual(['b', 'c', 'a']);
    expect(await groupTitles(page, 'SCORE')).toEqual(['d']);
    await expect(up(page, 'b')).toBeDisabled();
    await expect(down(page, 'a')).toBeDisabled();
  });

  test('수정하면 목록에 반영되고, 종류를 바꾸면 새 종류 묶음 끝으로 옮겨져 저장된다(AC-2 · 지휘자 결정 3)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    // sort_order: s1(0) p1(1) p2(2) — 종류만 바뀌면 s1 이 악보 묶음 맨 앞에 끼지만, 결정 3 으로 끝에 간다
    await seedMaterials(request, performanceId, [
      ['SCRIPT', 's1'],
      ['SCORE', 'p1'],
      ['SCORE', 'p2'],
    ]);
    await page.goto(`/performances/${performanceId}/materials`);
    await expect.poll(() => groupTitles(page, 'SCORE')).toEqual(['p1', 'p2']);

    // 이름만 수정 — 자리 그대로
    await rowButton(page, `${PREFIX}p1 수정`).click();
    const dialog = page.getByRole('dialog', { name: '자료 수정' });
    await expect(titleInput(page)).toHaveValue(`${PREFIX}p1`);
    await titleInput(page).fill(`${PREFIX}p1x`);
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => groupTitles(page, 'SCORE')).toEqual(['p1x', 'p2']);

    // 종류 변경 — 대본 → 악보 묶음 끝, 대본 묶음은 사라진다
    await rowButton(page, `${PREFIX}s1 수정`).click();
    await chooseKind(page, '악보');
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() => groupTitles(page, 'SCORE'))
      .toEqual(['p1x', 'p2', 's1']);
    await expect.poll(() => visibleKinds(page)).toEqual(['SCORE']);
    await expect
      .poll(() => savedTitles(request, performanceId))
      .toEqual(['p1x', 'p2', 's1']);

    await page.reload();
    await expect
      .poll(() => groupTitles(page, 'SCORE'))
      .toEqual(['p1x', 'p2', 's1']);
    await expect(down(page, 's1')).toBeDisabled();
  });

  test('삭제는 확인창을 거쳐 지우고, 묶음이 비면 그 묶음을 숨긴다(AC-2)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    await seedMaterials(request, performanceId, [
      ['SCRIPT', 'a'],
      ['MR', 'm'],
    ]);
    await page.goto(`/performances/${performanceId}/materials`);
    await expect.poll(() => visibleKinds(page)).toEqual(['SCRIPT', 'MR']);

    // 취소하면 그대로
    await rowButton(page, `${PREFIX}m 삭제`).click();
    const confirm = page.getByRole('alertdialog', { name: MSG.deleteConfirm });
    await expect(confirm).toContainText(`${PREFIX}m`);
    await confirm.getByRole('button', { name: '취소' }).click();
    await expect(confirm).toBeHidden();
    expect(await groupTitles(page, 'MR')).toEqual(['m']);

    await rowButton(page, `${PREFIX}m 삭제`).click();
    await confirm.getByRole('button', { name: '삭제' }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText(MSG.deleted)).toBeVisible();
    await expect.poll(() => visibleKinds(page)).toEqual(['SCRIPT']);

    await page.reload();
    await expect.poll(() => visibleKinds(page)).toEqual(['SCRIPT']);
    expect(await savedTitles(request, performanceId)).toEqual(['a']);
  });

  test('폼은 제출 전에 오류 문구를 보이고(javascript:·http:·data:·빈 값·2001자·이름 0/101자) 요청하지 않는다(AC-3)', async ({
    page,
    request,
  }) => {
    const performanceId = await createPerformance(request);
    await page.goto(`/performances/${performanceId}/materials`);
    await expect(page.getByText(MSG.empty)).toBeVisible();

    const writes: string[] = [];
    page.on('request', (req) => {
      if (req.method() !== 'GET' && req.url().includes('/materials'))
        writes.push(`${req.method()} ${req.url()}`);
    });

    await page.getByRole('button', { name: '자료 추가' }).click();
    const dialog = page.getByRole('dialog', { name: '자료 추가' });
    const message = (text: string) => dialog.getByText(text, { exact: true });

    // 떠나기만 해도(blur) 오류가 보인다 — 제출 전
    await urlInput(page).fill('http://drive.google.com/x');
    await titleInput(page).click();
    await expect(message(MSG.urlHttps)).toBeVisible();

    // 빈 값으로 제출 → 세 필드 오류
    await urlInput(page).fill('');
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(message(MSG.kindRequired)).toBeVisible();
    await expect(message(MSG.titleRequired)).toBeVisible();
    await expect(message(MSG.urlHttps)).toBeVisible();

    // 이름: 공백만(0자) · 101자 · 100자는 통과
    await chooseKind(page, 'MR');
    await expect(message(MSG.kindRequired)).toHaveCount(0);
    await titleInput(page).fill('   ');
    await expect(message(MSG.titleRequired)).toBeVisible();
    await titleInput(page).fill('가'.repeat(101));
    await expect(message(MSG.titleTooLong)).toBeVisible();
    await expect(dialog.getByText('101/100')).toBeVisible();
    await titleInput(page).fill('가'.repeat(100));
    await expect(message(MSG.titleTooLong)).toHaveCount(0);
    await expect(message(MSG.titleRequired)).toHaveCount(0);

    // 주소: 올바른 값 ↔ 잘못된 값을 번갈아 넣어 문구가 매번 새로 뜨는지 본다
    const valid = `${DRIVE}/ok`;
    for (const bad of [
      'javascript:alert(1)',
      'http://drive.google.com/x',
      'data:text/html,<script>alert(1)</script>',
      '',
    ]) {
      await urlInput(page).fill(valid);
      await expect(message(MSG.urlHttps)).toHaveCount(0);
      await urlInput(page).fill(bad);
      await expect(message(MSG.urlHttps)).toBeVisible();
      await dialog.getByRole('button', { name: '저장' }).click();
      await expect(dialog).toBeVisible();
    }
    const longUrl = `${DRIVE}/${'a'.repeat(2001 - DRIVE.length - 1)}`;
    expect(longUrl).toHaveLength(2001);
    await urlInput(page).fill(valid);
    await expect(message(MSG.urlTooLong)).toHaveCount(0);
    await urlInput(page).fill(longUrl);
    await expect(message(MSG.urlTooLong)).toBeVisible();
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toBeVisible();

    // 아무것도 저장되지 않았고 쓰기 요청도 없었다
    expect(writes).toEqual([]);
    expect(await savedTitles(request, performanceId)).toEqual([]);

    // 고치면 저장된다
    await urlInput(page).fill(valid);
    await dialog.getByRole('button', { name: '저장' }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(() => groupTitles(page, 'MR')).toHaveLength(1);
  });
});
