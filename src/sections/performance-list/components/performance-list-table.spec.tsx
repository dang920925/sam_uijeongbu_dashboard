import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PerformanceListTable } from '@/src/sections/performance-list/components/performance-list-table';
import { toPerformanceListRows } from '@/src/sections/performance-list/utils/to-performance-list-rows';
import type { PerformanceSummary } from '@/src/types/performance';

// recruiting-switch AC-7 — 공연 목록 표(md↑)·카드(xs)에서 단원 모집 중을 켠 작품에만 "모집 중"이 보인다.
// 표와 카드가 둘 다 DOM 에 있다(PT-007) — 행·카드를 따로 본다. jsdom 에서는 카드 목록이 접근성 트리에서
// 숨김으로 잡혀 카드 조회에 `hidden: true` 를 준다(보이는 쪽 판정은 E2E 의 visible 필터 몫).
// 문구는 상수가 아니라 글자 그대로 비교한다(PT-012).

const BASE: PerformanceSummary = {
  id: 'p1',
  title: '모집 안 하는 공연',
  type: 'MUSICAL',
  status: 'ONGOING',
  isVisible: true,
  seatSelectionEnabled: false,
  memberRecruiting: false,
  posterImageUrl: null,
  createdAt: '2026-11-18T15:30:00.000Z',
};

const RECRUITING: PerformanceSummary = {
  ...BASE,
  id: 'p2',
  title: '모집 중인 공연',
  memberRecruiting: true,
};

function renderTable() {
  render(
    <PerformanceListTable
      rows={toPerformanceListRows([BASE, RECRUITING])}
      onRowClick={vi.fn()}
    />
  );
}

describe('PerformanceListTable', () => {
  afterEach(() => {
    cleanup();
  });

  it('표 머리에서 "노출" 바로 다음 열이 "모집"이다', () => {
    // Arrange
    renderTable();
    // Act
    const headers = screen
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    // Assert
    expect(headers.indexOf('모집')).toBe(headers.indexOf('노출') + 1);
  });

  it('표에서 켠 작품 행에만 "모집 중"이 있고 끈 작품 행의 모집 칸은 비어 있다', () => {
    // Arrange
    renderTable();
    const headers = screen
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent);
    const col = headers.indexOf('모집');
    // Act
    const onRow = screen.getByRole('row', { name: '모집 중인 공연 상세 보기' });
    const offRow = screen.getByRole('row', {
      name: '모집 안 하는 공연 상세 보기',
    });
    // Assert
    expect(within(onRow).getAllByRole('cell')[col].textContent).toBe('모집 중');
    expect(within(offRow).getAllByRole('cell')[col].textContent).toBe('');
    expect(within(offRow).queryByText('모집 중')).toBeNull();
  });

  it('카드에서 켠 작품에만 "모집 중" 보조 줄이 있다', () => {
    // Arrange
    renderTable();
    // Act
    const onCard = screen.getByRole('button', {
      name: '모집 중인 공연 상세 보기',
      hidden: true,
    });
    const offCard = screen.getByRole('button', {
      name: '모집 안 하는 공연 상세 보기',
      hidden: true,
    });
    // Assert
    expect(within(onCard).getByText('모집 중')).toBeTruthy();
    expect(within(offCard).queryByText('모집 중')).toBeNull();
  });
});
