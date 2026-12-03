import {
  applyMaterialOrder,
  fromAdminMaterialResponse,
  toMaterialCreateRequest,
  toMaterialFormInput,
  toMaterialPatchRequest,
} from '@/src/api/performance-materials-mapper';
import type { AdminMaterial } from '@/src/types/performance-materials';

function material(id: string, overrides: Partial<AdminMaterial> = {}) {
  return {
    id,
    kind: 'SCRIPT' as const,
    title: `fixture-${id}`,
    url: `https://drive.google.com/${id}`,
    sortOrder: 0,
    updatedAt: '2026-12-03T00:00:00.000Z',
    ...overrides,
  };
}

describe('performance-materials-mapper', () => {
  it('관리 응답을 계약 필드 그대로 화면 모델로 옮긴다', () => {
    // Arrange
    const res = { ...material('a'), extra: 'x' };
    // Act
    const mapped = fromAdminMaterialResponse(res);
    // Assert
    expect(mapped).toEqual(material('a'));
  });

  it('추가 폼 — 이름·주소의 앞뒤 공백을 지워 보낸다', () => {
    // Act
    const body = toMaterialCreateRequest({
      kind: 'MR',
      title: '  fixture-MR  ',
      url: ' https://drive.google.com/x ',
    });
    // Assert
    expect(body).toEqual({
      kind: 'MR',
      title: 'fixture-MR',
      url: 'https://drive.google.com/x',
    });
  });

  it('수정 폼 — 바뀐 필드만 보내고 그대로면 빈 객체다', () => {
    // Arrange
    const before = material('a');
    // Act
    const same = toMaterialPatchRequest(before, {
      ...toMaterialFormInput(before),
      kind: 'SCRIPT',
      title: ` ${before.title} `,
    });
    const changed = toMaterialPatchRequest(before, {
      kind: 'SCORE',
      title: before.title,
      url: 'https://forms.gle/x',
    });
    // Assert
    expect(same).toEqual({});
    expect(changed).toEqual({ kind: 'SCORE', url: 'https://forms.gle/x' });
  });

  it('순서 낙관 표시 — id 순서대로 놓고 sortOrder 를 0부터 다시 매긴다', () => {
    // Arrange
    const items = [
      material('a', { sortOrder: 0 }),
      material('b', { sortOrder: 1 }),
      material('c', { sortOrder: 2 }),
    ];
    // Act
    const ordered = applyMaterialOrder(items, ['c', 'a', 'b']);
    // Assert
    expect(ordered.map((m) => [m.id, m.sortOrder])).toEqual([
      ['c', 0],
      ['a', 1],
      ['b', 2],
    ]);
  });

  it('순서 낙관 표시 — 목록과 다른 id 목록이면 원래 목록을 그대로 돌려준다', () => {
    // Arrange
    const items = [material('a'), material('b')];
    // Act · Assert
    expect(applyMaterialOrder(items, ['a'])).toBe(items);
    expect(applyMaterialOrder(items, ['a', 'a'])).toBe(items);
    expect(applyMaterialOrder(items, ['a', 'z'])).toBe(items);
  });
});
