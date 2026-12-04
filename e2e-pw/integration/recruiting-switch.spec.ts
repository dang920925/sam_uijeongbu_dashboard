// ----------------------------------------------------------------------
// recruiting-switch AC-8 연동 — 대시보드 UI 의 "단원 모집 중" 스위치가 홈페이지 상담 폼 목록을 바꾼다.
// - 관리 API 로 반 없는 노출·ONGOING 작품을 만든다(memberRecruiting 생략 = false). 반이 없어 참관 목록과 섞이지 않는다.
// - 대시보드(:4230) 공연 상세 → 수정 → 스위치 켜고 저장(BFF PATCH 200) → 홈페이지(INT_CLIENT_PUBLIC_URL)
//   /apply 방문 상담 폼 '참가하고 싶은 작품' 그룹에 그 작품 카드가 보인다.
// - 다시 UI 로 끄고 저장 → 홈페이지 새로고침 → 옵션 응답·카드 모두에서 빠진다.
// 홈페이지는 API_REVALIDATE_SECONDS=0 으로 떠 있어야 하고, 대시보드 CLIENT_PUBLIC_URL·REVALIDATE_SECRET 은 홈페이지와 같다.
// 공유 DB(P-012) — 자기 접두사(fixture-integration-mrs-)만 만들고 지우며, 목록 전체 건수는 세지 않는다.
// ----------------------------------------------------------------------
import { expect, test, type Page } from '@playwright/test';

import {
  adminApi,
  cleanupFixtures,
  fixturePrefix,
  INT_API_BASE_URL,
} from '@/e2e-pw/integration/support/integration-api';

const PREFIX = fixturePrefix('mrs');
const CLIENT = (
  process.env.INT_CLIENT_PUBLIC_URL ?? 'http://localhost:4220'
).replace(/\/+$/, '');
const TITLE = `${PREFIX}모집 작품`;

interface AdminPerformance {
  id: string;
  memberRecruiting: boolean;
}

interface ApplicationOptionsBody {
  consultation: { id: string }[];
}

/** 공개 API consultation id 목록(서버 직접) — 화면 판정의 근거 값 */
async function consultationIds(): Promise<string[]> {
  const response = await fetch(
    `${INT_API_BASE_URL}/api/v1/applications/options`
  );
  expect(response.status).toBe(200);
  const body = (await response.json()) as ApplicationOptionsBody;
  return body.consultation.map((item) => item.id);
}

const visible = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true }).first();

/** 대시보드 공연 상세에서 수정 다이얼로그를 열어 스위치를 바꾸고 저장한다(BFF PATCH 200 확인) */
async function saveRecruiting(page: Page, id: string, on: boolean) {
  await page.goto(`/performances/${id}`);
  await expect(
    page.getByRole('heading', { level: 1, name: TITLE })
  ).toBeVisible();
  await page.getByRole('button', { name: '수정', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '공연 수정' });
  const toggle = dialog.getByRole('switch', { name: '단원 모집 중' });
  await expect(toggle).toBeChecked({ checked: !on });
  await toggle.click();
  await expect(toggle).toBeChecked({ checked: on });
  const patch = page.waitForResponse(
    (response) =>
      response.request().method() === 'PATCH' &&
      response.url().endsWith(`/admin/performances/${id}`)
  );
  await dialog.getByRole('button', { name: '저장' }).click();
  expect((await patch).status()).toBe(200);
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(visible(page, on ? '모집 중' : '모집 안 함')).toBeVisible();
}

/** 홈페이지 /apply 를 열거나(goto) 새로고침(reload)한 뒤 방문 상담 폼으로 들어간다.
 *  선택지는 홈페이지가 서버에서 미리 받아(prefetch, API_REVALIDATE_SECONDS=0) HTML 에 싣는다 — 브라우저 요청이 없으므로
 *  문서 응답 HTML 과 '참가하고 싶은 작품' 그룹을 돌려준다(P-009: networkidle 대신 명시 대기) */
