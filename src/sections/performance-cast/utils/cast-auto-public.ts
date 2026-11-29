// ----------------------------------------------------------------------
// (U68 · back-end §31.1) 출연진 공개 게이트 — 작품 노출 ∧ 한 회차라도 예매가 열림(bookingEnabled ∧ 오픈 시각 ≤ 지금).
// cast_public 스위치는 더 이상 공개에 영향이 없다. 순수 함수(+ spec).
// ----------------------------------------------------------------------
interface ShowBookingFields {
  bookingEnabled: boolean;
  bookingOpenAt: string | null;
}

export function isAnyShowBookingOpen(
  shows: readonly ShowBookingFields[],
  now: number
): boolean {
  return shows.some((show) => {
    if (!show.bookingEnabled || !show.bookingOpenAt) return false;
    const openAt = Date.parse(show.bookingOpenAt);
    return !Number.isNaN(openAt) && openAt <= now;
  });
}
