import { describe, expect, it } from 'vitest';

import {
  bookingStartedPerformanceIds,
  pickPerformanceId,
} from '@/src/sections/reservations/utils/pick-performance';

const NOW = Date.parse('2026-11-30T00:00:00Z');

describe('bookingStartedPerformanceIds (U69)', () => {
  it('예매 받기가 켜져 있고 오픈 시각이 지난 회차가 있는 공연만, 처음 나온 순서로 한 번씩 돌려준다', () => {
    // Arrange
    const shows = [
      {
        performanceId: 'later',
        bookingEnabled: true,
        bookingOpenAt: '2026-12-01T00:00:00Z',
      },
      {
        performanceId: 'open',
        bookingEnabled: true,
        bookingOpenAt: '2026-11-29T00:00:00Z',
      },
      {
        performanceId: 'stopped',
        bookingEnabled: false,
        bookingOpenAt: '2026-11-01T00:00:00Z',
      },
      { performanceId: 'no-open', bookingEnabled: true, bookingOpenAt: null },
      {
        performanceId: 'open',
        bookingEnabled: true,
        bookingOpenAt: '2026-11-30T00:00:00Z',
      },
      {
        performanceId: 'later',
        bookingEnabled: true,
        bookingOpenAt: '2026-11-30T00:00:00Z',
      },
    ];
    // Act
    const ids = bookingStartedPerformanceIds(shows, NOW);
    // Assert — 오픈 시각 = 지금도 시작으로 본다
    expect(ids).toEqual(['open', 'later']);
  });
});

describe('pickPerformanceId', () => {
  const allIds = ['p-1', 'p-2', 'p-3'];

  it('고른 공연(URL 포함)은 기본 목록 밖이어도 고른다', () => {
    expect(
      pickPerformanceId({
        chosenId: 'p-3',
        nearestId: 'p-2',
        allIds,
        visibleIds: ['p-2'],
      })
    ).toBe('p-3');
  });

  it('없는 공연은 건너뛰고, 가장 가까운 회차의 공연은 목록 안일 때만 고른다', () => {
    expect(
      pickPerformanceId({
        chosenId: 'p-x',
        nearestId: 'p-1',
        allIds,
        visibleIds: ['p-2', 'p-3'],
      })
    ).toBe('p-2');
    expect(
      pickPerformanceId({
        chosenId: null,
        nearestId: 'p-3',
        allIds,
        visibleIds: ['p-2', 'p-3'],
      })
    ).toBe('p-3');
  });

  it('보이는 공연이 없으면 null(예매 시작된 작품 없음 안내)', () => {
    expect(
      pickPerformanceId({
        chosenId: undefined,
        nearestId: 'p-1',
        allIds,
        visibleIds: [],
      })
    ).toBeNull();
  });
});
