// ----------------------------------------------------------------------
// D12 공연 선택.
// - (지휘자 결정 2026-11-20) 사용자가 고른 공연 > URL ?performanceId > 오늘 이후 첫 회차의 공연 > 첫 공연.
// - (U69 · 사용자 결정 2026-11-30 "예매 시작한 거 아니면 예매관리 드롭다운에 안 뜨게") 기본 목록은 예매가 시작된 작품만.
//   예매 시작 = 오늘(KST) 이후 회차 중 예매 받기(bookingEnabled)가 켜져 있고 오픈 시각이 지난 회차가 하나라도 있음.
//   고른 공연(URL 포함)은 목록에 없어도 그대로 보이고, '예매가 닫힌 작품도 보기'면 전체.
// 목록에 없는 id(삭제 등)는 건너뛴다. 순수 함수(+ spec).
// ----------------------------------------------------------------------

import type { UpcomingShowBrief } from '@/src/types/booking';

/** 예매가 시작된 공연 id(처음 나온 순서, 중복 없음) */
export function bookingStartedPerformanceIds(
  shows: UpcomingShowBrief[],
  now: number
): string[] {
  const ids: string[] = [];
  for (const show of shows) {
    const openAt = show.bookingOpenAt ? Date.parse(show.bookingOpenAt) : NaN;
    if (
      show.bookingEnabled &&
      !Number.isNaN(openAt) &&
      openAt <= now &&
      !ids.includes(show.performanceId)
    )
      ids.push(show.performanceId);
  }
  return ids;
}

interface PickInput {
  /** 사용자가 고른 공연 또는 URL ?performanceId — 목록 밖(닫힌 작품)이어도 공연이 있으면 고른다 */
  chosenId: string | null | undefined;
  /** 오늘 이후 첫 회차의 공연 — 보이는 목록 안일 때만 */
  nearestId: string | null | undefined;
  allIds: string[];
  /** 드롭다운 기본 목록(예매 시작된 작품 또는 전체) */
  visibleIds: string[];
}

export function pickPerformanceId({
  chosenId,
  nearestId,
  allIds,
  visibleIds,
}: PickInput): string | null {
  if (chosenId && allIds.includes(chosenId)) return chosenId;
  if (nearestId && visibleIds.includes(nearestId)) return nearestId;
  return visibleIds[0] ?? null;
}
