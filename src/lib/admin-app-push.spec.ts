import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  APP_PUSH_TIMEOUT_MS,
  AppPushBridgeError,
  detectAdminApp,
  disableAppPush,
  enableAppPush,
  parseAppPushState,
  readAppPushBridge,
  readAppPushState,
  type AppPushBridge,
} from '@/src/lib/admin-app-push';

// apk-push AC-1·AC-7 — 대시보드 ↔ 앱 브리지 어댑터. 가짜 window.samAdminPush 로 요청·응답 왕복을 확인한다.

const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';

const STATE = {
  type: 'state',
  permission: 'granted',
  enabled: true,
  registrationId: 'fixture-fid_1:abc',
  appVersion: '1.2.0',
  deviceName: 'SM-S921N',
};

type Listener = (event: { data: unknown }) => void;

/** 가짜 브리지 — 보낸 메시지를 모으고 reply 로 앱 답을 흉내 낸다 */
function fakeBridge() {
  const listeners = new Set<Listener>();
  const sent: string[] = [];
  const bridge: AppPushBridge = {
    postMessage: vi.fn((message: string) => {
      sent.push(message);
    }),
    addEventListener: vi.fn((_type: 'message', listener: Listener) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: 'message', listener: Listener) => {
      listeners.delete(listener);
    }),
  };
  const reply = (data: unknown) => {
    for (const listener of [...listeners]) listener({ data });
  };
  return { bridge, sent, reply, listeners };
}

describe('detectAdminApp', () => {
  it('브리지가 있으면 1.2.0+ 앱(bridge)이다', () => {
    expect(
      detectAdminApp(`${ANDROID_UA} SAMAdmin/1.2.0`, fakeBridge().bridge)
    ).toBe('bridge');
  });

  it('브리지가 없고 User-Agent 끝이 SAMAdmin/<버전> 이면 구버전 앱(outdated)이다', () => {
    expect(detectAdminApp(`${ANDROID_UA} SAMAdmin/1.1.0`, null)).toBe(
      'outdated'
    );
  });

  it('브리지도 앱 User-Agent 도 없으면 브라우저(none)다', () => {
    expect(detectAdminApp(ANDROID_UA, null)).toBe('none');
    expect(detectAdminApp(null, null)).toBe('none');
  });
});

describe('readAppPushBridge', () => {
  afterEach(() => {
    delete (window as unknown as { samAdminPush?: unknown }).samAdminPush;
  });

  it('window.samAdminPush 가 postMessage·addEventListener·removeEventListener 를 가지면 그것을 준다', () => {
    // Arrange
    const { bridge } = fakeBridge();
    (window as unknown as { samAdminPush?: unknown }).samAdminPush = bridge;
    // Act · Assert
    expect(readAppPushBridge()).toBe(bridge);
    expect(detectAdminApp(ANDROID_UA)).toBe('bridge');
  });

  it('없거나 모양이 다르면 null 이다', () => {
    expect(readAppPushBridge()).toBeNull();
    (window as unknown as { samAdminPush?: unknown }).samAdminPush = {
      postMessage: () => undefined,
    };
    expect(readAppPushBridge()).toBeNull();
  });
});

describe('parseAppPushState', () => {
  it('JSON 문자열·객체 모두 상태로 읽는다', () => {
    const expected = {
      permission: 'granted',
      enabled: true,
      registrationId: 'fixture-fid_1:abc',
      appVersion: '1.2.0',
      deviceName: 'SM-S921N',
    };
    expect(parseAppPushState(JSON.stringify(STATE))).toEqual(expected);
    expect(parseAppPushState(STATE)).toEqual(expected);
    expect(parseAppPushState({ ...STATE, registrationId: null })).toEqual({
      ...expected,
      registrationId: null,
    });
  });

  it('모양이 틀리면 null 이다', () => {
    expect(parseAppPushState('not-json')).toBeNull();
    expect(parseAppPushState(null)).toBeNull();
    expect(parseAppPushState({ ...STATE, type: 'enable' })).toBeNull();
    expect(parseAppPushState({ ...STATE, permission: 'default' })).toBeNull();
    expect(parseAppPushState({ ...STATE, enabled: 'true' })).toBeNull();
    expect(parseAppPushState({ ...STATE, registrationId: '' })).toBeNull();
    expect(
      parseAppPushState({ ...STATE, registrationId: 'fixture fid' })
    ).toBeNull();
    expect(
      parseAppPushState({ ...STATE, registrationId: 'a'.repeat(513) })
    ).toBeNull();
    expect(parseAppPushState({ ...STATE, appVersion: 3 })).toBeNull();
    const withoutName: Record<string, unknown> = { ...STATE };
    delete withoutName.deviceName;
    expect(parseAppPushState(withoutName)).toBeNull();
  });
});

