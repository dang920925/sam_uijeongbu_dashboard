// ----------------------------------------------------------------------
// (U68) 시안 대조용 캡처 — `PW_PORT=3266 pnpm exec playwright test --project=setup --project=capture u68.screens`.
// SCR-D14 '홈페이지 공개' 읽기 전용 카드(공개 스위치 없음) — 예매 전 / 공개 중. xs 390 · lg 1440. fixture- 픽스처.
// ----------------------------------------------------------------------
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { test } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const OUT = resolve(
  process.env.SCREEN_DIR ?? '../../output/sam-uijeongbu/front-end-screens/u66'
);
const VIEWPORTS = {
  lg: { width: 1440, height: 900 },
  xs: { width: 390, height: 844 },
} as const;

test('U68 홈페이지 공개 안내 캡처', async ({ page, request }) => {
  mkdirSync(OUT, { recursive: true });
  await resetMock(request);
  const perf = await adminApi<{ id: string }>(
    request,
    'POST',
    '/admin/performances',
    {
      title: 'fixture-u68-작품',
      type: 'PLAY',
      status: 'UPCOMING',
      isVisible: true,
    }
  );
  const shoot = async (name: string) => {
    for (const [vp, size] of Object.entries(VIEWPORTS)) {
      await page.setViewportSize(size);
      await page.goto(`/performances/${perf.id}/cast`);
      const card = page.getByTestId('cast-public-card');
      await card.waitFor();
      await page.waitForTimeout(300);
      await card
        .locator('xpath=ancestor::section[1]')
        .screenshot({ path: `${OUT}/SCR-D14-U68__${name}__${vp}.png` });
    }
  };
  await shoot('not-yet');
  await adminApi(request, 'POST', `/admin/performances/${perf.id}/shows`, {
    showDate: new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
    }).format(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)),
    startTime: '14:00',
    totalSeats: 10,
    bookingOpenAt: new Date(Date.now() - 60_000).toISOString(),
  });
  await shoot('public');
});
