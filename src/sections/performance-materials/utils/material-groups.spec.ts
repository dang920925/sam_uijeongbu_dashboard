import { describe, expect, it } from 'vitest';

import {
  isHttpsUrl,
  moveToGroupEnd,
  moveWithinGroup,
  toGroupedIds,
  toMaterialGroups,
} from '@/src/sections/performance-materials/utils/material-groups';
import type {
  AdminMaterial,
  MaterialKind,
} from '@/src/types/performance-materials';

function material(
  id: string,
  kind: MaterialKind,
  sortOrder: number,
  url = `https://drive.google.com/file/d/${id}/view`
): AdminMaterial {
  return {
    id,
    kind,
    title: `자료 ${id}`,
    url,
    sortOrder,
    updatedAt: '2026-12-03T00:00:00.000Z',
  };
}

// sort_order 순(관리 GET) — 종류가 섞여 있다
const ITEMS: AdminMaterial[] = [
  material('mr-1', 'MR', 0),
  material('script-1', 'SCRIPT', 1),
  material('other-1', 'OTHER', 2),
  material('mr-2', 'MR', 3),
  material('score-1', 'SCORE', 4),
  material('mr-3', 'MR', 5),
];

describe('toMaterialGroups', () => {
  it('대본→악보→MR→AR→기타 순으로 묶고 묶음 안은 받은 순서를 지킨다', () => {
    // Act
    const groups = toMaterialGroups(ITEMS);
    // Assert
    expect(groups.map((g) => g.kind)).toEqual([
      'SCRIPT',
      'SCORE',
      'MR',
      'OTHER',
    ]);
    expect(groups.map((g) => g.label)).toEqual(['대본', '악보', 'MR', '기타']);
    expect(groups[2].rows.map((r) => r.id)).toEqual(['mr-1', 'mr-2', 'mr-3']);
    expect(groups[2].count).toBe(3);
  });

  it('자료가 없는 종류(AR) 묶음은 만들지 않는다', () => {
    // Act
    const groups = toMaterialGroups(ITEMS);
    // Assert
    expect(groups.some((g) => g.kind === 'AR')).toBe(false);
  });

  it('묶음 첫 행은 위로, 끝 행은 아래로 옮길 수 없다', () => {
    // Act
    const mr = toMaterialGroups(ITEMS)[2].rows;
    const script = toMaterialGroups(ITEMS)[0].rows;
    // Assert
    expect(mr.map((r) => [r.canMoveUp, r.canMoveDown])).toEqual([
      [false, true],
      [true, true],
      [true, false],
    ]);
    expect(script[0]).toMatchObject({ canMoveUp: false, canMoveDown: false });
  });

  it('https 가 아닌 주소는 열기 링크를 만들지 않는다', () => {
    // Arrange
    const items = [
      material('a', 'SCRIPT', 0, 'http://example.com/a'),
      material('b', 'SCRIPT', 1, 'javascript:alert(1)'),
      material('c', 'SCRIPT', 2, 'https://forms.gle/abc'),
    ];
    // Act
    const rows = toMaterialGroups(items)[0].rows;
    // Assert
    expect(rows.map((r) => r.href)).toEqual([
      null,
      null,
      'https://forms.gle/abc',
    ]);
  });

  it('빈 목록이면 묶음이 없다', () => {
    // Act & Assert
    expect(toMaterialGroups([])).toEqual([]);
  });
});

describe('toGroupedIds', () => {
  it('화면에 보이는 묶음 순서대로 펼친 전체 id 를 만든다', () => {
    // Act & Assert
    expect(toGroupedIds(ITEMS)).toEqual([
      'script-1',
      'score-1',
      'mr-1',
      'mr-2',
      'mr-3',
      'other-1',
    ]);
  });
});

describe('moveWithinGroup', () => {
  it('같은 묶음 안 이웃과 자리를 바꾼 전체 id 를 묶음 순서로 돌려준다', () => {
    // Act
    const down = moveWithinGroup(ITEMS, 'mr-1', 1);
    const up = moveWithinGroup(ITEMS, 'mr-3', -1);
    // Assert
    expect(down).toEqual([
      'script-1',
      'score-1',
      'mr-2',
      'mr-1',
      'mr-3',
      'other-1',
    ]);
    expect(up).toEqual([
      'script-1',
      'score-1',
      'mr-1',
      'mr-3',
      'mr-2',
      'other-1',
    ]);
  });

  it('묶음 첫 행 위로·끝 행 아래로·없는 id 는 null 이다(다른 묶음으로 넘어가지 않는다)', () => {
    // Act & Assert
    expect(moveWithinGroup(ITEMS, 'mr-1', -1)).toBeNull();
    expect(moveWithinGroup(ITEMS, 'mr-3', 1)).toBeNull();
    expect(moveWithinGroup(ITEMS, 'script-1', 1)).toBeNull();
    expect(moveWithinGroup(ITEMS, 'nope', 1)).toBeNull();
  });

  it('입력 목록을 바꾸지 않는다', () => {
    // Arrange
    const before = ITEMS.map((item) => item.id);
    // Act
    moveWithinGroup(ITEMS, 'mr-1', 1);
    // Assert
    expect(ITEMS.map((item) => item.id)).toEqual(before);
  });
});

describe('moveToGroupEnd', () => {
  it('종류가 바뀐 자료를 새 종류 묶음 끝에 둔 전체 id 를 만든다(지휘자 결정 3)', () => {
    // Act — MR 의 첫 자료를 대본으로 바꿨다
    const ids = moveToGroupEnd(ITEMS, 'mr-1', 'SCRIPT');
    // Assert
    expect(ids).toEqual([
      'script-1',
      'mr-1',
      'score-1',
      'mr-2',
      'mr-3',
      'other-1',
    ]);
  });

  it('새 종류 묶음이 없던 종류(AR)면 MR 과 기타 사이에 새 묶음이 생긴다', () => {
    // Act
    const ids = moveToGroupEnd(ITEMS, 'script-1', 'AR');
    // Assert
    expect(ids).toEqual([
      'score-1',
      'mr-1',
      'mr-2',
      'mr-3',
      'script-1',
      'other-1',
    ]);
  });

  it('없는 id 면 null 이다', () => {
    // Act & Assert
    expect(moveToGroupEnd(ITEMS, 'nope', 'MR')).toBeNull();
  });
});

describe('isHttpsUrl', () => {
  it('https: 로 파싱되는 주소만 참이다', () => {
    // Act & Assert
    expect(isHttpsUrl('https://drive.google.com/x')).toBe(true);
    expect(isHttpsUrl('http://drive.google.com/x')).toBe(false);
    expect(isHttpsUrl('data:text/html,hi')).toBe(false);
    expect(isHttpsUrl('not a url')).toBe(false);
  });
});
