import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PerformanceFormDialog } from '@/src/components/performance-form-dialog';
import { EMPTY_PERFORMANCE_FORM } from '@/src/components/performance-form-dialog/validate-performance-form';
import type { PerformanceFormInput } from '@/src/types/performance';

// recruiting-switch AC-6 — 공연 추가·수정 폼의 "단원 모집 중" 스위치와 도움말.

const HELP =
  "켜면 홈페이지 참관 신청의 '관심 작품'과 단원 등록 상담의 '참가하고 싶은 작품' 목록에 표시돼요. 공연 예정 작품도 켤 수 있어요.";

function renderDialog(
  mode: 'create' | 'edit',
  initialValue: PerformanceFormInput,
  onSubmit = vi.fn()
) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PerformanceFormDialog
        open
        mode={mode}
        initialValue={initialValue}
        isSubmitting={false}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />
    </QueryClientProvider>
  );
  return onSubmit;
}

describe('PerformanceFormDialog 단원 모집 중', () => {
  afterEach(() => {
    cleanup();
  });

  it('추가 폼은 "단원 모집 중" 스위치가 꺼져 있고 도움말이 aria-describedby 로 이어진다', () => {
    // Arrange
    renderDialog('create', EMPTY_PERFORMANCE_FORM);
    // Act
    const toggle = screen.getByRole('switch', { name: '단원 모집 중' });
    const helper = screen.getByText(HELP);
    // Assert
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(toggle.getAttribute('aria-describedby')).toBe(helper.id);
    expect(
      screen
        .getByRole('switch', { name: '홈페이지 노출' })
        .hasAttribute('aria-describedby')
    ).toBe(false);
  });

  it('수정 폼에서 켜고 저장하면 memberRecruiting true 로 제출한다', () => {
    // Arrange
    const onSubmit = renderDialog('edit', {
      ...EMPTY_PERFORMANCE_FORM,
      title: 'fixture-공연',
    });
    // Act
    fireEvent.click(screen.getByRole('switch', { name: '단원 모집 중' }));
    fireEvent.click(screen.getByRole('button', { name: '저장' }));
    // Assert
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'fixture-공연', memberRecruiting: true })
    );
  });
});
