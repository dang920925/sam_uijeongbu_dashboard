import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { registerAppPushDevice } from '@/src/api/push';
import { AppPushReregister } from '@/src/layouts/admin/app-push-reregister';
import type { AppPushBridge } from '@/src/lib/admin-app-push';

// apk-push J-AP4(AC-1) — 앱 안에서 로그인한 뒤 한 번, 앱이 '켜짐'이고 FID 가 있을 때만 등록을 다시 올린다.

vi.mock('@/src/api/push', () => ({
  registerAppPushDevice: vi.fn(),
}));

const STATE = {
  type: 'state',
  permission: 'granted',
  enabled: true,
  registrationId: 'fixture-fid_1:abc',
  appVersion: '1.2.0',
  deviceName: 'fixture-폰',
};

type Listener = (event: { data: unknown }) => void;

/** 가짜 window.samAdminPush — state 요청을 받으면 reply 를 답한다 */
function installBridge(reply: Record<string, unknown>) {
  const listeners = new Set<Listener>();
  const bridge: AppPushBridge = {
    postMessage: vi.fn(() => {
      queueMicrotask(() => {
        for (const listener of [...listeners]) listener({ data: reply });
      });
    }),
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  (window as unknown as { samAdminPush?: unknown }).samAdminPush = bridge;
  return bridge;
}

function renderReregister() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <AppPushReregister />
      </QueryClientProvider>
    </StrictMode>
  );
}

/** 브리지 답·뮤테이션이 돌 시간을 준다 */
async function settle() {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('AppPushReregister(J-AP4)', () => {
  beforeEach(() => {
    vi.mocked(registerAppPushDevice).mockResolvedValue({
      id: 'a1',
      registrationId: STATE.registrationId,
      deviceName: STATE.deviceName,
      appVersion: STATE.appVersion,
      createdAt: '2026-12-04T00:00:00.000Z',
      updatedAt: '2026-12-04T00:00:00.000Z',
    });
  });

  afterEach(() => {
    cleanup();
    vi.mocked(registerAppPushDevice).mockReset();
    delete (window as unknown as { samAdminPush?: unknown }).samAdminPush;
  });

  it('브리지가 있고 앱이 켜짐이면 FID·기기 이름·버전으로 한 번만 등록한다(StrictMode 두 번 실행에도)', async () => {
    // Arrange
    const bridge = installBridge(STATE);
    // Act
    renderReregister();
    // Assert
    await waitFor(() => expect(registerAppPushDevice).toHaveBeenCalled());
    await settle();
    expect(registerAppPushDevice).toHaveBeenCalledTimes(1);
    expect(vi.mocked(registerAppPushDevice).mock.calls[0]?.[0]).toEqual({
      registrationId: 'fixture-fid_1:abc',
      deviceName: 'fixture-폰',
      appVersion: '1.2.0',
    });
    expect(bridge.postMessage).toHaveBeenCalledTimes(1);
    expect(bridge.postMessage).toHaveBeenCalledWith('{"type":"state"}');
  });

  it('앱이 꺼짐이면 등록하지 않는다', async () => {
    // Arrange
    const bridge = installBridge({ ...STATE, enabled: false });
    // Act
    renderReregister();
    await waitFor(() => expect(bridge.postMessage).toHaveBeenCalled());
    await settle();
    // Assert
    expect(registerAppPushDevice).not.toHaveBeenCalled();
  });

  it('켜짐이어도 FID 가 없으면 등록하지 않는다', async () => {
    // Arrange
    const bridge = installBridge({ ...STATE, registrationId: null });
    // Act
    renderReregister();
    await waitFor(() => expect(bridge.postMessage).toHaveBeenCalled());
    await settle();
    // Assert
    expect(registerAppPushDevice).not.toHaveBeenCalled();
  });

  it('브라우저·구버전 앱(브리지 없음)이면 아무것도 하지 않는다', async () => {
    // Arrange — 브리지 없음
    // Act
    renderReregister();
    await settle();
    // Assert
    expect(registerAppPushDevice).not.toHaveBeenCalled();
  });

  it('등록이 실패해도 밖으로 던지지 않는다', async () => {
    // Arrange
    installBridge(STATE);
    vi.mocked(registerAppPushDevice).mockRejectedValue(new Error('x'));
    // Act
    renderReregister();
    // Assert
    await waitFor(() => expect(registerAppPushDevice).toHaveBeenCalled());
    await settle();
    expect(registerAppPushDevice).toHaveBeenCalledTimes(1);
  });
});
