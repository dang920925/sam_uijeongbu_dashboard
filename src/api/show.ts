// ----------------------------------------------------------------------
// 회차 요청 함수(FN-28) — develop §11.4 `/admin/performances/{id}/shows`(목록 `{ items }`, 날짜·시각 asc)·`/admin/shows/{id}`.
// ----------------------------------------------------------------------
import { endpoints } from '@/src/api/endpoints';
import {
  fromAdminShowItemResponse,
  toShowPatchRequest,
  toShowUpsertRequest,
  type Show,
  type ShowFormInput,
} from '@/src/api/show-mapper';
import { apiDelete, apiFetch, apiPatch, apiPost } from '@/src/lib/api-client';
import type {
  AdminShowItemResponse,
  ShowPatchRequest,
} from '@/src/types/booking';
import type { ItemsResponse } from '@/src/types/common';

export async function fetchPerformanceShows(
  performanceId: string
): Promise<Show[]> {
  const res = await apiFetch<ItemsResponse<AdminShowItemResponse>>(
    endpoints.performances.shows(performanceId)
  );
  return res.items.map(fromAdminShowItemResponse);
}

export async function createShow(
  performanceId: string,
  input: ShowFormInput
): Promise<Show> {
  return fromAdminShowItemResponse(
    await apiPost<AdminShowItemResponse>(
      endpoints.performances.shows(performanceId),
      toShowUpsertRequest(input)
    )
  );
}

export async function saveShow(
  id: string,
  input: ShowFormInput
): Promise<Show> {
  return fromAdminShowItemResponse(
    await apiPatch<AdminShowItemResponse>(
      endpoints.shows.detail(id),
      toShowPatchRequest(input)
    )
  );
}

/** 예매 중지 스위치 — bookingEnabled 한 칸만 PATCH(develop §11.4 Partial<ShowUpsert>) */
export async function saveShowBookingEnabled(
  id: string,
  bookingEnabled: boolean
): Promise<Show> {
  return fromAdminShowItemResponse(
    await apiPatch<AdminShowItemResponse>(endpoints.shows.detail(id), {
      bookingEnabled,
    })
  );
}

/** (U48) 회차 출연 팀만 PATCH — null = 팀 미정(같은 공연의 사용 중인 팀만, 아니면 400 SHW_005) */
export async function saveShowTeam(
  id: string,
  teamAccountId: string | null
): Promise<Show> {
  return fromAdminShowItemResponse(
    await apiPatch<AdminShowItemResponse>(endpoints.shows.detail(id), {
      teamAccountId,
    } satisfies ShowPatchRequest)
  );
}

/** (U66) 고른 칸만 PATCH(일괄 설정 — 본문은 utils/show-bulk 가 만든다) */
export async function saveShowFields(
  id: string,
  patch: ShowPatchRequest
): Promise<Show> {
  return fromAdminShowItemResponse(
    await apiPatch<AdminShowItemResponse>(endpoints.shows.detail(id), patch)
  );
}

export interface ShowBulkResult {
  id: string;
  /** null = 성공 */
  error: unknown;
}

/**
 * (U66) 여러 회차에 같은 PATCH 를 차례로(동시 1개) — 하나가 실패해도 나머지는 계속, 되돌리지 않는다.
 * 서버에 일괄 API 가 없어 회차 PATCH 를 그대로 쓴다(서버 변경 없음).
 */
export async function saveShowsInOrder(
  ids: string[],
  patch: ShowPatchRequest,
  onProgress?: (done: number) => void
): Promise<ShowBulkResult[]> {
  const results: ShowBulkResult[] = [];
  for (const id of ids) {
    try {
      await saveShowFields(id, patch);
      results.push({ id, error: null });
    } catch (error) {
      results.push({ id, error });
    }
    onProgress?.(results.length);
  }
  return results;
}

export async function deleteShow(id: string): Promise<void> {
  await apiDelete(endpoints.shows.detail(id));
}
