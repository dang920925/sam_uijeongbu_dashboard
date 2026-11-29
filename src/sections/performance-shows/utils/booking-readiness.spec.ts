import { describe, expect, it } from 'vitest';

import {
  buildReadinessNotice,
  showOnlyMissingFields,
  toRowMissingText,
} from '@/src/sections/performance-shows/utils/booking-readiness';

describe('booking-readiness', () => {
  it('공연 설정 빈 칸 → 가격 두 개(U41) → 회차 빈 칸 개수 순서로 한 줄 경고를 만든다', () => {
    // Arrange — 회차 missingFields 에는 공연 설정 필드·basePrice·samRelatedPrice 도 섞여 온다(develop §11.4·§11.10)
    const policyMissing = [
      'refundPolicyText',
      'depositAccountNumber',
      'depositAccountHolder',
      'depositDeadlineHours',
    ];
    const shows = [
      ['bookingOpenAt', 'samRelatedPrice', 'basePrice', ...policyMissing],
      ['bookingOpenAt', 'samRelatedPrice', 'basePrice', ...policyMissing],
      ['bookingOpenAt', 'samRelatedPrice', 'basePrice', ...policyMissing],
      ['basePrice', 'bookingOpenAt'],
    ];
    // Act
    const notice = buildReadinessNotice(policyMissing, shows);
    // Assert
    expect(notice?.tone).toBe('warning');
    expect(notice?.message).toBe(
      '예매를 열려면 다음 항목을 채워주세요: 계좌번호, 예금주, 입금 기한, 취소·환불 규정, 기본가, SAM 관계자가, 예매 오픈 시각(회차 4개)'
    );
    // (U66) 공연 단위 빈 칸은 어디서 채우는지 + 카드 링크
    expect(notice?.hints).toHaveLength(2);
    expect(notice?.links).toEqual([
      { href: '#booking-policy', label: '예매 설정으로 이동' },
      { href: '#booking-price', label: '가격으로 이동' },
    ]);
  });

  it('모두 채워졌으면 info 문구, 회차가 없으면 알림이 없다', () => {
    expect(buildReadinessNotice([], [[], []])).toEqual({
      tone: 'info',
      message:
        '예매 조건이 모두 채워졌습니다. 오픈 시각이 되면 예매가 열립니다.',
      hints: [],
      links: [],
    });
    expect(buildReadinessNotice(['depositBank'], [])).toBeNull();
  });

  it('SAM 관계자가만 없으면 그 항목만 경고한다(U41 IP-5)', () => {
    expect(
      buildReadinessNotice([], [['samRelatedPrice'], ['samRelatedPrice']])
    ).toMatchObject({
      tone: 'warning',
      message: '예매를 열려면 다음 항목을 채워주세요: SAM 관계자가',
      links: [{ href: '#booking-price', label: '가격으로 이동' }],
    });
  });

  it('회차 행 빈 칸은 회차 필드는 짧은 이름, 공연 단위는 카드 이름(예매 설정·가격)으로 묶는다(U66)', () => {
    expect(
      toRowMissingText(['bookingOpenAt', 'depositBank', 'basePrice'])
    ).toBe('빈 칸: 오픈 시각, 예매 설정, 가격');
    expect(toRowMissingText(['depositDeadlineHours', 'refundPolicyText'])).toBe(
      '빈 칸: 예매 설정'
    );
    expect(toRowMissingText([])).toBeNull();
    expect(showOnlyMissingFields(['unknownField', 'totalSeats'])).toEqual([
      'totalSeats',
      'unknownField',
    ]);
  });
});

describe('U35 seatMap 빈 칸', () => {
  it('좌석 배치가 없는 회차는 "좌석 배치"로 적는다', () => {
    expect(toRowMissingText(['seatMap'])).toBe('빈 칸: 좌석 배치');
    expect(buildReadinessNotice([], [['seatMap'], []])?.message).toBe(
      '예매를 열려면 다음 항목을 채워주세요: 좌석 배치(회차 1개)'
    );
  });
});

describe('U66 공연 설정 빈 칸 안내', () => {
  it('예매 설정 응답이 비었다고 안 해도 회차 missingFields 의 공연 설정 필드를 알리고 예매 설정으로 보낸다', () => {
    // Arrange — 회차 응답에만 입금 기한·환불 규정이 섞여 옴
    const shows = [['depositDeadlineHours', 'refundPolicyText']];
    // Act
    const notice = buildReadinessNotice([], shows);
    // Assert
    expect(notice?.message).toBe(
      '예매를 열려면 다음 항목을 채워주세요: 입금 기한, 취소·환불 규정'
    );
    expect(notice?.hints[0]).toContain("'예매 설정'");
    expect(notice?.links).toEqual([
      { href: '#booking-policy', label: '예매 설정으로 이동' },
    ]);
  });
});

describe('U67 입금 기한 방식', () => {
  it("'공연 전날 밤 12시까지'면 모두 채워진 info 알림에도 그 방식을 적는다", () => {
    expect(buildReadinessNotice([], [[]], 'DAY_BEFORE')).toEqual({
      tone: 'info',
      message:
        '예매 조건이 모두 채워졌습니다. 오픈 시각이 되면 예매가 열립니다.',
      hints: [
        '입금 기한: 공연 전날 밤 12시까지 · 공연 당일 온라인 예매는 받지 않습니다.',
      ],
      links: [],
    });
    expect(buildReadinessNotice([], [[]], 'HOURS')?.hints).toEqual([]);
  });
});
