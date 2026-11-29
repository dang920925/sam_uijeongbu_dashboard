// ----------------------------------------------------------------------
// (U69) SCR-D12 예매 관리 공연 드롭다운 — 사용자 결정 2026-11-30 "예매 시작한 거 아니면 예매관리 드롭다운에 안 뜨게".
// 예매 시작 = 오늘 이후 회차 중 예매 받기 켜짐 + 오픈 시각 지남. ① 기본은 시작된 작품만, '예매가 닫힌 작품도 보기'면 전체
// ② URL 이 닫힌 작품을 가리키면 그 작품을 보인다 ③ 시작된 작품이 없으면 안내 → 닫힌 작품 보기로 들어갈 수 있다.
// ----------------------------------------------------------------------
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-u69-';
const DAY_MS = 24 * 60 * 60 * 1000;

function kstDate(offsetDays: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(Date.now() + offsetDays * DAY_MS)
  );
}

async function createPerformance(
  request: APIRequestContext,
  title: string,
  show: { offsetDays: number; bookingEnabled: boolean; openInDays: number }
) {
  const perf = await adminApi<{ id: string }>(
    request,
    'POST',
    '/admin/performances',
    {
      title,
      type: 'PLAY',
      status: 'UPCOMING',
      description: `${PREFIX}설명`,
      isVisible: false,
    }
  );
  await adminApi(request, 'POST', `/admin/performances/${perf.id}/shows`, {
    showDate: kstDate(show.offsetDays),
    startTime: '14:00',
    totalSeats: 10,
    bookingEnabled: show.bookingEnabled,
    bookingOpenAt: new Date(
      Date.now() + show.openInDays * DAY_MS
    ).toISOString(),
  });
  return perf;
}

const OPEN = `${PREFIX}예매 중`;
const NOT_YET = `${PREFIX}오픈 전`;
const STOPPED = `${PREFIX}예매 중지`;
const PAST = `${PREFIX}지난 공연`;

async function seedAll(request: APIRequestContext) {
  const open = await createPerformance(request, OPEN, {
    offsetDays: 10,
    bookingEnabled: true,
    openInDays: -1,
  });
  const notYet = await createPerformance(request, NOT_YET, {
    offsetDays: 5,
    bookingEnabled: true,
    openInDays: 2,
  });
  await createPerformance(request, STOPPED, {
    offsetDays: 12,
    bookingEnabled: false,
    openInDays: -1,
  });
  const past = await createPerformance(request, PAST, {
    offsetDays: -3,
    bookingEnabled: true,
    openInDays: -10,
  });
  return { open, notYet, past };
}

async function optionTitles(page: Page) {
  await page.getByRole('combobox', { name: '공연' }).click();
  const titles = await page
    .getByRole('option')
    .filter({ hasText: PREFIX })
    .allTextContents();
  await page.keyboard.press('Escape');
  return titles.sort();
}

test.describe('U69 예매 관리 — 예매가 시작된 작품만', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test("기본은 예매가 시작된 작품만, '예매가 닫힌 작품도 보기'면 전체를 보인다", async ({
    page,
    request,
  }) => {
    // Arrange
    await seedAll(request);
    // Act
    await page.goto('/reservations');
    const select = page.getByRole('combobox', { name: '공연' });
    // Assert — 오픈 전(가장 가까운 회차)이 아니라 예매 중인 작품이 기본
    await expect(select).toHaveText(OPEN);
    await expect(page.getByText('예매가 시작된 작품만 보입니다')).toBeVisible();
    expect(await optionTitles(page)).toEqual([OPEN]);
    // Act
    await page.getByLabel('예매가 닫힌 작품도 보기').check();
    // Assert
    expect(await optionTitles(page)).toEqual(
      [OPEN, NOT_YET, STOPPED, PAST].sort()
    );
    await expect(select).toHaveText(OPEN);
  });

  test('URL 이 닫힌 작품을 가리키면 목록 밖이어도 그 작품을 보인다', async ({
    page,
    request,
  }) => {
    // Arrange
    const { past } = await seedAll(request);
    // Act
    await page.goto(`/reservations?performanceId=${past.id}`);
    // Assert
    await expect(page.getByRole('combobox', { name: '공연' })).toHaveText(PAST);
    expect(await optionTitles(page)).toEqual([OPEN, PAST].sort());
  });

  test('예매가 시작된 작품이 없으면 안내하고, 닫힌 작품 보기로 들어갈 수 있다', async ({
    page,
    request,
  }) => {
    // Arrange — 오픈 전 작품만
    await createPerformance(request, NOT_YET, {
      offsetDays: 5,
      bookingEnabled: true,
      openInDays: 2,
    });
    // Act
    await page.goto('/reservations');
    // Assert
    await expect(
      page.getByText('예매가 시작된 작품이 없습니다.', { exact: false })
    ).toBeVisible();
    await expect(page.getByRole('combobox', { name: '공연' })).toHaveCount(0);
    // Act
    await page.getByRole('button', { name: '예매가 닫힌 작품도 보기' }).click();
    // Assert
    await expect(page.getByRole('combobox', { name: '공연' })).toHaveText(
      NOT_YET
    );
    await expect(page.getByLabel('예매가 닫힌 작품도 보기')).toBeChecked();
  });
});
