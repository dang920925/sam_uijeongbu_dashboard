// ----------------------------------------------------------------------
// 목 팀 자료실(team-materials FN-TM1 — develop §2). 서버(admin/materials)와 같은 규칙만 흉내 낸다:
// - 목록은 sort_order 순, 추가는 max(sort_order)+1 로 맨 뒤, 살아 있는 자료가 100개면 409 MAT_003.
// - 검증 실패는 400 COMMON_001 + 서버 DTO 의 첫 문구(종류 → 이름 → 주소 순). 이름·주소는 trim 뒤 검사,
//   주소는 소문자 `https://` + 호스트에 점이 있는 https URL + 2000자 이하. 허용 목록 밖 필드도 400.
// - 수정은 보낸 필드만(null 거부, 빈 본문은 그대로 돌려줌). 종류를 바꿔도 sort_order 는 그대로.
// - 삭제는 소프트 삭제(204). 없거나 이미 지운 자료·삭제된 공연의 자료는 404 MAT_001.
// - 순서 변경은 지금 목록과 id 집합이 같아야 하고(빠짐·중복·남의 id 면 400 MAT_002) 배열 순서대로 0..n-1.
// ----------------------------------------------------------------------
import {
  apiError,
  json,
  newId,
  noContent,
  nowIso,
  validationError,
  type MockContext,
  type MockRoute,
} from '@/src/_mock/backend/mock-http';
import { getStore, type MockMaterial } from '@/src/_mock/backend/mock-store';
import {
  MATERIAL_KINDS,
  MATERIAL_RULES,
  type AdminMaterialResponse,
  type MaterialKind,
} from '@/src/types/performance-materials';

const FIELDS = ['kind', 'title', 'url'] as const;
type MaterialField = (typeof FIELDS)[number];

const MESSAGE = {
  kind: '자료 종류를 선택해주세요.',
  titleType: '자료 이름은 문자열이어야 합니다.',
  titleLength: `자료 이름은 1~${MATERIAL_RULES.titleMaxLength}자로 입력해주세요.`,
  url: 'https:// 로 시작하는 주소를 입력해주세요.',
  urlLength: `주소는 ${MATERIAL_RULES.urlMaxLength}자 이하로 입력해주세요.`,
  idsType: '자료 id 목록은 배열이어야 합니다.',
  idsLength: '자료 순서 목록이 너무 깁니다.',
  idFormat: '자료 id 형식이 올바르지 않습니다.',
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function findPerformance(id: string) {
  return getStore().performances.find(
    (p) => p.id === id && p.deletedAt === null
  );
}

/** 살아 있는 자료(공연도 살아 있어야 한다) */
function findMaterial(id: string): MockMaterial | undefined {
  const material = getStore().materials.find(
    (m) => m.id === id && m.deletedAt === null
  );
  return material && findPerformance(material.performanceId)
    ? material
    : undefined;
}

function materialsOf(performanceId: string): MockMaterial[] {
  return getStore()
    .materials.filter(
      (m) => m.performanceId === performanceId && m.deletedAt === null
    )
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt)
    );
}

function toMaterial(m: MockMaterial): AdminMaterialResponse {
  return {
    id: m.id,
    kind: m.kind,
    title: m.title,
    url: m.url,
    sortOrder: m.sortOrder,
    updatedAt: m.updatedAt,
  };
}

const notFound = {
  perf: (ctx: MockContext) =>
    apiError(ctx, 404, 'PERF_001', '작품 정보를 찾을 수 없습니다.'),
  material: (ctx: MockContext) =>
    apiError(ctx, 404, 'MAT_001', '자료를 찾을 수 없습니다.'),
};

/** @IsUrl({ protocols: ['https'], require_protocol: true }) 흉내 — 점 있는 호스트, 공백 없음 */
function isHttpsMaterialUrl(value: string): boolean {
  if (!/^https:\/\//.test(value) || /\s/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' && /\.[a-z]{2,}$/i.test(parsed.hostname)
    );
  } catch {
    return false;
  }
}

/** 필드 하나 검사 — 통과하면 정리한 값, 아니면 서버 첫 문구 */
function readField(
  field: MaterialField,
  value: unknown
): { value: string } | { message: string } {
  if (field === 'kind')
    return typeof value === 'string' &&
      (MATERIAL_KINDS as readonly string[]).includes(value)
      ? { value }
      : { message: MESSAGE.kind };
  if (typeof value !== 'string')
    return { message: field === 'title' ? MESSAGE.titleType : MESSAGE.url };
  const trimmed = value.trim();
  if (field === 'title')
    return trimmed.length >= 1 &&
      trimmed.length <= MATERIAL_RULES.titleMaxLength
      ? { value: trimmed }
      : { message: MESSAGE.titleLength };
  if (!isHttpsMaterialUrl(trimmed)) return { message: MESSAGE.url };
  return trimmed.length <= MATERIAL_RULES.urlMaxLength
    ? { value: trimmed }
    : { message: MESSAGE.urlLength };
}

