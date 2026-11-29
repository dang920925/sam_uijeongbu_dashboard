// ----------------------------------------------------------------------
// (U66) 시안 대조용 캡처 — `PW_PORT=3266 pnpm exec playwright test --project=setup --project=capture u66.screens`.
// SCR-D11 회차 관리 머리 "모든 회차에 한 번에 적용" · 일괄 다이얼로그(입력 · 부분 실패) · 예매 설정 안내 알림.
// xs 390(전체 화면 다이얼로그) · lg 1440. 데이터는 fixture- 픽스처(실데이터 아님).
// ----------------------------------------------------------------------
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { test, type APIRequestContext, type Page } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const OUT = resolve(
  process.env.SCREEN_DIR ?? '../../output/sam-uijeongbu/front-end-screens/u66'
);
const VIEWPORTS = {
  lg: { width: 1440, height: 900 },
  xs: { width: 390, height: 844 },
} as const;
const PREFIX = 'fixture-u66-';
const DAY_MS = 24 * 60 * 60 * 1000;

function kstDate(offsetDays: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(Date.now() + offsetDays * DAY_MS)
  );
}

async function seed(request: APIRequestContext, withPolicy: boolean) {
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
  if (withPolicy)
    await adminApi(
      request,
      'PUT',
      `/admin/performances/${perf.id}/booking-policy`,
      {
        depositBank: `${PREFIX}은행`,
        depositAccountNumber: '0000-00-0000000',
        depositAccountHolder: `${PREFIX}극단`,
        maxTicketsPerBooking: 4,
        depositDeadlineHours: 24,
        refundPolicyText: `${PREFIX}환불 규정`,
      }
    );
  await adminApi(
    request,
    'PUT',
    `/admin/performances/${perf.id}/inviter-prices`,
    { base: 15000, samRelated: 10000 }
  );
  const ids: string[] = [];
  for (const [offset, time] of [
    [-2, '14:00'],
    [20, '14:00'],
    [20, '19:00'],
    [21, '14:00'],
    [21, '19:00'],
  ] as const) {
    const show = await adminApi<{ id: string }>(
      request,
      'POST',
      `/admin/performances/${perf.id}/shows`,
      {
        showDate: kstDate(offset),
        startTime: time,
        venue: `${PREFIX}소극장`,
        totalSeats: 10,
        bookingOpenAt: null,
      }
    );
    ids.push(show.id);
  }
  const tiers = await adminApi<{ items: { id: string }[] }>(
    request,
    'GET',
    `/admin/performances/${perf.id}/price-tiers`
  );
  await adminApi(request, 'POST', '/__mock/booking/reservation', {
    showId: ids[1],
    items: [{ tierId: tiers.items[0].id, quantity: 4 }],
    bookerName: `${PREFIX}예매자`,
    bookerPhone: '010-0000-0000',
  });
  return { performanceId: perf.id, showIds: ids };
}

async function prepare(page: Page) {
  await page.addStyleTag({
    content: 'header { position: static !important; }',
  });
}

async function shootDialog(page: Page, name: string, vp: 'lg' | 'xs') {
  await page.waitForTimeout(400);
  if (vp === 'xs') {
    // 전체 화면 시트 — 본문 스크롤을 펼쳐 끝까지 찍는다(캡처 전용)
    await page.addStyleTag({
      content:
        '.MuiDialog-paper { height: auto !important; max-height: none !important; } .MuiDialogContent-root { overflow: visible !important; } .MuiDialog-container { height: auto !important; }',
    });
    await page.waitForTimeout(200);
    await page
      .locator('.MuiDialog-paper')
      .screenshot({ path: `${OUT}/SCR-D11-U66__${name}__${vp}.png` });
    return;
  }
  await page.screenshot({ path: `${OUT}/SCR-D11-U66__${name}__${vp}.png` });
}

test('U66 회차 일괄 설정 캡처', async ({ page, request }) => {
  test.setTimeout(120_000);
  mkdirSync(OUT, { recursive: true });

  for (const vp of ['lg', 'xs'] as const) {
    await resetMock(request);
    const data = await seed(request, false);
    await page.setViewportSize(VIEWPORTS[vp]);
    await page.goto(`/performances/${data.performanceId}/shows`);
    await prepare(page);

    // ① 예매 설정 안내 알림 + 회차 관리 머리
    await page.getByRole('heading', { name: '회차 관리' }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `${OUT}/SCR-D11-U66__notice__${vp}.png`,
      fullPage: true,
    });

    // ② 다이얼로그 — 입력한 상태
    await page
      .getByRole('button', { name: '모든 회차에 한 번에 적용' })
      .click();
    const dialog = page.getByRole('dialog', {
      name: '모든 회차에 한 번에 적용',
    });
    await dialog.getByLabel('총 좌석 수', { exact: true }).fill('80');
    await dialog.getByLabel('예매 오픈 날짜', { exact: true }).fill(kstDate(1));
    await dialog.getByLabel('예매 오픈 시각', { exact: true }).fill('10:00');
    await dialog.getByRole('button', { name: '켜기' }).click();
    await dialog
      .getByLabel(/적용 대상 .* 19:00$/)
      .last()
      .uncheck();
    await shootDialog(page, 'bulk-dialog', vp);

    // ③ 부분 실패 — 4매 예매된 회차에 좌석 2석 → 409 SHW_003(나머지는 적용)
    await page.reload();
    await prepare(page);
    await page
      .getByRole('button', { name: '모든 회차에 한 번에 적용' })
      .click();
    await dialog.getByLabel('총 좌석 수', { exact: true }).fill('2');
    await dialog.getByRole('button', { name: /회차 \d+개에 적용/ }).click();
    await dialog.getByRole('alert').waitFor();
    await dialog.getByRole('alert').scrollIntoViewIfNeeded();
    await shootDialog(page, 'bulk-partial-failure', vp);
  }
});
