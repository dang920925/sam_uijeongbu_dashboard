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

  it('describedBy 가 있으면 바깥 설명 요소 id 를 aria-describedby 로 잇는다(apk-push SCR-AP1)', () => {
    // Arrange
    render(
      <>
        <SwitchField
          label='이 앱에서 예매·신청 알림 받기'
          checked={false}
          disabled
          onChange={vi.fn()}
          describedBy='fixture-reason'
        />
        <p id='fixture-reason'>
          앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.
        </p>
      </>
    );
    // Act
    const input = screen.getByRole('switch', {
      name: '이 앱에서 예매·신청 알림 받기',
    });
    // Assert
    expect(input.getAttribute('aria-describedby')).toBe('fixture-reason');
    expect(input).toHaveProperty('disabled', true);
  });

  it('helperText 와 describedBy 가 함께 있으면 두 id 를 모두 잇는다', () => {
    // Arrange
    render(
      <SwitchField
        label='단원 모집 중'
        checked={false}
        onChange={vi.fn()}
        helperText='도움말'
        describedBy='fixture-reason'
      />
    );
    // Act
    const input = screen.getByRole('switch', { name: '단원 모집 중' });
    const helper = screen.getByText('도움말');
    // Assert
    expect(input.getAttribute('aria-describedby')).toBe(
      `${helper.id} fixture-reason`
    );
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