describe('브리지 요청·응답 왕복', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('state 를 보내고 앱의 state 답으로 상태를 받는다', async () => {
    // Arrange
    const { bridge, sent, reply, listeners } = fakeBridge();
    // Act
    const pending = readAppPushState(bridge);
    await vi.advanceTimersByTimeAsync(0);
    reply(JSON.stringify(STATE));
    // Assert
    await expect(pending).resolves.toMatchObject({
      permission: 'granted',
      registrationId: 'fixture-fid_1:abc',
    });
    expect(sent).toEqual(['{"type":"state"}']);
    expect(listeners.size).toBe(0);
  });

  it('enable·disable 도 같은 방식으로 각각의 type 을 보낸다', async () => {
    // Arrange
    const { bridge, sent, reply } = fakeBridge();
    // Act
    const enabling = enableAppPush(bridge);
    await vi.advanceTimersByTimeAsync(0);
    reply(STATE);
    const enabled = await enabling;
    const disabling = disableAppPush(bridge);
    await vi.advanceTimersByTimeAsync(0);
    reply({ ...STATE, enabled: false });
    const disabled = await disabling;
    // Assert
    expect(sent).toEqual(['{"type":"enable"}', '{"type":"disable"}']);
    expect(enabled.enabled).toBe(true);
    expect(disabled.enabled).toBe(false);
  });

  it('모양이 틀린 메시지는 버리고 올바른 state 를 기다린다', async () => {
    // Arrange
    const { bridge, reply } = fakeBridge();
    let settled = false;
    // Act
    const pending = readAppPushState(bridge).finally(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    reply('not-json');
    reply({ type: 'other' });
    reply({ ...STATE, permission: 'maybe' });
    await vi.advanceTimersByTimeAsync(0);
    // Assert
    expect(settled).toBe(false);
    reply({ ...STATE, deviceName: 'fixture-폰' });
    await expect(pending).resolves.toMatchObject({ deviceName: 'fixture-폰' });
  });

  it('state 는 5초, disable 은 5초 안에 답이 없으면 timeout 오류다', async () => {
    // Arrange
    const { bridge, listeners } = fakeBridge();
    // Act
    const reading = readAppPushState(bridge);
    const readingResult = expect(reading).rejects.toMatchObject({
      name: 'AppPushBridgeError',
      reason: 'timeout',
    });
    await vi.advanceTimersByTimeAsync(APP_PUSH_TIMEOUT_MS.state);
    await readingResult;
    const disabling = disableAppPush(bridge);
    const disablingResult =
      expect(disabling).rejects.toBeInstanceOf(AppPushBridgeError);
    await vi.advanceTimersByTimeAsync(APP_PUSH_TIMEOUT_MS.disable);
    await disablingResult;
    // Assert
    expect(APP_PUSH_TIMEOUT_MS.state).toBe(5_000);
    expect(APP_PUSH_TIMEOUT_MS.disable).toBe(5_000);
    expect(listeners.size).toBe(0);
  });

  it('enable 은 권한 대화상자 때문에 60초까지 기다린다', async () => {
    // Arrange
    const { bridge, reply } = fakeBridge();
    let settled = false;
    // Act
    const enabling = enableAppPush(bridge).finally(() => {
      settled = true;
    });
    const result = expect(enabling).rejects.toMatchObject({
      reason: 'timeout',
    });
    await vi.advanceTimersByTimeAsync(59_999);
    // Assert — 59.999초에는 아직 기다리는 중
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await result;
    expect(APP_PUSH_TIMEOUT_MS.enable).toBe(60_000);
    // 시간 초과 뒤 늦은 답은 다음 요청과 섞이지 않는다
    const next = readAppPushState(bridge);
    await vi.advanceTimersByTimeAsync(0);
    reply({ ...STATE, enabled: false });
    await expect(next).resolves.toMatchObject({ enabled: false });
  });

  it('요청은 하나씩 — 앞 요청이 끝나기 전에는 다음 요청을 보내지 않는다', async () => {
    // Arrange
    const { bridge, sent, reply } = fakeBridge();
    // Act
    const enabling = enableAppPush(bridge);
    const reading = readAppPushState(bridge);
    await vi.advanceTimersByTimeAsync(0);
    // Assert
    expect(sent).toEqual(['{"type":"enable"}']);
    reply(STATE);
    await expect(enabling).resolves.toMatchObject({ enabled: true });
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual(['{"type":"enable"}', '{"type":"state"}']);
    reply({ ...STATE, permission: 'denied' });
    await expect(reading).resolves.toMatchObject({ permission: 'denied' });
  });

  it('브리지가 없거나 postMessage 가 던지면 unavailable 오류다', async () => {
    // Arrange
    const { bridge, listeners } = fakeBridge();
    vi.mocked(bridge.postMessage).mockImplementation(() => {
      throw new Error('x');
    });
    // Act · Assert
    await expect(readAppPushState(null)).rejects.toMatchObject({
      reason: 'unavailable',
    });
    await expect(enableAppPush(bridge)).rejects.toMatchObject({
      reason: 'unavailable',
    });
    expect(listeners.size).toBe(0);
  });
});
