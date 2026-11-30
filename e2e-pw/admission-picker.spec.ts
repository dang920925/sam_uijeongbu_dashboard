// ----------------------------------------------------------------------
// (U75) SCR-D13 입장 체크 회차 고르기 — 사용자 요청 2026-11-30 "태그가 너무 많아요. 드롭다운으로 공연 선택하고 탭 혹은
// 드롭다운으로 시간 선택". ① 공연 드롭다운은 오늘 이후 회차가 있는 공연 전부(예매를 꺼 둔 공연도 — 당일 예매를 꺼도
// 입장 체크는 보여야 한다) ② 회차 탭으로 회차를 바꾼다 ③ 공연을 바꾸면 그 공연에서 지금과 가장 가까운 회차
// ④ 회차가 7개 이상이면 회차도 드롭다운 ⑤ ?showId 로 들어오면 그 공연·회차 ⑥ 휴대폰 390 에서 페이지가 넘치지 않는다.
// ----------------------------------------------------------------------
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-u75-';
const SPRING = `${PREFIX}봄날`;
const LOVE = `${PREFIX}첫사랑`;
const MANY = `${PREFIX}장기 공연`;
const DAY_MS = 24 * 60 * 60 * 1000;

interface Created {
  id: string;
}

async function createPerformance(
  request: APIRequestContext,
  title: string,
  shows: { showDate: string; startTime: string; bookingEnabled?: boolean }[]
) {
  const perf = await adminApi<Created>(request, 'POST', '/admin/performances', {
    title,
    type: 'PLAY',
    status: 'UPCOMING',
    description: `${PREFIX}설명`,
    isVisible: false,
  });
  const ids: string[] = [];
  for (const show of shows) {
    const created = await adminApi<Created>(
      request,
      'POST',
      `/admin/performances/${perf.id}/shows`,
      {
        ...show,
        totalSeats: 30,
        bookingOpenAt: new Date(Date.now() - DAY_MS).toISOString(),
      }
    );
    ids.push(created.id);
  }
  return ids;
}

/** 봄날 2회차(12/12 14:00·18:00) · 첫사랑 2회차(12/20·12/21, 예매 꺼짐) — 2099년이라 가장 가까운 회차 = 가장 이른 회차 */
async function seed(request: APIRequestContext) {
  const spring = await createPerformance(request, SPRING, [
    { showDate: '2099-12-12', startTime: '14:00' },
    { showDate: '2099-12-12', startTime: '18:00' },
  ]);
  const love = await createPerformance(request, LOVE, [
    { showDate: '2099-12-20', startTime: '14:00', bookingEnabled: false },
    { showDate: '2099-12-21', startTime: '19:30', bookingEnabled: false },
  ]);
  return { spring, love };
}

async function optionTitles(page: Page, name: string) {
  await page.getByRole('combobox', { name }).click();
  const titles = await page.getByRole('option').allTextContents();
  await page.keyboard.press('Escape');
  return titles;
}

