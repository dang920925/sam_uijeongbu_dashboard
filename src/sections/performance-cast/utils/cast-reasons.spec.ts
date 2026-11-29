import { describe, expect, it } from 'vitest';

import {
  castReason,
  creditReason,
} from '@/src/sections/performance-cast/utils/cast-reasons';
import type { AdminCredit } from '@/src/types/cast';

const ON = { performanceVisible: true, bookingOpen: true };
const actor = (isVisible: boolean) => ({
  actorProfileId: 'p',
  memberId: 'm',
  name: 'fixture-배우',
  isVisible,
  note: null,
});
const credit = (overrides: Partial<AdminCredit> = {}): AdminCredit => ({
  id: 'c',
  title: '연출',
  staff: null,
  member: null,
  displayName: 'fixture-이름',
  sortOrder: 0,
  isVisible: true,
  publicNow: false,
  ...overrides,
});

describe('castReason', () => {
  it('공개 중이면 이유가 없다', () => {
    expect(castReason(true, '햄릿', [], ON)).toBeNull();
  });

  it('작품 비노출 → 예매 전 순서로 이유를 고른다(U68 — 공개 스위치는 보지 않음)', () => {
    expect(
      castReason(false, '햄릿', [], {
        performanceVisible: false,
        bookingOpen: false,
      })
    ).toBe('공개 안 됨 — 작품 비노출');
    expect(
      castReason(false, '햄릿', [], {
        performanceVisible: true,
        bookingOpen: false,
      })
    ).toBe('공개 안 됨 — 예매 전');
  });

  it('(U68) 비노출 배우가 있어도 이유가 없고, 출연 묶음은 출연자가 없을 때만 이유가 있다', () => {
    expect(
      castReason(false, '햄릿', [actor(true), actor(false)], ON)
    ).toBeNull();
    expect(castReason(false, null, [], ON)).toBe('공개 안 됨 — 출연자 없음');
  });
});

describe('creditReason', () => {
  it('참여자 비노출 → 연출진 비노출 순서다(단원 연결은 비노출이어도 공개 — U68)', () => {
    expect(creditReason(credit({ isVisible: false }), ON)).toBe(
      '공개 안 됨 — 참여자 비노출'
    );
    expect(
      creditReason(
        credit({ staff: { id: 's', name: 'x', isVisible: false } }),
        ON
      )
    ).toBe('공개 안 됨 — 연출진 비노출');
    expect(
      creditReason(
        credit({ member: { id: 'm', name: 'x', isVisible: false } }),
        ON
      )
    ).toBeNull();
  });

  it('공개 중이면 이유가 없다', () => {
    expect(creditReason(credit({ publicNow: true }), ON)).toBeNull();
  });
});
