import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PushSettingsView } from '@/src/sections/account/view/push-settings-view';

// application-push AC-5 — SCR-D15 알림 카드 제목·설명·토글이 예매와 신청 알림을 함께 말한다.
// 문구는 상수(MSG_D15_PUSH)가 아니라 글자 그대로 비교해, 상수를 되돌리는 변경도 잡는다.

function renderCard() {
  render(
    <PushSettingsView
      status='ready'
      enabled={false}
      devices={[]}
      isBusy={false}
      onToggle={vi.fn()}
      onDeleteDevice={vi.fn()}
      onSendTest={vi.fn()}
    />
  );
  return screen.getByRole('region', { name: '예매·신청 알림' });
}

describe('PushSettingsView', () => {
  afterEach(() => {
    cleanup();
  });

  it('카드 이름(region)을 예매·신청 알림 제목으로 붙인다', () => {
    // Arrange · Act
    const card = renderCard();
    // Assert
    expect(
      within(card).getByRole('heading', { level: 2, name: '예매·신청 알림' })
    ).toBeTruthy();
  });

  it('설명이 새 예매와 참관·단원 상담 신청을 함께 알린다고 말한다', () => {
    // Arrange · Act
    const card = renderCard();
    // Assert
    expect(
      within(card).getByText(
        '홈페이지에서 새 예매나 참관·단원 상담 신청이 들어오면 이 기기로 알려 드립니다.'
      )
    ).toBeTruthy();
  });

  it('토글 이름도 제목과 같은 예매·신청 알림을 쓴다', () => {
    // Arrange · Act
    const card = renderCard();
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 기기에서 예매·신청 알림 받기',
    });
    expect((toggle as HTMLInputElement).checked).toBe(false);
  });
});
