// ----------------------------------------------------------------------
// SCR-TM2 종류 묶음 표 계산(plan §2 "대시보드 묶음 표" · §5-1·3) — 순수 함수.
// - 관리 GET 은 sort_order 순이다. 화면은 종류 순서(대본→악보→MR→AR→기타)로 안정 분할해 묶는다(빈 묶음 숨김).
// - ▲▼ 는 같은 묶음 안 이웃과만 자리를 바꾸고, PUT 에는 "묶음 순서대로 펼친 전체 id"를 보낸다
//   → 서버 sort_order 가 묶음 순서와 같아져 대시보드·홈페이지 순서가 일치한다(AC-2).
// - 수정으로 종류가 바뀐 자료는 새 종류 묶음 끝에 둔 전체 목록을 PUT 한다(지휘자 결정 3).
// ----------------------------------------------------------------------
import {
  MATERIAL_KIND_LABEL,
  MATERIAL_KINDS,
  type AdminMaterial,
  type MaterialKind,
} from '@/src/types/performance-materials';

export type MaterialMoveDirection = -1 | 1;

export interface MaterialRow {
  id: string;
  title: string;
  url: string;
  /** https 로 파싱될 때만 "열기" 링크 주소(방어 — 서버도 https 만 저장) */
  href: string | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export interface MaterialGroup {
  kind: MaterialKind;
  label: string;
  count: number;
  rows: MaterialRow[];
}

/** https: 프로토콜로 파싱되는 주소인가 */
export function isHttpsUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

/** 종류 순서로 안정 분할 — 각 묶음 안은 받은 순서(sort_order) 그대로, 빈 묶음은 뺀다 */
function partitionByKind(
  items: AdminMaterial[]
): { kind: MaterialKind; items: AdminMaterial[] }[] {
  return MATERIAL_KINDS.map((kind) => ({
    kind,
    items: items.filter((item) => item.kind === kind),
  })).filter((group) => group.items.length > 0);
}

function flattenIds(groups: { items: AdminMaterial[] }[]): string[] {
  return groups.flatMap((group) => group.items.map((item) => item.id));
}

/** 표·카드에 그릴 묶음 — 묶음 첫 행 ▲·끝 행 ▼ 는 비활성 */
export function toMaterialGroups(items: AdminMaterial[]): MaterialGroup[] {
  return partitionByKind(items).map((group) => ({
    kind: group.kind,
    label: MATERIAL_KIND_LABEL[group.kind],
    count: group.items.length,
    rows: group.items.map((item, index) => ({
      id: item.id,
      title: item.title,
      url: item.url,
      href: isHttpsUrl(item.url) ? item.url : null,
      canMoveUp: index > 0,
      canMoveDown: index < group.items.length - 1,
    })),
  }));
}

/** 묶음 순서대로 펼친 전체 id(화면에 보이는 순서) */
export function toGroupedIds(items: AdminMaterial[]): string[] {
  return flattenIds(partitionByKind(items));
}

/**
 * 같은 묶음 안에서 한 칸 옮긴 뒤 펼친 전체 id. 묶음 밖으로 나가거나 id 가 없으면 null(요청하지 않음).
 */
export function moveWithinGroup(
  items: AdminMaterial[],
  id: string,
  direction: MaterialMoveDirection
): string[] | null {
  const groups = partitionByKind(items);
  for (const group of groups) {
    const index = group.items.findIndex((item) => item.id === id);
    if (index < 0) continue;
    const target = index + direction;
    if (target < 0 || target >= group.items.length) return null;
    const moved = [...group.items];
    [moved[index], moved[target]] = [moved[target], moved[index]];
    group.items = moved;
    return flattenIds(groups);
  }
  return null;
}

/**
 * 종류가 바뀐 자료를 새 종류 묶음 끝에 둔 전체 id(지휘자 결정 3). id 가 없으면 null.
 */
export function moveToGroupEnd(
  items: AdminMaterial[],
  id: string,
  kind: MaterialKind
): string[] | null {
  const target = items.find((item) => item.id === id);
  if (!target) return null;
  const rest = items.filter((item) => item.id !== id);
  return toGroupedIds([...rest, { ...target, kind }]);
}
