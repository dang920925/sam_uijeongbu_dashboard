// ----------------------------------------------------------------------
// (U66) SCR-D11 "모든 회차에 한 번에 적용" — 사용자 요청 2026-11-30 "왜 회차별이죠? 일괄로 해야 하는데".
// ① 지난 회차는 기본 제외, 한 회차를 빼고 좌석 수·오픈 시각·예매 끄기를 적용 → 고른 회차에만 같은 PATCH 본문
//   (오픈 시각 +09:00), 예매가 많은 회차는 409 SHW_003 으로 실패 → 실패 회차·서버 문구, 성공분은 남음 → 실패만 다시 시도.
// ② 좌석 지정 공연은 좌석 수 칸 대신 안내, '지금' 버튼 → 오프셋 있는 오픈 시각, 고른 항목 없으면 막음.
// ③ 공연 설정(예매 설정) 빈 칸이면 알림이 예매 설정 카드로 보내고, 회차 행에 '예매 설정'이 적힌다.
// desktop(표)·mobile(카드·전체 화면 다이얼로그) 같은 테스트.
// ----------------------------------------------------------------------
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type Request,
} from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-u66-';
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const FAKE_ACCOUNT = '0000-00-0000000';
const FULL_POLICY = {
  depositBank: `${PREFIX}은행`,
  depositAccountNumber: FAKE_ACCOUNT,
  depositAccountHolder: `${PREFIX}극단`,
  maxTicketsPerBooking: 4,
  depositDeadlineHours: 24,
  refundPolicyText: `${PREFIX}환불 규정`,
};

interface Created {
  id: string;
}

interface ShowItem {
  id: string;
  totalSeats: number | null;
  bookingEnabled: boolean;
  bookingOpenAt: string | null;
  venue: string | null;
}

function kstDate(offsetDays: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(Date.now() + offsetDays * DAY_MS)
  );
}

