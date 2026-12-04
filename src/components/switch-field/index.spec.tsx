import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SwitchField } from '@/src/components/switch-field';

// recruiting-switch AC-6 — 도움말은 글자 그대로 보이고 스위치의 aria-describedby 로 이어진다.

describe('SwitchField', () => {
  afterEach(() => {
    cleanup();
  });

  it('helperText 가 있으면 도움말을 보이고 스위치 aria-describedby 를 도움말 id 로 잇는다', () => {
    // Arrange
    render(
      <SwitchField
        label='단원 모집 중'
        checked={false}
        onChange={vi.fn()}
        helperText="켜면 홈페이지 참관 신청의 '관심 작품'과 단원 등록 상담의 '참가하고 싶은 작품' 목록에 표시돼요. 공연 예정 작품도 켤 수 있어요."
      />
    );
    // Act
    const input = screen.getByRole('switch', { name: '단원 모집 중' });
    const helper = screen.getByText(
      "켜면 홈페이지 참관 신청의 '관심 작품'과 단원 등록 상담의 '참가하고 싶은 작품' 목록에 표시돼요. 공연 예정 작품도 켤 수 있어요."
    );
    // Assert
    expect(helper.id).not.toBe('');
    expect(input.getAttribute('aria-describedby')).toBe(helper.id);
  });

  it('helperText 가 없으면 aria-describedby 를 두지 않는다', () => {
    // Arrange
    render(<SwitchField label='홈페이지 노출' checked onChange={vi.fn()} />);
    // Act
    const input = screen.getByRole('switch', { name: '홈페이지 노출' });
    // Assert
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('스위치를 누르면 바뀐 값으로 onChange 를 부른다', () => {
    // Arrange
    const onChange = vi.fn();
    render(
      <SwitchField label='단원 모집 중' checked={false} onChange={onChange} />
    );
    // Act
    fireEvent.click(screen.getByRole('switch', { name: '단원 모집 중' }));
    // Assert
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