async function openConsult(page: Page, navigate: 'goto' | 'reload' = 'goto') {
  const response =
    navigate === 'goto'
      ? await page.goto(`${CLIENT}/apply`)
      : await page.reload();
  expect(response?.status()).toBe(200);
  const html = (await response?.text()) ?? '';
  await page.getByRole('button', { name: /방문 상담 신청 →/ }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: '편하게 이야기 나눠요' })
  ).toBeVisible();
  const group = page.getByRole('group', { name: /참가하고 싶은 작품/ });
  // 로딩이 끝났다는 근거 — "아직 모르겠어요" 는 목록이 0개여도 항상 있다
  await expect(group.getByTestId('apply-work-undecided')).toBeVisible();
  await expect(group.getByTestId('apply-work-skeleton')).toHaveCount(0);
  return { group, html };
}

test.describe('AC-8 단원 모집 중 스위치 → 홈페이지 상담 폼', () => {
  test.describe.configure({ mode: 'serial' });

  let performanceId = '';

  test.beforeAll(async () => {
    cleanupFixtures(PREFIX);
    performanceId = (
      await adminApi<AdminPerformance>('POST', '/admin/performances', {
        title: TITLE,
        type: 'PLAY',
        status: 'ONGOING',
        description: null,
        posterImageUrl: null,
        detailImageUrls: [],
        isVisible: true,
      })
    ).id;
  });
  test.afterAll(() => cleanupFixtures(PREFIX));

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() =>
      window.sessionStorage.setItem('sam_curtain_played', '1')
    );
  });

  test('처음(생략 = 꺼짐)에는 홈페이지 상담 폼에 없다', async ({ page }) => {
    // Arrange
    const saved = await adminApi<AdminPerformance>(
      'GET',
      `/admin/performances/${performanceId}`
    );
    expect(saved.memberRecruiting).toBe(false);
    expect(await consultationIds()).not.toContain(performanceId);
    // Act
    const { group, html } = await openConsult(page);
    // Assert
    expect(html).not.toContain(performanceId);
    await expect(group.getByRole('button', { name: TITLE })).toHaveCount(0);
  });

  test('대시보드에서 켜고 저장하면 홈페이지 상담 폼 "참가하고 싶은 작품" 에 나온다', async ({
    page,
  }) => {
    // Act
    await saveRecruiting(page, performanceId, true);
    // Assert — 서버 값·공개 API·홈페이지 화면
    const saved = await adminApi<AdminPerformance>(
      'GET',
      `/admin/performances/${performanceId}`
    );
    expect(saved.memberRecruiting).toBe(true);
    expect(await consultationIds()).toContain(performanceId);
    const { group, html } = await openConsult(page);
    expect(html).toContain(performanceId);
    const card = group.getByRole('button', { name: TITLE });
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('aria-pressed', 'false');
  });

  test('대시보드에서 끄고 저장한 뒤 홈페이지를 새로고침하면 사라진다', async ({
    page,
    context,
  }) => {
    // Arrange — 홈페이지 탭을 따로 열어 카드가 있는 화면에서 출발한다
    const home = await context.newPage();
    const before = await openConsult(home);
    await expect(
      before.group.getByRole('button', { name: TITLE })
    ).toBeVisible();
    // Act — 대시보드 탭에서 끄고 저장 → 홈페이지 탭 새로고침
    await saveRecruiting(page, performanceId, false);
    const { group, html } = await openConsult(home, 'reload');
    // Assert
    expect(html).not.toContain(performanceId);
    await expect(group.getByRole('button', { name: TITLE })).toHaveCount(0);
    expect(await consultationIds()).not.toContain(performanceId);
    const saved = await adminApi<AdminPerformance>(
      'GET',
      `/admin/performances/${performanceId}`
    );
    expect(saved.memberRecruiting).toBe(false);
  });
});
