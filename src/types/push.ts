// ----------------------------------------------------------------------
// 새 예매 푸시(U37) 계약 — develop §21 `/admin/push/*`(서버 dto 와 같은 모양, server test/contract/push.contract.ts).
// 관리자 앱 기기(apk-push develop §2) — `/admin/push/app-devices` · public-key 의 appPushEnabled.
// ----------------------------------------------------------------------

/** GET /admin/push/public-key — 웹 푸시가 꺼져 있으면 publicKey null, 앱 알림(FCM)이 꺼져 있으면 appPushEnabled false */
export interface PushPublicKeyResponse {
  publicKey: string | null;
  appPushEnabled: boolean;
}

/** 관리자 기기 1개(키는 내려오지 않는다) */
export interface PushDeviceResponse {
  id: string;
  endpoint: string;
  userAgent: string | null;
  createdAt: string;
  lastSuccessAt: string | null;
}

/** GET /admin/push/subscriptions — 이 계정 기기(등록 순) */
export interface PushDeviceListResponse {
  items: PushDeviceResponse[];
}

/** POST /admin/push/subscriptions — 같은 endpoint 면 서버가 갱신 */
export interface PushSubscribeRequest {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string | null;
}

/** DELETE /admin/push/subscriptions */
export interface PushUnsubscribeRequest {
  endpoint: string;
}

/** POST /admin/push/test */
export interface PushTestResponse {
  sent: number;
  removed: number;
  failed: number;
}

/** 관리자 앱 기기 1개(apk-push develop §2 AppPushDevice — 내 계정 것만 내려온다) */
export interface AppPushDeviceResponse {
  id: string;
  /** 앱의 Firebase Installation ID — "이 기기" 판별·해지에 쓴다 */
  registrationId: string;
  deviceName: string | null;
  appVersion: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /admin/push/app-devices — 이 계정 앱 기기(등록 순) */
export interface AppPushDeviceListResponse {
  items: AppPushDeviceResponse[];
}

/** POST /admin/push/app-devices — 같은 registrationId 면 서버가 갱신(200) */
export interface AppPushDeviceRegisterRequest {
  registrationId: string;
  deviceName?: string | null;
  appVersion?: string | null;
}

/** DELETE /admin/push/app-devices — 내 계정의 그 기기만(없어도 204) */
export interface AppPushDeviceDeleteRequest {
  registrationId: string;
}