/**
 * 본문 검사. required 면 세 필드 모두 필요(POST), 아니면 보낸 필드만(PATCH — null 은 검사를 타서 거부).
 * 통과하면 정리한 값, 아니면 400 COMMON_001 응답.
 */
function readMaterialBody(
  ctx: MockContext,
  required: boolean
): Partial<Record<MaterialField, string>> | Response {
  const unknownKey = Object.keys(ctx.body).find(
    (key) => !(FIELDS as readonly string[]).includes(key)
  );
  const result: Partial<Record<MaterialField, string>> = {};
  for (const field of FIELDS) {
    if (!required && ctx.body[field] === undefined) continue;
    const read = readField(field, ctx.body[field]);
    if ('message' in read) return validationError(ctx, read.message);
    result[field] = read.value;
  }
  if (unknownKey)
    return validationError(ctx, `${unknownKey} 는 허용되지 않은 항목입니다.`);
  return result;
}

/** 순서 id 목록 형식 검사(DTO — 공연 확인보다 먼저) — 실패는 COMMON_001 */
function readOrderIds(ctx: MockContext): string[] | Response {
  const ids: unknown = ctx.body.materialIds;
  if (!Array.isArray(ids)) return validationError(ctx, MESSAGE.idsType);
  if (ids.length > MATERIAL_RULES.maxCountPerPerformance)
    return validationError(ctx, MESSAGE.idsLength);
  if (!ids.every((id) => typeof id === 'string' && UUID.test(id)))
    return validationError(ctx, MESSAGE.idFormat);
  return ids as string[];
}

/** 지금 목록과 빠짐·중복 없이 같은 id 집합인지(아니면 MAT_002) */
function isSameIdSet(ids: string[], current: MockMaterial[]): boolean {
  const set = new Set(ids);
  return (
    set.size === ids.length &&
    ids.length === current.length &&
    current.every((m) => set.has(m.id))
  );
}

export const materialRoutes: MockRoute[] = [
  {
    method: 'GET',
    pattern: /^\/v1\/admin\/performances\/(?<id>[^/]+)\/materials$/,
    auth: true,
    handle: (ctx) =>
      findPerformance(ctx.params.id)
        ? json({ items: materialsOf(ctx.params.id).map(toMaterial) })
        : notFound.perf(ctx),
  },
  {
    method: 'POST',
    pattern: /^\/v1\/admin\/performances\/(?<id>[^/]+)\/materials$/,
    auth: true,
    handle: (ctx) => {
      const performanceId = ctx.params.id;
      const body = readMaterialBody(ctx, true);
      if (body instanceof Response) return body;
      if (!findPerformance(performanceId)) return notFound.perf(ctx);
      const current = materialsOf(performanceId);
      if (current.length >= MATERIAL_RULES.maxCountPerPerformance)
        return apiError(
          ctx,
          409,
          'MAT_003',
          '자료는 작품당 100개까지 등록할 수 있습니다.'
        );
      const now = nowIso();
      const created: MockMaterial = {
        id: newId(),
        performanceId,
        kind: body.kind as MaterialKind,
        title: body.title as string,
        url: body.url as string,
        sortOrder: current.length
          ? Math.max(...current.map((m) => m.sortOrder)) + 1
          : 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      getStore().materials.push(created);
      return json(toMaterial(created), 201);
    },
  },
  {
    method: 'PUT',
    pattern: /^\/v1\/admin\/performances\/(?<id>[^/]+)\/materials\/order$/,
    auth: true,
    handle: (ctx) => {
      const ids = readOrderIds(ctx);
      if (ids instanceof Response) return ids;
      if (!findPerformance(ctx.params.id)) return notFound.perf(ctx);
      const current = materialsOf(ctx.params.id);
      if (!isSameIdSet(ids, current))
        return apiError(
          ctx,
          400,
          'MAT_002',
          '자료 순서 목록이 현재 목록과 다릅니다.'
        );
      const now = nowIso();
      ids.forEach((id, index) => {
        const target = current.find((m) => m.id === id);
        if (target && target.sortOrder !== index) {
          target.sortOrder = index;
          target.updatedAt = now;
        }
      });
      return json({ items: materialsOf(ctx.params.id).map(toMaterial) });
    },
  },
  {
    method: 'PATCH',
    pattern: /^\/v1\/admin\/materials\/(?<id>[^/]+)$/,
    auth: true,
    handle: (ctx) => {
      const patch = readMaterialBody(ctx, false);
      if (patch instanceof Response) return patch;
      const material = findMaterial(ctx.params.id);
      if (!material) return notFound.material(ctx);
      if (Object.keys(patch).length === 0) return json(toMaterial(material));
      if (patch.kind) material.kind = patch.kind as MaterialKind;
      if (patch.title !== undefined) material.title = patch.title;
      if (patch.url !== undefined) material.url = patch.url;
      material.updatedAt = nowIso();
      return json(toMaterial(material));
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/v1\/admin\/materials\/(?<id>[^/]+)$/,
    auth: true,
    handle: (ctx) => {
      const material = findMaterial(ctx.params.id);
      if (!material) return notFound.material(ctx);
      material.deletedAt = nowIso();
      return noContent();
    },
  },
];
