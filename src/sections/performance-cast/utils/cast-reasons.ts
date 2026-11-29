// ----------------------------------------------------------------------
// SCR-D14 "공개 안 됨 — 이유" 라벨(design §12) — 서버 publicNow 가 false 일 때만 이유를 고른다.
// (U68 · back-end §31) 공개 게이트 = 작품 노출 ∧ 한 회차라도 예매가 열림. cast_public 스위치·배우 노출 여부는 더 보지 않는다.
// 우선순위: 작품 비노출 → 예매 전 → ("출연" 묶음) 출연자 없음 / (참여자) 참여자·연출진 비노출.
// ----------------------------------------------------------------------
import { MSG_D14 } from '@/src/shared/messages/d14';
import type { AdminCredit, RoleCast } from '@/src/types/cast';

export interface CastPublicContext {
  performanceVisible: boolean;
  /** 한 회차라도 예매가 열림(bookingEnabled ∧ 오픈 시각 ≤ 지금) */
  bookingOpen: boolean;
}

function contextReason(ctx: CastPublicContext): string | null {
  if (!ctx.performanceVisible) return MSG_D14.REASON_PERFORMANCE_HIDDEN;
  if (!ctx.bookingOpen) return MSG_D14.REASON_BOOKING_NOT_OPEN;
  return null;
}

/** 배역(또는 회차 칸) — name null 은 "출연" 묶음 */
export function castReason(
  publicNow: boolean,
  roleName: string | null,
  actors: readonly RoleCast[],
  ctx: CastPublicContext
): string | null {
  if (publicNow) return null;
  return (
    contextReason(ctx) ??
    (roleName === null && actors.length === 0
      ? MSG_D14.REASON_NO_PERFORMER
      : null)
  );
}

export function creditReason(
  credit: AdminCredit,
  ctx: CastPublicContext
): string | null {
  if (credit.publicNow) return null;
  return (
    contextReason(ctx) ??
    (!credit.isVisible
      ? MSG_D14.REASON_CREDIT_HIDDEN
      : credit.staff && !credit.staff.isVisible
        ? MSG_D14.REASON_STAFF_HIDDEN
        : null)
  );
}