function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${date.replaceAll('-', '.')} (${WEEKDAY[day]})`;
}

async function setup(
  request: APIRequestContext,
  title: string,
  options: { policy?: boolean } = {}
) {
  const perf = await adminApi<Created>(request, 'POST', '/admin/performances', {
    title,
    type: 'PLAY',
    status: 'UPCOMING',
    description: `${PREFIX}설명`,
    isVisible: false,
  });
  if (options.policy !== false)
    await adminApi(
      request,
      'PUT',
      `/admin/performances/${perf.id}/booking-policy`,
      FULL_POLICY
    );
  await adminApi(
    request,
    'PUT',
    `/admin/performances/${perf.id}/inviter-prices`,
    { base: 15000, samRelated: 10000 }
  );
  return perf;
}

async function createShow(
  request: APIRequestContext,
  performanceId: string,
  showDate: string,
  startTime: string
): Promise<Created> {
  return adminApi<Created>(
    request,
    'POST',
    `/admin/performances/${performanceId}/shows`,
    {
      showDate,
      startTime,
      venue: `${PREFIX}소극장`,
      totalSeats: 10,
      bookingOpenAt: new Date(Date.now() - DAY_MS).toISOString(),
    }
  );
}

async function listShows(request: APIRequestContext, performanceId: string) {
  const res = await adminApi<{ items: ShowItem[] }>(
    request,
    'GET',
    `/admin/performances/${performanceId}/shows`
  );
  return res.items;
}

/** 회차 PATCH 요청(BFF 경유)을 모은다 */
function capturePatches(page: Page) {
  const patches: { id: string; body: Record<string, unknown> }[] = [];
  page.on('request', (req: Request) => {
    const m = /\/api\/backend\/v1\/admin\/shows\/([^/?]+)$/.exec(req.url());
    if (req.method() === 'PATCH' && m)
      patches.push({ id: m[1], body: req.postDataJSON() });
  });
  return patches;
}

async function openBulk(page: Page, performanceId: string) {
  await page.goto(`/performances/${performanceId}/shows`);
  await page.getByRole('button', { name: '모든 회차에 한 번에 적용' }).click();
  const dialog = page.getByRole('dialog', { name: '모든 회차에 한 번에 적용' });
  await expect(dialog).toBeVisible();
  return dialog;
}

const target = (date: string, time: string) =>
  `적용 대상 ${dateLabel(date)} ${time}`;

test.describe('U66 회차 일괄 설정', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('한 회차를 빼고 적용하면 고른 회차에만 같은 PATCH(+09:00)를 보내고, 실패 회차는 문구와 함께 다시 시도할 수 있다', async ({
    page,
    request,
  }) => {
    // Arrange — A(예매 4매) · B · C 는 앞으로, D 는 지난 회차
    const perf = await setup(request, `${PREFIX}일괄`);
    const [dA, dB, dC, dD] = [
      kstDate(20),
      kstDate(21),
      kstDate(22),
      kstDate(-2),
    ];
    const showA = await createShow(request, perf.id, dA, '14:00');
    const showB = await createShow(request, perf.id, dB, '14:00');
    const showC = await createShow(request, perf.id, dC, '19:30');
    const showD = await createShow(request, perf.id, dD, '14:00');
    const tiers = await adminApi<{ items: { id: string; name: string }[] }>(
      request,
      'GET',
      `/admin/performances/${perf.id}/price-tiers`
    );
    await adminApi(request, 'POST', '/__mock/booking/reservation', {
      showId: showA.id,
      items: [{ tierId: tiers.items[0].id, quantity: 4 }],
      bookerName: `${PREFIX}예매자`,
      bookerPhone: '010-0000-0000',
    });
    const patches = capturePatches(page);
    const openDate = kstDate(1);

    // Act — 열기
    const dialog = await openBulk(page, perf.id);
    // Assert — 지난 회차는 기본 제외 + 안내
    await expect(dialog.getByLabel(target(dD, '14:00'))).not.toBeChecked();
    await expect(dialog.getByText('지난 회차')).toBeVisible();
    await expect(
      dialog.getByText(
        '이미 시작했거나 종료된 회차는 기본으로 빠져 있습니다.',
        {
          exact: false,
        }
      )
    ).toBeVisible();
    await expect(dialog.getByLabel(target(dA, '14:00'))).toBeChecked();
    await expect(dialog.getByText('4개 중 3개 선택')).toBeVisible();

    // Act — C 빼고, 좌석 2(A 는 4매 예매라 실패) · 오픈 시각 · 예매 끄기
    await dialog.getByLabel(target(dC, '19:30')).uncheck();
    await dialog.getByLabel('총 좌석 수', { exact: true }).fill('2');
    await expect(dialog.getByLabel('총 좌석 수 바꾸기')).toBeChecked();
    await dialog.getByLabel('예매 오픈 날짜', { exact: true }).fill(openDate);
    await dialog.getByLabel('예매 오픈 시각', { exact: true }).fill('10:00');
    await dialog.getByRole('button', { name: '끄기(예매 중지)' }).click();
    await dialog.getByRole('button', { name: '회차 2개에 적용' }).click();

    // Assert — 부분 실패 문구(서버 message 그대로), 다이얼로그는 열린 채
    await expect(dialog.getByRole('alert')).toContainText(
      '1개는 적용했고 1개는 적용하지 못했습니다.'
    );
    await expect(dialog.getByRole('alert')).toContainText(
      `${dateLabel(dA)} 14:00 — 좌석 수를 이미 예매된 4석보다 적게 줄일 수 없습니다.`
    );
    // 보낸 본문 — 고른 두 회차에만, 고른 칸만, 오픈 시각은 +09:00
    const expected = {
      totalSeats: 2,
      bookingOpenAt: `${openDate}T10:00:00+09:00`,
      bookingEnabled: false,
    };
    expect(patches.map((p) => p.id).sort()).toEqual(
      [showA.id, showB.id].sort()
    );
    for (const patch of patches) expect(patch.body).toEqual(expected);
    // 성공한 B 는 바뀌고(되돌리지 않음), A·C·D 는 그대로
    const after = await listShows(request, perf.id);
    const byId = (id: string) => after.find((s) => s.id === id);
    expect(byId(showB.id)).toMatchObject({
      totalSeats: 2,
      bookingEnabled: false,
    });
    expect(byId(showB.id)?.bookingOpenAt).toBe(
      new Date(`${openDate}T10:00:00+09:00`).toISOString()
    );
    expect(byId(showA.id)).toMatchObject({
      totalSeats: 10,
      bookingEnabled: true,
    });
    expect(byId(showC.id)).toMatchObject({
      totalSeats: 10,
      bookingEnabled: true,
    });
    expect(byId(showD.id)).toMatchObject({
      totalSeats: 10,
      bookingEnabled: true,
    });
    // Act — 실패한 A 만 남아 있다 → 좌석을 고쳐 다시 시도
    await expect(dialog.getByLabel(target(dA, '14:00'))).toBeChecked();
    await expect(dialog.getByLabel(target(dB, '14:00'))).not.toBeChecked();
    await dialog.getByLabel('총 좌석 수', { exact: true }).fill('20');
    await dialog.getByRole('button', { name: '회차 1개에 적용' }).click();
    // Assert
    await expect(dialog).toBeHidden();
    await expect(page.getByText('회차 1개에 적용했습니다')).toBeVisible();
    expect(patches).toHaveLength(3);
    expect(patches[2]).toEqual({
      id: showA.id,
      body: { ...expected, totalSeats: 20 },
    });
    // 목록도 다시 받아 B 가 마감으로 보인다(다이얼로그가 닫힌 뒤 — 열려 있으면 뒤 화면은 aria-hidden)
    await expect(
      page
        .getByRole(test.info().project.name === 'mobile' ? 'listitem' : 'row')
        .filter({ hasText: dateLabel(dB) })
        .first()
    ).toContainText('마감');
  });

  test("좌석 지정 공연은 좌석 수를 막고, '지금'은 +09:00 오프셋으로 보내며, 고른 항목이 없으면 막는다", async ({
    page,
    request,
  }) => {
    // Arrange
    const perf = await setup(request, `${PREFIX}좌석 지정`);
    const show = await createShow(request, perf.id, kstDate(30), '14:00');
    await adminApi(request, 'PATCH', `/admin/performances/${perf.id}`, {
      seatSelectionEnabled: true,
    });
    const patches = capturePatches(page);
    // Act
    const dialog = await openBulk(page, perf.id);
    // Assert — 좌석 칸 없음 + 안내
    await expect(dialog.getByLabel('총 좌석 수', { exact: true })).toHaveCount(
      0
    );
    await expect(
      dialog.getByText('좌석 지정 예매가 켜져 있어', { exact: false })
    ).toBeVisible();
    // Act — 아무것도 안 고르고 제출
    await dialog.getByRole('button', { name: '회차 1개에 적용' }).click();
    // Assert
    await expect(
      dialog.getByText('바꿀 항목을 하나 이상 골라주세요')
    ).toBeVisible();
    expect(patches).toHaveLength(0);
    // Act — '지금' + 장소
    await dialog.getByRole('button', { name: '지금' }).click();
    await expect(dialog.getByLabel('예매 오픈 시각 바꾸기')).toBeChecked();
    await dialog.getByLabel('장소', { exact: true }).fill(`${PREFIX}대극장`);
    await dialog.getByRole('button', { name: '회차 1개에 적용' }).click();
    // Assert
    await expect(dialog).toBeHidden();
    await expect(page.getByText('회차 1개에 적용했습니다')).toBeVisible();
    expect(patches).toHaveLength(1);
    expect(patches[0].id).toBe(show.id);
    expect(Object.keys(patches[0].body).sort()).toEqual([
      'bookingOpenAt',
      'venue',
    ]);
    expect(patches[0].body.bookingOpenAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+09:00$/
    );
    expect(patches[0].body.venue).toBe(`${PREFIX}대극장`);
  });

  test('예매 설정이 비어 있으면 알림이 예매 설정 카드로 보내고 회차 행에 예매 설정이 적힌다', async ({
    page,
    request,
  }) => {
    // Arrange — 회차는 다 채웠고 공연 예매 설정만 비어 있다
    const perf = await setup(request, `${PREFIX}설정 안내`, { policy: false });
    const date = kstDate(25);
    await createShow(request, perf.id, date, '14:00');
    // Act
    await page.goto(`/performances/${perf.id}/shows`);
    const notice = page.locator('[role="status"][data-tone]');
    // Assert
    await expect(notice).toHaveAttribute('data-tone', 'warning');
    await expect(notice).toContainText(
      "회차가 아니라 이 공연의 '예매 설정'에서 한 번만 채우면"
    );
    await expect(
      page
        .getByRole(test.info().project.name === 'mobile' ? 'listitem' : 'row')
        .filter({ hasText: dateLabel(date) })
        .first()
    ).toContainText('빈 칸: 예매 설정');
    // Act
    await notice.getByRole('link', { name: '예매 설정으로 이동' }).click();
    // Assert
    await expect(page).toHaveURL(/#booking-policy$/);
    await expect(page.getByLabel('입금 은행')).toBeInViewport();
  });
});
