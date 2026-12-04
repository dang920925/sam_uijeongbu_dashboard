// ----------------------------------------------------------------------
// 목 새 예매 푸시(U37 — develop §21 `/admin/push/*`). 실제 발송은 없고 기기 목록만 흉내 낸다.
// - 공개키는 목 전용 모양 값(VAPID 공개키 길이 87자 · 0x04 로 시작) — 실제 키 아님.
// - 알려진 푸시 서비스 https 주소만 받는다(서버 PUSH_002 와 같은 호스트).
// - 목 전용: store.pushEnabled=false(`__mock/push-disabled`)면 서버 꺼짐 흉내.
// - (apk-push develop §2) 관리자 앱 기기 `app-devices` GET·POST(200)·DELETE(204). 서버와 같은 순서(PT-006):
//   인증(라우터 401) → 본문 검증 400 COMMON_001(허용 밖 항목 먼저 — class-validator whitelist, 그다음 필드) →
//   FCM 꺼짐 503 PUSH_001(등록만) → registrationId 기준 갱신. 목 전용: `__mock/app-push-disabled` 로 FCM 꺼짐 흉내.
// - 시험 알림은 웹·앱 둘 다 꺼졌을 때만 503, 결과는 켜진 쪽 기기 합계(서버 AdminPushService.sendTestPush).
// ----------------------------------------------------------------------
import { randomUUID } from 'node:crypto';

import {
  apiError,
  json,
  noContent,
  str,
  validationError,
  type MockContext,
  type MockRoute,
} from '@/src/_mock/backend/mock-http';
import { getStore } from '@/src/_mock/backend/mock-store';

export const MOCK_PUSH_PUBLIC_KEY = `BA${'A'.repeat(85)}`;
const PUSH_HOSTS =
  /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;
const DISABLED_MESSAGE = '이 서버에서는 알림 기능이 꺼져 있습니다.';
/** 서버 APP_PUSH_DEVICE_INVALID 문구 · DTO 규칙(db CHECK 와 같은 정규식 — B-004) */
const APP_DEVICE_INVALID = '앱 알림 기기 정보가 올바르지 않습니다.';
const REGISTRATION_ID = /^[A-Za-z0-9_:-]+$/;
const REGISTRATION_ID_MAX = 512;
const DEVICE_NAME_MAX = 200;
const APP_VERSION_MAX = 20;
const CREATE_FIELDS = ['registrationId', 'deviceName', 'appVersion'];
const DELETE_FIELDS = ['registrationId'];

interface AppDeviceBody {
  registrationId: string;
  deviceName: string | null;
  appVersion: string | null;
}

/** 선택 문자열: 없음·null → null, 문자열 → 앞뒤 공백 제거(max 면 자름) 후 빈 값 null, 그 밖 → undefined(오류) */
function optionalTrimmed(
  value: unknown,
  max?: number
): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, max);
  return trimmed === '' ? null : trimmed;
}

/** 앱 기기 본문 검사 — 서버 ValidationPipe 순서(허용 밖 항목 → 필드). 통과하면 정리한 값, 아니면 400 */
function readAppDeviceBody(
  ctx: MockContext,
  fields: string[]
): AppDeviceBody | Response {
  const unknownKey = Object.keys(ctx.body).find((key) => !fields.includes(key));
  if (unknownKey)
    return validationError(ctx, `${unknownKey} 는 허용되지 않은 항목입니다.`);
  const registrationId = str(ctx.body.registrationId);
  if (
    !registrationId ||
    registrationId.length > REGISTRATION_ID_MAX ||
    !REGISTRATION_ID.test(registrationId)
  )
    return validationError(ctx, APP_DEVICE_INVALID);
  const deviceName = optionalTrimmed(ctx.body.deviceName, DEVICE_NAME_MAX);
  const appVersion = optionalTrimmed(ctx.body.appVersion);
  if (
    deviceName === undefined ||
    appVersion === undefined ||
    (appVersion !== null && appVersion.length > APP_VERSION_MAX)
  )
    return validationError(ctx, APP_DEVICE_INVALID);
  return { registrationId, deviceName, appVersion };
}

