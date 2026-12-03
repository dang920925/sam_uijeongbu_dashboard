// ----------------------------------------------------------------------
// SCR-TM2 추가·수정 폼 검증(AC-3)과 저장 실패 분류(designer §4.2) — 순수 함수.
// - 규칙은 서버 DTO 와 같다: 종류 5개 중 하나 · 이름 trim 뒤 1~100자 · 주소 trim 뒤 https:// 주소 + 2000자 이하.
//   서버 @IsUrl({ protocols:['https'], require_protocol:true }) 처럼 호스트에 점(TLD)이 있어야 하고 공백이 없어야 한다.
// - 오류는 제출했거나(submitted) 그 필드를 떠났을 때(touched) 보인다.
// ----------------------------------------------------------------------
import { ApiError } from '@/src/lib/api-client';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import {
  MATERIAL_KINDS,
  MATERIAL_RULES,
  type MaterialFormInput,
} from '@/src/types/performance-materials';

export type MaterialFormField = 'kind' | 'title' | 'url';

/** 화면 순서 — 제출 실패 때 첫 오류 필드로 포커스(designer §4.2) */
export const MATERIAL_FORM_FIELDS: readonly MaterialFormField[] = [
  'kind',
  'title',
  'url',
];

export type MaterialFormErrors = Record<MaterialFormField, string | null>;
export type MaterialFormTouched = Record<MaterialFormField, boolean>;

export const EMPTY_MATERIAL_FORM: MaterialFormInput = {
  kind: null,
  title: '',
  url: '',
};

export const UNTOUCHED_MATERIAL_FORM: MaterialFormTouched = {
  kind: false,
  title: false,
  url: false,
};

// 서버(admin-materials.constant)·DB CHECK 와 같게 소문자 https:// 만(대문자는 제출 전에 막는다)
const HTTPS_PREFIX = /^https:\/\//;
const WHITESPACE = /\s/;

/** 서버가 받아 줄 https 주소인가(trim 뒤 값) */
export function isAcceptableHttpsUrl(value: string): boolean {
  if (!HTTPS_PREFIX.test(value) || WHITESPACE.test(value)) return false;
  try {
    const { protocol, hostname } = new URL(value);
    return (
      protocol === 'https:' &&
      hostname.includes('.') &&
      !hostname.startsWith('.') &&
      !hostname.endsWith('.')
    );
  } catch {
    return false;
  }
}

export function validateMaterialForm(
  input: MaterialFormInput
): MaterialFormErrors {
  const title = input.title.trim();
  const url = input.url.trim();
  return {
    kind:
      input.kind !== null && MATERIAL_KINDS.includes(input.kind)
        ? null
        : MSG_TM2.KIND_REQUIRED,
    title:
      title.length === 0
        ? MSG_TM2.TITLE_REQUIRED
        : title.length > MATERIAL_RULES.titleMaxLength
          ? MSG_TM2.TITLE_TOO_LONG
          : null,
    url:
      url.length > MATERIAL_RULES.urlMaxLength
        ? MSG_TM2.URL_TOO_LONG
        : isAcceptableHttpsUrl(url)
          ? null
          : MSG_TM2.URL_HTTPS,
  };
}

export function hasMaterialFormErrors(errors: MaterialFormErrors): boolean {
  return MATERIAL_FORM_FIELDS.some((field) => errors[field] !== null);
}

/** 화면에 보일 오류 — 제출했거나 떠난 필드만 */
export function toVisibleMaterialErrors(
  errors: MaterialFormErrors,
  touched: MaterialFormTouched,
  submitted: boolean
): MaterialFormErrors {
  return {
    kind: submitted || touched.kind ? errors.kind : null,
    title: submitted || touched.title ? errors.title : null,
    url: submitted || touched.url ? errors.url : null,
  };
}

/** 첫 오류 필드(화면 순서) — 없으면 null */
export function firstMaterialErrorField(
  errors: MaterialFormErrors
): MaterialFormField | null {
  return MATERIAL_FORM_FIELDS.find((field) => errors[field] !== null) ?? null;
}

export type MaterialSaveFailure =
  /** 수정 대상이 사라짐(404 MAT_001) — 폼 닫고 목록 다시 조회 + 스낵바 */
  | { type: 'gone'; message: string }
  /** 폼 안 error Alert — 입력값 유지 */
  | { type: 'dialog'; message: string }
  /** 401 — 전역 관리자 세션 만료 흐름에 맡긴다 */
  | { type: 'unauthorized' };

/** 저장 실패 → 화면 처리(designer §4.2 저장 중 전이표) */
export function toMaterialSaveFailure(error: unknown): MaterialSaveFailure {
  if (!(error instanceof ApiError)) {
    return { type: 'dialog', message: MSG_TM2.SAVE_FAILED };
  }
  if (error.status === 401) return { type: 'unauthorized' };
  if (error.status === 404 && error.code === 'MAT_001') {
    return { type: 'gone', message: error.message };
  }
  // 400 COMMON_001·409 MAT_003·404 PERF_001 등 서버 문구가 있는 4xx 는 그대로, 네트워크·5xx 는 다시 시도 안내
  return error.payload && error.status < 500
    ? { type: 'dialog', message: error.message }
    : { type: 'dialog', message: MSG_TM2.SAVE_FAILED };
}
