// ----------------------------------------------------------------------
// 새 예매 푸시 매퍼(U37) — 서버 응답 → 화면 모델, 브라우저 구독 → 등록 요청.
// - 기기 이름: userAgent 에서 기기(iPhone·iPad·Android·Mac·Windows·Linux) + 브라우저(Edge·Samsung·Chrome·Firefox·Safari)를 뽑는다.
// - 이 기기: 브라우저의 지금 구독 endpoint 와 같은 항목.
// - (apk-push) 관리자 앱 기기: 이름 "SAM 의정부 관리 앱 · {기기 이름}"(design SCR-AP1), 이 기기 = 앱이 알려 준
//   registrationId 와 같은 항목. kind 로 웹·앱을 가르고 createdAt(ISO)으로 두 목록을 등록 순으로 합칠 수 있다.
// - 앱 상태 → 등록 요청: registrationId 가 없으면 null(등록하지 않음), 기기 이름 200자·앱 버전 20자(서버 DTO 한도).
// ----------------------------------------------------------------------
import type { AppPushState } from '@/src/lib/admin-app-push';
import { MSG_D15_PUSH } from '@/src/shared/messages/d15-push';
import type {
  AppPushDeviceRegisterRequest,
  AppPushDeviceResponse,
  PushDeviceResponse,
  PushSubscribeRequest,
} from '@/src/types/push';
import { formatKstDate } from '@/src/utils/kst-date-format';

export interface PushDevice {
  kind: 'web';
  id: string;
  endpoint: string;
  /** 예: "iPhone · Safari" */
  name: string;
  /** 등록일 YYYY.MM.DD(KST) */
  registeredAt: string;
  /** 등록 시각 ISO(합친 목록 정렬용) */
  createdAt: string;
  isCurrent: boolean;
}

/** 관리자 앱 기기(apk-push) — 해지는 registrationId 로 */
export interface AppPushDevice {
  kind: 'app';
  id: string;
  registrationId: string;
  /** 예: "SAM 의정부 관리 앱 · SM-S921N" */
  name: string;
  /** 등록일 YYYY.MM.DD(KST) */
  registeredAt: string;
  /** 등록 시각 ISO(합친 목록 정렬용) */
  createdAt: string;
  isCurrent: boolean;
}

export const APP_DEVICE_NAME_MAX = 200;
export const APP_VERSION_MAX = 20;

export const UNKNOWN_DEVICE_NAME = '알 수 없는 기기';

const DEVICE_RULES: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Macintosh|Mac OS X/, 'Mac'],
  [/Windows/, 'Windows'],
  [/Linux|X11|CrOS/, 'Linux'],
];
// 순서가 중요하다 — Edge·Samsung UA 에도 Chrome·Safari 가, Chrome UA 에도 Safari 가 들어 있다
const BROWSER_RULES: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/SamsungBrowser/, '삼성 인터넷'],
  [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'],
  [/Safari/, 'Safari'],
];

function pick(rules: [RegExp, string][], value: string): string | null {
  return rules.find(([pattern]) => pattern.test(value))?.[1] ?? null;
}

/** userAgent → "기기 · 브라우저"(하나만 알면 그것만, 둘 다 모르면 알 수 없는 기기) */
export function toDeviceName(userAgent: string | null): string {
  if (!userAgent) return UNKNOWN_DEVICE_NAME;
  const parts = [pick(DEVICE_RULES, userAgent), pick(BROWSER_RULES, userAgent)];
  const known = parts.filter((part): part is string => part !== null);
  return known.length > 0 ? known.join(' · ') : UNKNOWN_DEVICE_NAME;
}

export function toPushDevice(
  response: PushDeviceResponse,
  currentEndpoint: string | null
): PushDevice {
  return {
    kind: 'web',
    id: response.id,
    endpoint: response.endpoint,
    name: toDeviceName(response.userAgent),
    registeredAt: formatKstDate(response.createdAt),
    createdAt: response.createdAt,
    isCurrent:
      currentEndpoint !== null && response.endpoint === currentEndpoint,
  };
}

/** 브라우저 PushSubscription.toJSON() → 등록 요청. 키가 빠졌으면 null(브라우저 이상 — 등록하지 않음) */
export function toPushSubscribeRequest(
  subscription: PushSubscriptionJSON,
  userAgent: string | null
): PushSubscribeRequest | null {
  const { endpoint, keys } = subscription;
  if (!endpoint || !keys?.p256dh || !keys.auth) return null;
  return {
    endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
    userAgent: userAgent ? userAgent.slice(0, 200) : null,
  };
}

/** 앱 기기 이름 — 기기 이름이 없으면 머리만 */
export function toAppDeviceName(deviceName: string | null): string {
  const trimmed = deviceName?.trim();
  return trimmed
    ? `${MSG_D15_PUSH.APP_DEVICE_PREFIX} · ${trimmed}`
    : MSG_D15_PUSH.APP_DEVICE_PREFIX;
}

export function toAppPushDevice(
  response: AppPushDeviceResponse,
  currentRegistrationId: string | null
): AppPushDevice {
  return {
    kind: 'app',
    id: response.id,
    registrationId: response.registrationId,
    name: toAppDeviceName(response.deviceName),
    registeredAt: formatKstDate(response.createdAt),
    createdAt: response.createdAt,
    isCurrent:
      currentRegistrationId !== null &&
      response.registrationId === currentRegistrationId,
  };
}

function trimToNull(value: string, max: number): string | null {
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

/** 앱이 알려 준 상태 → 등록 요청. FID 가 아직 없으면 null(등록하지 않음) */
export function toAppPushDeviceRequest(
  state: AppPushState
): AppPushDeviceRegisterRequest | null {
  if (!state.registrationId) return null;
  return {
    registrationId: state.registrationId,
    deviceName: trimToNull(state.deviceName, APP_DEVICE_NAME_MAX),
    appVersion: trimToNull(state.appVersion, APP_VERSION_MAX),
  };
}
