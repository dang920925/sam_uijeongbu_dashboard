import { cleanup, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PushSettingsView } from '@/src/sections/account/view/push-settings-view';

// application-push AC-5 — SCR-D15 알림 카드 제목·설명·토글이 예매와 신청 알림을 함께 말한다.
// apk-push AC-7(SCR-AP1) — 관리자 앱 안 상태(사용 가능·구버전·권한 거부·서버 꺼짐)와 브라우저 기존 문구.
// 문구는 상수(MSG_D15_PUSH)가 아니라 글자 그대로 비교해, 상수를 되돌리는 변경도 잡는다(PT-012).

type Props = ComponentProps<typeof PushSettingsView>;

function renderCard(overrides: Partial<Props> = {}) {
  render(
    <PushSettingsView
      status='ready'
      isApp={false}
      enabled={false}
      devices={[]}
      isBusy={false}
      onToggle={vi.fn()}
      onDeleteDevice={vi.fn()}
      onSendTest={vi.fn()}
      {...overrides}
    />
  );
  return screen.getByRole('region', { name: '예매·신청 알림' });
}

describe('PushSettingsView — 브라우저', () => {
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

  it('토글 이름도 제목과 같은 예매·신청 알림을 쓰고, iOS 안내를 보인다', () => {
    // Arrange · Act
    const card = renderCard();
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 기기에서 예매·신청 알림 받기',
    });
    expect((toggle as HTMLInputElement).checked).toBe(false);
    expect(toggle.hasAttribute('aria-describedby')).toBe(false);
    expect(
      within(card).getByText(
        "iPhone 은 iOS 16.4 이상에서 '홈 화면에 추가'한 앱에서만 알림을 받을 수 있습니다."
      )
    ).toBeTruthy();
  });

  it('권한 거부면 스위치를 잠그고 이유 알림을 접근 설명으로 잇는다', () => {
    // Arrange · Act
    const card = renderCard({ status: 'denied' });
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 기기에서 예매·신청 알림 받기',
    });
    const alert = within(card).getByRole('alert');
    expect(alert.textContent).toBe('브라우저 설정에서 알림을 허용해주세요.');
    expect((toggle as HTMLInputElement).disabled).toBe(true);
    expect(toggle.getAttribute('aria-describedby')).toBe(alert.id);
  });
});

describe('PushSettingsView — 관리자 앱 안(SCR-AP1)', () => {
  afterEach(() => {
    cleanup();
  });

  it('사용 가능하면 앱용 토글 문구로 켤 수 있고, iOS 안내 대신 앱 안내를 보인다', () => {
    // Arrange · Act
    const card = renderCard({ status: 'app-ready', isApp: true });
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 앱에서 예매·신청 알림 받기',
    });
    expect((toggle as HTMLInputElement).disabled).toBe(false);
    expect(within(card).queryByRole('alert')).toBeNull();
    expect(
      within(card).getByText('알림을 누르면 이 앱에서 해당 화면이 열려요.')
    ).toBeTruthy();
    expect(within(card).queryByText(/iPhone 은 iOS 16.4/)).toBeNull();
  });

  it('구버전 앱이면 스위치를 잠그고 업데이트 안내를 접근 설명으로 잇는다', () => {
    // Arrange · Act
    const card = renderCard({ status: 'app-outdated', isApp: true });
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 앱에서 예매·신청 알림 받기',
    });
    const alert = within(card).getByRole('alert');
    expect(alert.textContent).toBe(
      '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.'
    );
    expect((toggle as HTMLInputElement).disabled).toBe(true);
    expect(toggle.getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('앱 알림 권한이 거부되면 폰 설정 안내를 보인다', () => {
    // Arrange · Act
    const card = renderCard({ status: 'app-denied', isApp: true });
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 앱에서 예매·신청 알림 받기',
    });
    expect(within(card).getByRole('alert').textContent).toBe(
      '폰 설정 → 애플리케이션 → SAM 의정부 관리 → 알림을 켜 주세요.'
    );
    expect((toggle as HTMLInputElement).disabled).toBe(true);
  });

  it('서버 앱 알림이 꺼져 있으면 기존 서버 꺼짐 문구를 쓴다', () => {
    // Arrange · Act
    const card = renderCard({ status: 'server-disabled', isApp: true });
    // Assert
    expect(within(card).getByRole('alert').textContent).toBe(
      '이 서버에서는 알림 기능이 꺼져 있습니다.'
    );
    expect(
      within(card).getByRole('button', { name: '시험 알림 보내기' })
    ).toHaveProperty('disabled', true);
  });

  it('이미 켜져 있으면 권한이 거부돼도 끌 수 있게 스위치를 열어 둔다', () => {
    // Arrange · Act
    const card = renderCard({
      status: 'app-denied',
      isApp: true,
      enabled: true,
    });
    // Assert
    const toggle = within(card).getByRole('switch', {
      name: '이 앱에서 예매·신청 알림 받기',
    });
    expect((toggle as HTMLInputElement).checked).toBe(true);
    expect((toggle as HTMLInputElement).disabled).toBe(false);
  });

  it('앱 기기와 웹 기기를 한 목록에 보이고 이 폰에 이 기기 표시를 붙인다', () => {
    // Arrange · Act
    const card = renderCard({
      status: 'app-ready',
      isApp: true,
      enabled: true,
      devices: [
        {
          kind: 'web',
          id: 'w1',
          endpoint: 'https://fcm.googleapis.com/fcm/send/fixture-w1',
          name: 'Mac · Chrome',
          registeredAt: '2026.12.01',
          createdAt: '2026-12-01T00:00:00.000Z',
          isCurrent: false,
        },
        {
          kind: 'app',
          id: 'a1',
          registrationId: 'fixture-fid-a1',
          name: 'SAM 의정부 관리 앱 · fixture-폰',
          registeredAt: '2026.12.04',
          createdAt: '2026-12-04T00:00:00.000Z',
          isCurrent: true,
        },
      ],
    });
    // Assert
    const items = within(card).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Mac · Chrome등록 2026.12.01',
      'SAM 의정부 관리 앱 · fixture-폰이 기기등록 2026.12.04',
    ]);
    expect(
      within(card).getByRole('button', {
        name: 'SAM 의정부 관리 앱 · fixture-폰 알림 기기 삭제',
      })
    ).toBeTruthy();
  });
});
