// ----------------------------------------------------------------------
// 관리자 앱 알림 브리지 어댑터(apk-push develop §4·§5, plan §2 — J-AP2). 화면(ViewModel)은 이 함수들만 부르고
// window.samAdminPush 를 직접 만지지 않는다(app-link·web-push-browser 와 같은 방식).
// - 앱 판별: window.samAdminPush(postMessage·addEventListener 가 있는 객체) 있음 = 1.2.0+ 앱('bridge'),
//   없고 User-Agent 끝이 `SAMAdmin/<버전>` = 브리지 없는 구버전 앱('outdated'), 그 밖 = 브라우저('none').
// - 브리지는 안드로이드 WebViewCompat.addWebMessageListener 가 대시보드 출처에만 넣는 객체다.
//   페이지 → 앱 `{"type":"state"|"enable"|"disable"}`(JSON 문자열), 앱 → 페이지 `{"type":"state",permission,enabled,
//   registrationId,appVersion,deviceName}`. 요청마다 앱이 state 하나로 답한다.
// - 답이 어느 요청의 것인지 메시지에 표시가 없어 요청을 한 번에 하나씩 보낸다(앞 요청이 끝난 뒤 다음 요청).
// - 시간 초과: state·disable 5초, enable 60초(Android 13+ 권한 대화상자를 사람이 누를 시간). 넘으면 AppPushBridgeError.
// - 모양이 틀린 메시지(다른 type·빠진 칸·잘못된 값·JSON 아님)는 버리고 계속 기다린다.
// ----------------------------------------------------------------------
import { isAdminAppUserAgent } from '@/src/api/deposit-device-mapper';

export type AdminAppKind = 'none' | 'outdated' | 'bridge';

export type AppPushPermission = 'granted' | 'denied' | 'prompt';

/** 앱이 알려 주는 이 폰의 앱 알림 상태 */
export interface AppPushState {
  permission: AppPushPermission;
  /** 앱이 '켜짐'으로 기억하고 있는가 */
  enabled: boolean;
  /** Firebase Installation ID — 아직 없으면 null */
  registrationId: string | null;
  appVersion: string;
  deviceName: string;
}

export type AppPushRequestType = 'state' | 'enable' | 'disable';

/** addWebMessageListener 가 넣는 객체 중 이 어댑터가 쓰는 부분(테스트 대역도 이 모양) */
export interface AppPushBridge {
  postMessage: (message: string) => void;
  addEventListener: (
    type: 'message',
    listener: (event: { data: unknown }) => void
  ) => void;
  removeEventListener: (
    type: 'message',
    listener: (event: { data: unknown }) => void
  ) => void;
}

export const APP_PUSH_TIMEOUT_MS: Record<AppPushRequestType, number> = {
  state: 5_000,
  enable: 60_000,
  disable: 5_000,
};

export type AppPushBridgeErrorReason = 'unavailable' | 'timeout';

/** 브리지가 없거나(unavailable) 앱이 제때 답하지 않음(timeout) */
export class AppPushBridgeError extends Error {
  readonly reason: AppPushBridgeErrorReason;

  constructor(reason: AppPushBridgeErrorReason) {
    super(`app-push-bridge-${reason}`);
    this.name = 'AppPushBridgeError';
    this.reason = reason;
  }
}

const PERMISSIONS: readonly string[] = ['granted', 'denied', 'prompt'];
/** 서버 DTO·db CHECK 와 같은 FID 규칙(B-004) — 어긋난 값은 등록 400 이 되므로 메시지째 버린다 */
const REGISTRATION_ID = /^[A-Za-z0-9_:-]{1,512}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isBridge(value: unknown): value is AppPushBridge {
  return (
    isRecord(value) &&
    typeof value.postMessage === 'function' &&
    typeof value.addEventListener === 'function' &&
    typeof value.removeEventListener === 'function'
  );
}

/** 이 페이지의 브리지(없거나 서버 렌더 중이면 null) */
export function readAppPushBridge(): AppPushBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate: unknown = (window as unknown as { samAdminPush?: unknown })
    .samAdminPush;
  return isBridge(candidate) ? candidate : null;
}

/** 브라우저 / 구버전 앱 / 브리지 있는 앱 */
export function detectAdminApp(
  userAgent: string | null,
  bridge: AppPushBridge | null = readAppPushBridge()
): AdminAppKind {
  if (bridge) return 'bridge';
  return isAdminAppUserAgent(userAgent) ? 'outdated' : 'none';
}

/** 앱 → 페이지 메시지(JSON 문자열 또는 객체) → 상태. 모양이 틀리면 null */
export function parseAppPushState(data: unknown): AppPushState | null {
  let value: unknown = data;
  if (typeof data === 'string') {
    try {
      value = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (!isRecord(value) || value.type !== 'state') return null;
  const { permission, enabled, registrationId, appVersion, deviceName } = value;
  if (typeof permission !== 'string' || !PERMISSIONS.includes(permission))
    return null;
  if (typeof enabled !== 'boolean') return null;
  if (
    registrationId !== null &&
    (typeof registrationId !== 'string' ||
      !REGISTRATION_ID.test(registrationId))
  )
    return null;
  if (typeof appVersion !== 'string' || typeof deviceName !== 'string')
    return null;
  return {
    permission: permission as AppPushPermission,
    enabled,
    registrationId,
    appVersion,
    deviceName,
  };
}

function exchange(
  bridge: AppPushBridge,
  type: AppPushRequestType
): Promise<AppPushState> {
  return new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      bridge.removeEventListener('message', onMessage);
    };
    const onMessage = (event: { data: unknown }) => {
      const state = parseAppPushState(event.data);
      if (!state) return;
      finish();
      resolve(state);
    };
    const timer = setTimeout(() => {
      finish();
      reject(new AppPushBridgeError('timeout'));
    }, APP_PUSH_TIMEOUT_MS[type]);
    bridge.addEventListener('message', onMessage);
    try {
      bridge.postMessage(JSON.stringify({ type }));
    } catch {
      finish();
      reject(new AppPushBridgeError('unavailable'));
    }
  });
}

let queue: Promise<unknown> = Promise.resolve();

function request(
  type: AppPushRequestType,
  bridge: AppPushBridge | null
): Promise<AppPushState> {
  if (!bridge) return Promise.reject(new AppPushBridgeError('unavailable'));
  const result = queue.then(() => exchange(bridge, type));
  queue = result.catch(() => undefined);
  return result;
}

/** 지금 상태 묻기(5초) */
export function readAppPushState(
  bridge: AppPushBridge | null = readAppPushBridge()
): Promise<AppPushState> {
  return request('state', bridge);
}

/** 켜기 — 앱이 (13+ 이고 미허용이면) 권한을 묻고 FID 를 준비한 뒤 상태로 답한다(60초) */
export function enableAppPush(
  bridge: AppPushBridge | null = readAppPushBridge()
): Promise<AppPushState> {
  return request('enable', bridge);
}

/** 끄기 — 앱이 '꺼짐'을 기억하고 상태로 답한다(5초) */
export function disableAppPush(
  bridge: AppPushBridge | null = readAppPushBridge()
): Promise<AppPushState> {
  return request('disable', bridge);
}