function statsLabel(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

test('공연 드롭다운은 오늘 이후 회차가 있는 공연을 모두 보이고(예매 꺼짐 포함), 회차 탭으로 회차를 바꾼다', async ({
  page,
  request,
}) => {
  // Arrange
  const { spring } = await seed(request);
  // Act
  await page.goto('/admission');
  // Assert — 공연은 가까운 회차 순, 기본은 가장 가까운 회차의 공연
  const perfSelect = page.getByRole('combobox', { name: '공연' });
  await expect(perfSelect).toHaveText(SPRING);
  expect(await optionTitles(page, '공연')).toEqual([SPRING, LOVE]);
  const tabs = page.getByRole('group', { name: '회차' });
  await expect(tabs.getByRole('button')).toHaveText([
    '12/12(토) 14:00',
    '12/12(토) 18:00',
  ]);
  await expect(
    tabs.getByRole('button', { name: '12/12(토) 14:00' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(statsLabel(page, `${SPRING} · 12/12 14:00`)).toBeVisible();
  // Act — 탭으로 회차 바꾸기
  await tabs.getByRole('button', { name: '12/12(토) 18:00' }).click();
  // Assert
  await expect(page).toHaveURL(new RegExp(`showId=${spring[1]}`));
  await expect(
    tabs.getByRole('button', { name: '12/12(토) 18:00' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(statsLabel(page, `${SPRING} · 12/12 18:00`)).toBeVisible();
});

test('공연을 바꾸면 그 공연에서 지금과 가장 가까운 회차로 가고, 다시 들어와도 기억한다', async ({
  page,
  request,
}) => {
  // Arrange
  const { love } = await seed(request);
  await page.goto('/admission');
  // Act
  await page.getByRole('combobox', { name: '공연' }).click();
  await page.getByRole('option', { name: LOVE }).click();
  // Assert
  await expect(page).toHaveURL(new RegExp(`showId=${love[0]}`));
  await expect(page.getByRole('combobox', { name: '공연' })).toHaveText(LOVE);
  const tabs = page.getByRole('group', { name: '회차' });
  await expect(tabs.getByRole('button')).toHaveText([
    '12/20(일) 14:00',
    '12/21(월) 19:30',
  ]);
  await expect(
    tabs.getByRole('button', { name: '12/20(일) 14:00' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(statsLabel(page, `${LOVE} · 12/20 14:00`)).toBeVisible();
  // Act — 주소 없이 다시 들어오기
  await page.goto('/admission');
  // Assert
  await expect(page.getByRole('combobox', { name: '공연' })).toHaveText(LOVE);
});

test('주소의 ?showId 로 들어오면 그 공연과 회차를 고른다', async ({
  page,
  request,
}) => {
  // Arrange
  const { love } = await seed(request);
  // Act
  await page.goto(`/admission?showId=${love[1]}`);
  // Assert
  await expect(page.getByRole('combobox', { name: '공연' })).toHaveText(LOVE);
  await expect(
    page
      .getByRole('group', { name: '회차' })
      .getByRole('button', { name: '12/21(월) 19:30' })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(statsLabel(page, `${LOVE} · 12/21 19:30`)).toBeVisible();
});

test('회차가 7개 이상인 공연은 회차도 드롭다운으로 고른다', async ({
  page,
  request,
}) => {
  // Arrange — 12/13(일)~12/19(토) 7회차
  const ids = await createPerformance(
    request,
    MANY,
    Array.from({ length: 7 }, (_, i) => ({
      showDate: `2099-12-${13 + i}`,
      startTime: '19:00',
    }))
  );
  // Act
  await page.goto('/admission');
  // Assert — 탭 묶음 없이 드롭다운
  await expect(page.getByRole('group', { name: '회차' })).toHaveCount(0);
  const showSelect = page.getByRole('combobox', { name: '회차' });
  await expect(showSelect).toHaveText('12/13(일) 19:00');
  expect(await optionTitles(page, '회차')).toEqual([
    '12/13(일) 19:00',
    '12/14(월) 19:00',
    '12/15(화) 19:00',
    '12/16(수) 19:00',
    '12/17(목) 19:00',
    '12/18(금) 19:00',
    '12/19(토) 19:00',
  ]);
  // Act
  await showSelect.click();
  await page.getByRole('option', { name: '12/17(목) 19:00' }).click();
  // Assert
  await expect(page).toHaveURL(new RegExp(`showId=${ids[4]}`));
  await expect(showSelect).toHaveText('12/17(목) 19:00');
  await expect(statsLabel(page, `${MANY} · 12/17 19:00`)).toBeVisible();
});

test('휴대폰 390 에서 회차 고르기는 48 이상이고 페이지가 가로로 넘치지 않는다', async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(!isMobile, '휴대폰 화면 전용');
  // Arrange — 회차 6개(탭 최대)
  await createPerformance(
    request,
    `${PREFIX}아주 긴 제목의 공연 이름이 들어가는 경우`,
    Array.from({ length: 6 }, (_, i) => ({
      showDate: `2099-12-${13 + i}`,
      startTime: '14:00',
    }))
  );
  await page.setViewportSize({ width: 390, height: 844 });
  // Act
  await page.goto('/admission');
  const tabs = page.getByRole('group', { name: '회차' });
  await expect(tabs.getByRole('button')).toHaveCount(6);
  // Assert
  const controls = [
    page.getByRole('combobox', { name: '공연' }),
    tabs.getByRole('button').first(),
  ];
  for (const control of controls) {
    const height = await control.evaluate(
      (el) =>
        (el.closest('.MuiInputBase-root') ?? el).getBoundingClientRect().height
    );
    expect(height).toBeGreaterThanOrEqual(48);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // 탭 줄 안에서는 가로로 스크롤해 마지막 회차까지 누를 수 있다
  await tabs.getByRole('button', { name: '12/18(금) 14:00' }).click();
  await expect(
    tabs.getByRole('button', { name: '12/18(금) 14:00' })
  ).toHaveAttribute('aria-pressed', 'true');
});
