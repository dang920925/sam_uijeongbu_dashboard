import { describe, expect, it } from 'vitest';

import { isAnyShowBookingOpen } from '@/src/sections/performance-cast/utils/cast-auto-public';

const NOW = Date.parse('2026-11-30T00:00:00Z');

describe('isAnyShowBookingOpen (U68)', () => {
  it('예매 받기가 켜져 있고 오픈 시각이 지난 회차가 하나라도 있으면 true', () => {
    expect(
      isAnyShowBookingOpen(
        [
          { bookingEnabled: false, bookingOpenAt: '2026-11-01T00:00:00Z' },
          { bookingEnabled: true, bookingOpenAt: '2026-11-30T00:00:00Z' },
        ],
        NOW
      )
    ).toBe(true);
  });

  it('오픈 전·오픈 시각 없음·예매 중지뿐이면 false', () => {
    expect(
      isAnyShowBookingOpen(
        [
          { bookingEnabled: true, bookingOpenAt: '2026-12-01T00:00:00Z' },
          { bookingEnabled: true, bookingOpenAt: null },
          { bookingEnabled: false, bookingOpenAt: '2026-11-01T00:00:00Z' },
        ],
        NOW
      )
    ).toBe(false);
    expect(isAnyShowBookingOpen([], NOW)).toBe(false);
  });
});
