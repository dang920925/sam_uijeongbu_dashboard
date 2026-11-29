// ----------------------------------------------------------------------
// (U69) 시안 대조용 캡처 — `PW_PORT=3266 pnpm exec playwright test --project=setup --project=capture u69.screens`.
// SCR-D12 공연 드롭다운(예매가 시작된 작품만 + '예매가 닫힌 작품도 보기') · 예매 시작된 작품 없음 안내. xs 390 · lg 1440.
// ----------------------------------------------------------------------
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { test, type APIRequestContext } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const OUT = resolve(
  process.env.SCREEN_DIR ?? '../../output/sam-uijeongbu/front-end-screens/u66'
);
const VIEWPORTS = {
  lg: { width: 1440, height: 900 },
  xs: { width: 390, height: 844 },
} as const;
const PREFIX = 'fixture-u69-';
const DAY_MS = 24 * 60 * 60 * 1000;

async function perf(
  request: APIRequestContext,
  title: string,
  openInDays: number
) {
  const p = await adminApi<{ id: string }>(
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
  await adminApi(request, 'POST', `/admin/performances/${p.id}/shows`, {
    showDate: new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
    }).format(new Date(Date.now() + 10 * DAY_MS)),
    startTime: '14:00',
    totalSeats: 10,
    bookingOpenAt: new Date(Date.now() + openInDays * DAY_MS).toISOString(),
  });
}

test('U69 예매 작품 드롭다운 캡처', async ({ page, request }) => {
  mkdirSync(OUT, { recursive: true });
  // 시작된 작품 없음
  await resetMock(request);
  await perf(request, `${PREFIX}오픈 전 공연`, 2);
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    await page.setViewportSize(size);
    await page.goto('/reservations');
    await page
      .getByText('예매가 시작된 작품이 없습니다.', { exact: false })
      .waitFor();
    await page.screenshot({
      path: `${OUT}/SCR-D12-U69__no-started__${vp}.png`,
    });
  }
  // 시작된 작품 + 드롭다운 열림
  await perf(request, `${PREFIX}예매 중 공연`, -1);
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    await page.setViewportSize(size);
    await page.goto('/reservations');
    await page.getByRole('combobox', { name: '공연' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/SCR-D12-U69__dropdown__${vp}.png` });
    await page.keyboard.press('Escape');
  }
});
