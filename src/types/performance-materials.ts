// ----------------------------------------------------------------------
// 팀 자료실(작품별 드라이브 링크) 관리 계약(team-materials FN-TM1 — project-manager-develop §2).
// 관리 GET 은 sort_order 순이고, 화면(T-9)이 종류 묶음(대본→악보→MR→AR→기타)으로 나눠 보인다.
// ----------------------------------------------------------------------

/** 자료 종류 — 저장 값(db CHECK 5종) */
export type MaterialKind = 'SCRIPT' | 'SCORE' | 'MR' | 'AR' | 'OTHER';

/** 종류 묶음 순서 — 홈페이지 팀 조회(FN-TM2) 정렬과 같다(AC-1·AC-4) */
export const MATERIAL_KINDS: readonly MaterialKind[] = [
  'SCRIPT',
  'SCORE',
  'MR',
  'AR',
  'OTHER',
];

/** 종류 라벨(designer §3 "대본·악보·MR·AR·기타") */
export const MATERIAL_KIND_LABEL: Record<MaterialKind, string> = {
  SCRIPT: '대본',
  SCORE: '악보',
  MR: 'MR',
  AR: 'AR',
  OTHER: '기타',
};

/** 입력 규칙 — 서버 DTO·db CHECK 와 같은 값(J-TM2·J-TM4) */
export const MATERIAL_RULES = {
  titleMaxLength: 100,
  urlMaxLength: 2000,
  maxCountPerPerformance: 100,
} as const;

// ── 응답 ──────────────────────────────────────────────────

/** AdminMaterial = { id, kind, title, url, sortOrder, updatedAt(ISO) } */
export interface AdminMaterialResponse {
  id: string;
  kind: MaterialKind;
  title: string;
  url: string;
  sortOrder: number;
  updatedAt: string;
}

// ── 요청 ──────────────────────────────────────────────────

/** POST /admin/performances/{id}/materials — 맨 뒤에 붙는다 */
export interface MaterialCreateRequest {
  kind: MaterialKind;
  title: string;
  url: string;
}

/** PATCH /admin/materials/{materialId} — 보낸 필드만 바뀐다(null 은 거부) */
export type MaterialPatchRequest = Partial<MaterialCreateRequest>;

/** PUT /admin/performances/{id}/materials/order — 그 작품 자료 전부 */
export interface MaterialReorderRequest {
  materialIds: string[];
}

// ── 화면 모델 ──────────────────────────────────────────────

export type AdminMaterial = AdminMaterialResponse;

/** 추가·수정 다이얼로그 폼 값 — 종류는 고르기 전 null */
export interface MaterialFormInput {
  kind: MaterialKind | null;
  title: string;
  url: string;
}
