// ----------------------------------------------------------------------
// 팀 자료실 요청 함수(team-materials FN-TM1 — develop §2). 관리 API 5개:
// 목록(sort_order 순) · 추가(맨 뒤) · 수정(보낸 필드만) · 삭제(소프트 삭제, 204) · 순서 변경(전체 id 목록).
// ----------------------------------------------------------------------
import { endpoints } from '@/src/api/endpoints';
import { fromAdminMaterialResponse } from '@/src/api/performance-materials-mapper';
import {
  apiDelete,
  apiFetch,
  apiPatch,
  apiPost,
  apiPut,
} from '@/src/lib/api-client';
import type { ItemsResponse } from '@/src/types/common';
import type {
  AdminMaterial,
  AdminMaterialResponse,
  MaterialCreateRequest,
  MaterialPatchRequest,
  MaterialReorderRequest,
} from '@/src/types/performance-materials';

export async function fetchMaterials(
  performanceId: string
): Promise<AdminMaterial[]> {
  const res = await apiFetch<ItemsResponse<AdminMaterialResponse>>(
    endpoints.performances.materials(performanceId)
  );
  return res.items.map(fromAdminMaterialResponse);
}

export async function createMaterial(
  performanceId: string,
  body: MaterialCreateRequest
): Promise<AdminMaterial> {
  return fromAdminMaterialResponse(
    await apiPost<AdminMaterialResponse>(
      endpoints.performances.materials(performanceId),
      body
    )
  );
}

export async function patchMaterial(
  id: string,
  body: MaterialPatchRequest
): Promise<AdminMaterial> {
  return fromAdminMaterialResponse(
    await apiPatch<AdminMaterialResponse>(endpoints.materials.detail(id), body)
  );
}

export async function deleteMaterial(id: string): Promise<void> {
  await apiDelete(endpoints.materials.detail(id));
}

/** 400 MAT_002 = 목록이 지금과 다름(다른 탭에서 추가·삭제) */
export async function reorderMaterials(
  performanceId: string,
  materialIds: string[]
): Promise<AdminMaterial[]> {
  const body: MaterialReorderRequest = { materialIds };
  const res = await apiPut<ItemsResponse<AdminMaterialResponse>>(
    endpoints.performances.materialsOrder(performanceId),
    body
  );
  return res.items.map(fromAdminMaterialResponse);
}
