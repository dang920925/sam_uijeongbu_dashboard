// ----------------------------------------------------------------------
// (U67) 시안 대조용 캡처 — `PW_PORT=3266 pnpm exec playwright test --project=setup --project=capture u67.screens`.
// SCR-D11 예매 설정 카드 '입금 기한' 방식(공연 전날 밤 12시까지 선택). xs 390 · lg 1440. fixture- 픽스처.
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
const PREFIX = 'fixture-u67-';

test('U67 입금 기한 방식 캡처', async ({ page, request }) => {
  mkdirSync(OUT, { recursive: true });
  await resetMock(request);
  const perf = await adminApi<{ id: string }>(
    request,
    'POST',
    '/admin/performances',
    {
      title: `${PREFIX}정기공연`,
      type: 'PLAY',
      status: 'UPCOMING',
      description: `${PREFIX}설명`,
      isVisible: false,
    }
  );
  await adminApi(
    request,
    'PUT',
    `/admin/performances/${perf.id}/booking-policy`,
    {
      depositBank: `${PREFIX}은행`,
      depositAccountNumber: '0000-00-0000000',
      depositAccountHolder: `${PREFIX}극단`,
      maxTicketsPerBooking: 4,
      depositDeadlineHours: null,
      refundPolicyText: `${PREFIX}환불 규정`,
      depositDeadlineMode: 'DAY_BEFORE',
    }
  );
  for (const [vp, size] of Object.entries(VIEWPORTS)) {
    await page.setViewportSize(size);
    await page.goto(`/performances/${perf.id}/shows`);
    await page.getByRole('radiogroup', { name: '입금 기한' }).waitFor();
    await page.waitForTimeout(300);
    await page
      .locator('#booking-policy')
      .screenshot({ path: `${OUT}/SCR-D11-U67__deadline-mode__${vp}.png` });
  }
});
