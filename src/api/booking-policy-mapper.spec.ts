import { describe, expect, it } from 'vitest';

import {
  fromBookingPolicyResponse,
  toBookingPolicyFormInput,
  toBookingPolicyUpsertRequest,
} from '@/src/api/booking-policy-mapper';

describe('booking-policy-mapper', () => {
  it('빈 칸은 null, 1인 최대·입금 기한은 정수로 요청을 만든다', () => {
    // Act
    const request = toBookingPolicyUpsertRequest({
      inquiryContact: ' https://open.kakao.com/o/fixture ',
      depositBank: ' fixture-은행 ',
      depositAccountNumber: '',
      depositAccountHolder: '  ',
      maxTicketsPerBooking: '4',
      depositDeadlineHours: '',
      refundPolicyText: ' 첫 줄\n둘째 줄 ',
      depositDeadlineMode: 'HOURS',
    });
    // Assert
    expect(request).toEqual({
      inquiryContact: 'https://open.kakao.com/o/fixture',
      depositBank: 'fixture-은행',
      depositAccountNumber: null,
      depositAccountHolder: null,
      maxTicketsPerBooking: 4,
      depositDeadlineHours: null,
      refundPolicyText: '첫 줄\n둘째 줄',
      depositDeadlineMode: 'HOURS',
    });
  });

  it('응답의 null 을 화면 모델에 두고 폼 값은 빈 문자열·숫자 문자열로 바꾼다', () => {
    // Arrange
    const response = {
      performanceId: 'p1',
      inquiryContact: null,
      depositBank: null,
      depositAccountNumber: '123-456',
      depositAccountHolder: null,
      maxTicketsPerBooking: 2,
      depositDeadlineHours: 24,
      refundPolicyText: null,
      missingFields: [
        'depositBank',
        'depositAccountHolder',
        'refundPolicyText',
      ],
    };
    // Act
    const policy = fromBookingPolicyResponse(response);
    const form = toBookingPolicyFormInput(policy);
    // Assert — (U67) 옛 응답엔 depositDeadlineMode 가 없다 → HOURS
    expect(policy).toEqual({ ...response, depositDeadlineMode: 'HOURS' });
    expect(form).toEqual({
      inquiryContact: '',
      depositBank: '',
      depositAccountNumber: '123-456',
      depositAccountHolder: '',
      maxTicketsPerBooking: '2',
      depositDeadlineHours: '24',
      refundPolicyText: '',
      depositDeadlineMode: 'HOURS',
    });
  });

  it("(U67) '공연 전날 밤 12시까지'면 입금 기한 시간은 칸 값과 상관없이 null 로 보내고 방식을 함께 보낸다", () => {
    // Arrange
    const policy = fromBookingPolicyResponse({
      performanceId: 'p1',
      inquiryContact: null,
      depositBank: 'fixture-은행',
      depositAccountNumber: null,
      depositAccountHolder: null,
      maxTicketsPerBooking: null,
      depositDeadlineHours: 24,
      refundPolicyText: null,
      depositDeadlineMode: 'DAY_BEFORE',
      missingFields: [],
    });
    const form = toBookingPolicyFormInput(policy);
    // Act
    const request = toBookingPolicyUpsertRequest(form);
    // Assert
    expect(form.depositDeadlineMode).toBe('DAY_BEFORE');
    expect(request.depositDeadlineHours).toBeNull();
    expect(request.depositDeadlineMode).toBe('DAY_BEFORE');
  });
});
