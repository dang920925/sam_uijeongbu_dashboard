// ----------------------------------------------------------------------
// (U66) 회차 일괄 설정 — 폼 값·검증·대상 회차·PATCH 본문. 순수 함수(+ spec).
// - 고른 항목만 보낸다(회차 PATCH 는 부분 수정 — develop §11.4 Partial<ShowUpsert>).
// - 예매 오픈 시각은 KST 벽시계 두 칸 → `YYYY-MM-DDTHH:mm:00+09:00`(서버는 오프셋 없는 값을 COMMON_001 로 거절).
// - 대상: 기본은 전체. 이미 시작했거나(KST 시작 시각 ≤ 지금) 상태가 종료(COMPLETED)인 회차는 기본 제외.
//   회차에는 '취소' 상태가 없다(shows.status = UPCOMING·BOOKING_OPEN·COMPLETED).
// - 좌석 지정 공연은 좌석 수를 좌석 배치가 정하므로 좌석 칸을 막는다(seatsLocked).
// ----------------------------------------------------------------------
import type { Show } from '@/src/api/show-mapper';
import { validateIntRange } from '@/src/sections/performance-shows/utils/form-number';
import { SHOW_SEATS_MAX } from '@/src/sections/performance-shows/utils/show-form';
import { MSG_D11 } from '@/src/shared/messages/d11';
import type { ShowPatchRequest } from '@/src/types/booking';
import {
  fromKstDateTimeInput,
  toKstDateTimeInput,
} from '@/src/utils/kst-date-format';

export type BulkBookingMode = 'keep' | 'on' | 'off';
export type BulkExcludeReason = 'past' | 'completed';

export interface ShowBulkForm {
  applySeats: boolean;
  totalSeats: string;
  applyOpenAt: boolean;
  /** 'YYYY-MM-DD'(KST) */
  openDate: string;
  /** 'HH:mm'(KST) */
  openTime: string;
  booking: BulkBookingMode;
  applyVenue: boolean;
  venue: string;
}

export const EMPTY_SHOW_BULK_FORM: ShowBulkForm = {
  applySeats: false,
  totalSeats: '',
  applyOpenAt: false,
  openDate: '',
  openTime: '',
  booking: 'keep',
  applyVenue: false,
  venue: '',
};

export interface ShowBulkErrors {
  totalSeats: string | null;
  openAt: string | null;
  venue: string | null;
  /** 폼 전체(고른 항목 없음·대상 없음) */
  form: string | null;
}

export const NO_SHOW_BULK_ERRORS: ShowBulkErrors = {
  totalSeats: null,
  openAt: null,
  venue: null,
  form: null,
};

/** 'YYYY-MM-DD' + 'HH:mm'(KST) → epoch ms */
function kstStartMs(showDate: string, startTime: string): number {
  return Date.parse(`${showDate}T${startTime}:00+09:00`);
}

/** 기본 제외 이유 — 없으면 null */
export function bulkExcludeReason(
  show: Pick<Show, 'status' | 'showDate' | 'startTime'>,
  now: Date
): BulkExcludeReason | null {
  if (show.status === 'COMPLETED') return 'completed';
  const start = kstStartMs(show.showDate, show.startTime);
  return !Number.isNaN(start) && start <= now.getTime() ? 'past' : null;
}

/** 다이얼로그를 열 때 기본 선택(제외 이유 없는 회차) */
export function defaultBulkSelection(
  shows: Pick<Show, 'id' | 'status' | 'showDate' | 'startTime'>[],
  now: Date
): string[] {
  return shows
    .filter((show) => bulkExcludeReason(show, now) === null)
    .map((show) => show.id);
}

/** '지금'(KST) → 날짜·시각 두 칸 */
export function nowKstParts(now: Date): { date: string; time: string } {
  const [date = '', time = ''] = toKstDateTimeInput(now.toISOString()).split(
    'T'
  );
  return { date, time };
}

export function hasBulkField(form: ShowBulkForm, seatsLocked: boolean) {
  return (
    (form.applySeats && !seatsLocked) ||
    form.applyOpenAt ||
    form.booking !== 'keep' ||
    form.applyVenue
  );
}

export function validateShowBulkForm(
  form: ShowBulkForm,
  seatsLocked: boolean,
  targetCount: number
): ShowBulkErrors {
  const checkSeats = form.applySeats && !seatsLocked;
  const totalSeats = !checkSeats
    ? null
    : form.totalSeats.trim() === ''
      ? MSG_D11.BULK_SEATS_REQUIRED
      : validateIntRange(form.totalSeats, 0, SHOW_SEATS_MAX);
  const openAt =
    form.applyOpenAt &&
    fromKstDateTimeInput(`${form.openDate}T${form.openTime}`) === null
      ? MSG_D11.BULK_OPEN_REQUIRED
      : null;
  const venue =
    form.applyVenue && form.venue.trim() === ''
      ? MSG_D11.BULK_VENUE_REQUIRED
      : null;
  const formError = !hasBulkField(form, seatsLocked)
    ? MSG_D11.BULK_NO_FIELD
    : targetCount === 0
      ? MSG_D11.BULK_NO_TARGET
      : null;
  return { totalSeats, openAt, venue, form: formError };
}

export function hasShowBulkError(errors: ShowBulkErrors): boolean {
  return Object.values(errors).some((message) => message !== null);
}

/** 고른 항목만 담은 PATCH 본문(검증을 통과한 폼) */
export function toShowBulkPatch(
  form: ShowBulkForm,
  seatsLocked: boolean
): ShowPatchRequest {
  const patch: ShowPatchRequest = {};
  if (form.applySeats && !seatsLocked)
    patch.totalSeats = Number(form.totalSeats.trim());
  if (form.applyOpenAt) {
    const openAt = fromKstDateTimeInput(`${form.openDate}T${form.openTime}`);
    if (openAt) patch.bookingOpenAt = openAt;
  }
  if (form.booking !== 'keep') patch.bookingEnabled = form.booking === 'on';
  if (form.applyVenue) patch.venue = form.venue.trim();
  return patch;
}
