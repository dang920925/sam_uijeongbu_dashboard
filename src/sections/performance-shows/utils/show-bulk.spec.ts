import { describe, expect, it } from 'vitest';

import {
  bulkExcludeReason,
  defaultBulkSelection,
  EMPTY_SHOW_BULK_FORM,
  hasShowBulkError,
  nowKstParts,
  toShowBulkPatch,
  validateShowBulkForm,
} from '@/src/sections/performance-shows/utils/show-bulk';

// 2026-11-30 08:05 KST
const NOW = new Date('2026-11-29T23:05:00Z');

describe('show-bulk 대상 회차', () => {
  it('시작 시각(KST)이 지났거나 종료 상태인 회차는 기본에서 뺀다', () => {
    // Arrange
    const shows = [
      {
        id: 'a',
        status: 'UPCOMING' as const,
        showDate: '2026-11-30',
        startTime: '08:00',
      },
      {
        id: 'b',
        status: 'UPCOMING' as const,
        showDate: '2026-11-30',
        startTime: '19:30',
      },
      {
        id: 'c',
        status: 'COMPLETED' as const,
        showDate: '2026-12-12',
        startTime: '14:00',
      },
      {
        id: 'd',
        status: 'BOOKING_OPEN' as const,
        showDate: '2026-12-13',
        startTime: '14:00',
      },
    ];
    // Act
    const selected = defaultBulkSelection(shows, NOW);
    // Assert
    expect(selected).toEqual(['b', 'd']);
    expect(bulkExcludeReason(shows[0], NOW)).toBe('past');
    expect(bulkExcludeReason(shows[2], NOW)).toBe('completed');
    expect(bulkExcludeReason(shows[1], NOW)).toBeNull();
  });

  it("'지금'은 KST 날짜·시각 두 칸으로 바꾼다", () => {
    expect(nowKstParts(NOW)).toEqual({ date: '2026-11-30', time: '08:05' });
  });
});

describe('show-bulk 검증', () => {
  it('고른 항목이 없으면 폼 오류, 대상이 없으면 대상 오류를 돌려준다', () => {
    expect(validateShowBulkForm(EMPTY_SHOW_BULK_FORM, false, 3).form).toBe(
      '바꿀 항목을 하나 이상 골라주세요'
    );
    expect(
      validateShowBulkForm({ ...EMPTY_SHOW_BULK_FORM, booking: 'on' }, false, 0)
        .form
    ).toBe('적용할 회차를 하나 이상 골라주세요');
  });

  it('좌석 수는 고르면 필수이고 0~10000 정수만 통과한다', () => {
    const base = { ...EMPTY_SHOW_BULK_FORM, applySeats: true };
    expect(validateShowBulkForm(base, false, 1).totalSeats).toBe(
      '좌석 수를 입력해주세요'
    );
    expect(
      validateShowBulkForm({ ...base, totalSeats: '10001' }, false, 1)
        .totalSeats
    ).toBe('입력값을 확인해주세요.');
    expect(
      hasShowBulkError(
        validateShowBulkForm({ ...base, totalSeats: '120' }, false, 1)
      )
    ).toBe(false);
  });

  it('좌석 지정 공연이면 좌석 수만 고른 것은 고른 항목으로 치지 않는다', () => {
    const form = { ...EMPTY_SHOW_BULK_FORM, applySeats: true, totalSeats: '' };
    const errors = validateShowBulkForm(form, true, 2);
    expect(errors.totalSeats).toBeNull();
    expect(errors.form).toBe('바꿀 항목을 하나 이상 골라주세요');
  });

  it('오픈 시각은 날짜·시각이 모두 있어야 하고, 장소는 고르면 비울 수 없다', () => {
    const errors = validateShowBulkForm(
      {
        ...EMPTY_SHOW_BULK_FORM,
        applyOpenAt: true,
        openDate: '2026-12-01',
        applyVenue: true,
        venue: '  ',
      },
      false,
      1
    );
    expect(errors.openAt).toBe('오픈 날짜와 시각을 모두 입력해주세요');
    expect(errors.venue).toBe('장소를 입력해주세요');
  });
});

describe('show-bulk PATCH 본문', () => {
  it('고른 항목만 담고 오픈 시각은 +09:00 오프셋으로 보낸다', () => {
    // Arrange
    const form = {
      ...EMPTY_SHOW_BULK_FORM,
      applySeats: true,
      totalSeats: ' 120 ',
      applyOpenAt: true,
      openDate: '2026-11-30',
      openTime: '08:05',
      booking: 'on' as const,
      venue: '무시되는 값',
    };
    // Act
    const patch = toShowBulkPatch(form, false);
    // Assert
    expect(patch).toEqual({
      totalSeats: 120,
      bookingOpenAt: '2026-11-30T08:05:00+09:00',
      bookingEnabled: true,
    });
  });

  it('좌석 지정 공연이면 좌석 수를 빼고, 예매 끄기·장소만 보낸다', () => {
    const patch = toShowBulkPatch(
      {
        ...EMPTY_SHOW_BULK_FORM,
        applySeats: true,
        totalSeats: '50',
        booking: 'off',
        applyVenue: true,
        venue: ' 의정부 소극장 ',
      },
      true
    );
    expect(patch).toEqual({ bookingEnabled: false, venue: '의정부 소극장' });
  });
});
