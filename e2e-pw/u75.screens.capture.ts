// ----------------------------------------------------------------------
// (U75) 시안 대조용 캡처 — `PW_PORT=3275 pnpm exec playwright test --project=setup --project=capture u75.screens`.
// SCR-D13 회차 고르기: 공연 드롭다운 + 회차 탭(6개 이하) · 공연 드롭다운 열림 · 회차 7개 이상 = 회차 드롭다운. xs 390 · lg 1440.
// ----------------------------------------------------------------------
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { test, type APIRequestContext } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const OUT = resolve(
  process.env.SCREEN_DIR ?? '../../output/sam-uijeongbu/dashboard-screens/u75'
);
const VIEWPORTS = {
  lg: { width: 1440, height: 900 },
  xs: { width: 390, height: 844 },
} as const;
const PREFIX = 'fixture-u75-';
const DAY_MS = 24 * 60 * 60 * 1000;

async function perf(
  request: APIRequestContext,
  title: string,
  shows: { showDate: string; startTime: string }[]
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
  for (const show of shows)
    await adminApi(request, 'POST', `/admin/performances/${p.id}/shows`, {
      ...show,
      totalSeats: 30,
      bookingOpenAt: new Date(Date.now() - DAY_MS).toISOString(),
    });
}

test('U75 입장 체크 회차 고르기 캡처', async ({ page, request }) => {
  mkdirSync(OUT, { recursive: true });
  await resetMock(request);
  await perf(
    request,
    '봄날의 약속',
    ['14:00', '18:00'].flatMap((startTime) =>
      ['2099-12-12', '2099-12-13'].map((showDate) => ({ showDate, startTime }))
    )
  );
  await perf(request, '첫사랑', [
    { showDate: '2099-12-20', startTime: '14:00' },
    { showDate: '2099-12-21', startTime: '19:30' },
  ]);
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    await page.setViewportSize(size);
    await page.goto('/admission');
    await page.getByRole('group', { name: '회차' }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/SCR-D13-U75__tabs__${vp}.png` });
    await page.getByRole('combobox', { name: '공연' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `${OUT}/SCR-D13-U75__perf-open__${vp}.png`,
    });
    await page.keyboard.press('Escape');
  }
  // 회차 7개 이상 → 회차 드롭다운
  await resetMock(request);
  await perf(
    request,
    '장기 공연',
    Array.from({ length: 8 }, (_, i) => ({
      showDate: `2099-12-${String(12 + i).padStart(2, '0')}`,
      startTime: '19:00',
    }))
  );
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    await page.setViewportSize(size);
    await page.goto('/admission');
    await page.getByRole('combobox', { name: '회차' }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/SCR-D13-U75__select__${vp}.png` });
    await page.getByRole('combobox', { name: '회차' }).click();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `${OUT}/SCR-D13-U75__select-open__${vp}.png`,
    });
    await page.keyboard.press('Escape');
  }
});