export const pushRoutes: MockRoute[] = [
  {
    method: 'GET',
    pattern: /^\/v1\/admin\/push\/public-key$/,
    auth: true,
    handle: () => {
      const store = getStore();
      return json({
        publicKey: store.pushEnabled ? MOCK_PUSH_PUBLIC_KEY : null,
        appPushEnabled: store.appPushEnabled,
      });
    },
  },
  {
    method: 'GET',
    pattern: /^\/v1\/admin\/push\/subscriptions$/,
    auth: true,
    handle: () => json({ items: getStore().pushDevices }),
  },
  {
    method: 'POST',
    pattern: /^\/v1\/admin\/push\/subscriptions$/,
    auth: true,
    handle: (ctx) => {
      const store = getStore();
      if (!store.pushEnabled)
        return apiError(ctx, 503, 'PUSH_001', DISABLED_MESSAGE);
      const endpoint = str(ctx.body.endpoint);
      const keys = ctx.body.keys as
        { p256dh?: unknown; auth?: unknown } | undefined;
      if (!endpoint || !str(keys?.p256dh) || !str(keys?.auth))
        return validationError(ctx, '알림 구독 정보가 올바르지 않습니다.');
      if (!PUSH_HOSTS.test(endpoint))
        return apiError(
          ctx,
          400,
          'PUSH_002',
          '지원하지 않는 브라우저 알림 주소입니다.'
        );
      const userAgent = str(ctx.body.userAgent)?.slice(0, 200) || null;
      const existing = store.pushDevices.find((d) => d.endpoint === endpoint);
      if (existing) {
        existing.userAgent = userAgent;
        return json(existing, 201);
      }
      const device = {
        id: randomUUID(),
        endpoint,
        userAgent,
        createdAt: new Date().toISOString(),
        lastSuccessAt: null,
      };
      store.pushDevices.push(device);
      return json(device, 201);
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/v1\/admin\/push\/subscriptions$/,
    auth: true,
    handle: (ctx) => {
      const endpoint = str(ctx.body.endpoint);
      if (!endpoint)
        return validationError(ctx, '알림 구독 정보가 올바르지 않습니다.');
      const store = getStore();
      store.pushDevices = store.pushDevices.filter(
        (d) => d.endpoint !== endpoint
      );
      return noContent();
    },
  },
  {
    method: 'GET',
    pattern: /^\/v1\/admin\/push\/app-devices$/,
    auth: true,
    handle: () => json({ items: getStore().appPushDevices }),
  },
  {
    method: 'POST',
    pattern: /^\/v1\/admin\/push\/app-devices$/,
    auth: true,
    handle: (ctx) => {
      const body = readAppDeviceBody(ctx, CREATE_FIELDS);
      if (body instanceof Response) return body;
      const store = getStore();
      if (!store.appPushEnabled)
        return apiError(ctx, 503, 'PUSH_001', DISABLED_MESSAGE);
      const now = new Date().toISOString();
      const existing = store.appPushDevices.find(
        (d) => d.registrationId === body.registrationId
      );
      if (existing) {
        existing.deviceName = body.deviceName;
        existing.appVersion = body.appVersion;
        existing.updatedAt = now;
        return json(existing);
      }
      const device = {
        id: randomUUID(),
        ...body,
        createdAt: now,
        updatedAt: now,
      };
      store.appPushDevices.push(device);
      return json(device);
    },
  },
  {
    method: 'DELETE',
    pattern: /^\/v1\/admin\/push\/app-devices$/,
    auth: true,
    handle: (ctx) => {
      const body = readAppDeviceBody(ctx, DELETE_FIELDS);
      if (body instanceof Response) return body;
      const store = getStore();
      store.appPushDevices = store.appPushDevices.filter(
        (d) => d.registrationId !== body.registrationId
      );
      return noContent();
    },
  },
  {
    method: 'POST',
    pattern: /^\/v1\/admin\/push\/test$/,
    auth: true,
    handle: (ctx) => {
      const store = getStore();
      if (!store.pushEnabled && !store.appPushEnabled)
        return apiError(ctx, 503, 'PUSH_001', DISABLED_MESSAGE);
      store.pushTestCalls += 1;
      const now = new Date().toISOString();
      const webDevices = store.pushEnabled ? store.pushDevices : [];
      for (const device of webDevices) device.lastSuccessAt = now;
      const appCount = store.appPushEnabled ? store.appPushDevices.length : 0;
      return json({
        sent: webDevices.length + appCount,
        removed: 0,
        failed: 0,
      });
    },
  },
  {
    // 목 전용 — 서버 VAPID 키 없음 흉내(resetMock 으로 다시 켜짐)
    method: 'POST',
    pattern: /^\/v1\/__mock\/push-disabled$/,
    auth: false,
    handle: () => {
      getStore().pushEnabled = false;
      return noContent();
    },
  },
  {
    // 목 전용 — 서버 FCM 설정 없음 흉내(resetMock 으로 다시 켜짐)
    method: 'POST',
    pattern: /^\/v1\/__mock\/app-push-disabled$/,
    auth: false,
    handle: () => {
      getStore().appPushEnabled = false;
      return noContent();
    },
  },
];
