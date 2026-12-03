// ----------------------------------------------------------------------
// 팀 자료실 매퍼(team-materials FN-TM1). 응답은 계약 모양 그대로 옮기고,
// 요청은 폼 값의 앞뒤 공백을 지운다(서버도 trim 뒤 검사 — AC-3).
// 순서 변경의 낙관 표시(applyMaterialOrder)도 여기 둔다 — 부작용 없는 순수 함수.
// ----------------------------------------------------------------------
import type {
  AdminMaterial,
  AdminMaterialResponse,
  MaterialCreateRequest,
  MaterialFormInput,
  MaterialKind,
  MaterialPatchRequest,
} from '@/src/types/performance-materials';

export function fromAdminMaterialResponse(
  res: AdminMaterialResponse
): AdminMaterial {
  return {
    id: res.id,
    kind: res.kind,
    title: res.title,
    url: res.url,
    sortOrder: res.sortOrder,
    updatedAt: res.updatedAt,
  };
}

/** 추가 폼 → 요청. 종류는 화면 검증(T-9)이 고른 뒤에만 부른다 */
export function toMaterialCreateRequest(
  input: MaterialFormInput & { kind: MaterialKind }
): MaterialCreateRequest {
  return {
    kind: input.kind,
    title: input.title.trim(),
    url: input.url.trim(),
  };
}

/** 수정 폼 → 요청. 바뀐 필드만 보낸다(바뀐 게 없으면 빈 객체) */
export function toMaterialPatchRequest(
  before: AdminMaterial,
  input: MaterialFormInput & { kind: MaterialKind }
): MaterialPatchRequest {
  const next = toMaterialCreateRequest(input);
  return {
    ...(next.kind !== before.kind ? { kind: next.kind } : {}),
    ...(next.title !== before.title ? { title: next.title } : {}),
    ...(next.url !== before.url ? { url: next.url } : {}),
  };
}

/** 수정 다이얼로그 초기값 */
export function toMaterialFormInput(
  material: AdminMaterial
): MaterialFormInput {
  return { kind: material.kind, title: material.title, url: material.url };
}

/**
 * 순서 변경 낙관 표시 — ids 순서대로 다시 놓고 sortOrder 를 0..n-1 로 매긴다.
 * ids 가 지금 목록과 다르면(다른 탭에서 추가·삭제) 그대로 둔다 — 서버가 MAT_002 로 거절하고 다시 조회한다.
 */
export function applyMaterialOrder(
  items: AdminMaterial[],
  ids: string[]
): AdminMaterial[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  if (ids.length !== items.length || new Set(ids).size !== ids.length)
    return items;
  const ordered: AdminMaterial[] = [];
  for (const [index, id] of ids.entries()) {
    const item = byId.get(id);
    if (!item) return items;
    ordered.push({ ...item, sortOrder: index });
  }
  return ordered;
}
