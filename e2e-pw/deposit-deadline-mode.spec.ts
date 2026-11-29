// ----------------------------------------------------------------------
// (U67) SCR-D11 예매 설정 '입금 기한' 방식 — 사용자 결정 2026-11-30.
// ( ) 예매 후 정한 시간 안에 [N 시간] / ( ) 공연 전날 밤 12시까지(당일 온라인 예매 마감 안내).
// 전날 밤 12시까지 → 시간 칸 잠김, PUT 본문 depositDeadlineMode DAY_BEFORE + depositDeadlineHours null,
// 준비 상태 알림 info 에 방식 한 줄. 다시 시간 방식으로 바꾸면 시간이 비어 '입금 기한' 경고.
// ----------------------------------------------------------------------
import { expect, test, type APIRequestContext } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-u67-';
const DAY_MS = 24 * 60 * 60 * 1000;

function kstDate(offsetDays: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(Date.now() + offsetDays * DAY_MS)
  );
}

async function setup(request: APIRequestContext) {
  const perf = await adminApi<{ id: string }>(
    request,
    'POST',
    '/admin/performances',
    {
      title: `${PREFIX}입금 기한`,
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
  await adminApi(request, 'POST', `/admin/performances/${perf.id}/shows`, {
    showDate: kstDate(30),
    startTime: '14:00',
    venue: `${PREFIX}소극장`,
    totalSeats: 10,
    bookingOpenAt: new Date(Date.now() - DAY_MS).toISOString(),
  });
  return perf;
}

test.describe('U67 입금 기한 방식', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test("'공연 전날 밤 12시까지'를 고르면 시간 칸이 잠기고 시간 없이 저장되며 알림에 방식이 보인다", async ({
    page,
    request,
  }) => {
    // Arrange
    const perf = await setup(request);
    const puts: Record<string, unknown>[] = [];
    page.on('request', (req) => {
      if (req.method() === 'PUT' && req.url().endsWith('/booking-policy'))
        puts.push(req.postDataJSON());
    });
    await page.goto(`/performances/${perf.id}/shows`);
    const group = page.getByRole('radiogroup', { name: '입금 기한' });
    const hours = page.getByLabel('입금 기한 (시간)');
    const notice = page.locator('[role="status"][data-tone]');
    // Assert — 옛 값은 시간 방식
    await expect(
      group.getByRole('radio', { name: '예매 후 정한 시간 안에' })
    ).toBeChecked();
    await expect(hours).toHaveValue('24');
    await expect(notice).toHaveAttribute('data-tone', 'info');

    await expect(
      page.getByText(
        '입금 기한 방식이나 시간을 바꿔 저장하면 입금 대기 중인 예매의 입금 기한도 바로 다시 계산돼요.'
      )
    ).toBeVisible();
    // Act — 전날 밤 12시까지
    await group.getByRole('radio', { name: '공연 전날 밤 12시까지' }).check();
    // Assert
    await expect(hours).toBeDisabled();
    await expect(
      page.getByText('공연 당일에는 온라인 예매가 마감돼요.', { exact: false })
    ).toBeVisible();
    // Act — 저장
    await page
      .getByRole('button', { name: '저장', exact: true })
      .first()
      .click();
    // Assert
    await expect(page.getByText('저장되었습니다')).toBeVisible();
    expect(puts.at(-1)).toMatchObject({
      depositDeadlineMode: 'DAY_BEFORE',
      depositDeadlineHours: null,
    });
    await expect(notice).toHaveAttribute('data-tone', 'info');
    await expect(notice).toContainText(
      '입금 기한: 공연 전날 밤 12시까지 · 공연 당일 온라인 예매는 받지 않습니다.'
    );
    // 새로고침해도 방식이 남는다
    await page.reload();
    await expect(
      group.getByRole('radio', { name: '공연 전날 밤 12시까지' })
    ).toBeChecked();

    // Act — 다시 시간 방식(칸이 비어 있음)으로 저장
    await group.getByRole('radio', { name: '예매 후 정한 시간 안에' }).check();
    await expect(hours).toBeEnabled();
    await expect(hours).toHaveValue('');
    await page
      .getByRole('button', { name: '저장', exact: true })
      .first()
      .click();
    // Assert — 시간이 없으니 입금 기한 경고
    await expect(notice).toHaveAttribute('data-tone', 'warning');
    await expect(notice).toContainText('입금 기한');
    expect(puts.at(-1)).toMatchObject({
      depositDeadlineMode: 'HOURS',
      depositDeadlineHours: null,
    });
  });
});
