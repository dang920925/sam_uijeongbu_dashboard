// @vitest-environment node
// 목 관리자 앱 기기(apk-push develop §2) — 화면·목 E2E(T-7)가 기대는 목 동작과 서버 검증 순서(PT-006)를 확인한다.
import { handleMockRequest } from '@/src/_mock/backend/mock-router';
import { getStore, resetStoreData } from '@/src/_mock/backend/mock-store';
import type { AppPushDeviceResponse } from '@/src/types/push';

const TOKEN = 'spec-token';
const APP_DEVICES = '/v1/admin/push/app-devices';
const FID = 'fixture-fid_1:abc';
const INVALID = '앱 알림 기기 정보가 올바르지 않습니다.';

async function call<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
  token: string | null = TOKEN
): Promise<{ status: number; body: T }> {
  const res = await handleMockRequest({
    method,
    path,
    search: '',
    token,
    contentType: body === undefined ? null : 'application/json',
    body:
      body === undefined
        ? null
        : (new TextEncoder().encode(JSON.stringify(body))
            .buffer as ArrayBuffer),
    visitorIp: null,
    bffPath: path,
  });
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : {}) as T };
}

async function listAppDevices(): Promise<AppPushDeviceResponse[]> {
  const res = await call<{ items: AppPushDeviceResponse[] }>(
    'GET',
    APP_DEVICES
  );
  return res.body.items;
}

describe('목 관리자 앱 기기(apk-push)', () => {
  beforeEach(() => {
    resetStoreData();
    const store = getStore();
    store.sessions.set(TOKEN, Date.now() + 60_000);
    store.sessionVersions.set(TOKEN, 0);
  });

  it('공개키 응답에 appPushEnabled 가 있고 __mock/app-push-disabled 로 꺼진다', async () => {
    // Arrange · Act
    const before = await call('GET', '/v1/admin/push/public-key');
    await call('POST', '/v1/__mock/app-push-disabled', undefined, null);
    const after = await call('GET', '/v1/admin/push/public-key');
    // Assert
    expect(before.body.appPushEnabled).toBe(true);
    expect(after.body.appPushEnabled).toBe(false);
    expect(after.body.publicKey).toEqual(expect.any(String));
  });

  it('등록은 200 이고 목록에 1행, 같은 FID 로 다시 등록하면 행을 늘리지 않고 갱신한다', async () => {
    // Arrange · Act
    const first = await call<AppPushDeviceResponse>('POST', APP_DEVICES, {
      registrationId: FID,
      deviceName: '  fixture-폰  ',
      appVersion: '1.2.0',
    });
    const again = await call<AppPushDeviceResponse>('POST', APP_DEVICES, {
      registrationId: FID,
      deviceName: 'fixture-새 이름',
    });
    // Assert
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      registrationId: FID,
      deviceName: 'fixture-폰',
      appVersion: '1.2.0',
    });
    expect(again.status).toBe(200);
    expect(again.body.id).toBe(first.body.id);
    const items = await listAppDevices();
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      deviceName: 'fixture-새 이름',
      appVersion: null,
    });
  });

  it('기기 이름은 200자로 자르고 빈 값은 null 로 둔다', async () => {
    // Arrange · Act
    const res = await call<AppPushDeviceResponse>('POST', APP_DEVICES, {
      registrationId: FID,
      deviceName: 'n'.repeat(250),
      appVersion: '  ',
    });
    // Assert
    expect(res.body.deviceName).toBe('n'.repeat(200));
    expect(res.body.appVersion).toBeNull();
  });

  it.each([
    ['registrationId 없음', { deviceName: 'x' }],
    ['빈 registrationId', { registrationId: '' }],
    ['허용 밖 문자', { registrationId: 'fixture fid' }],
    ['512자 초과', { registrationId: 'a'.repeat(513) }],
    ['문자열 아닌 기기 이름', { registrationId: FID, deviceName: 3 }],
    ['20자 넘는 앱 버전', { registrationId: FID, appVersion: 'v'.repeat(21) }],
  ])('형식이 틀리면(%s) 400 COMMON_001 이다', async (_label, body) => {
    // Arrange · Act
    const res = await call('POST', APP_DEVICES, body);
    // Assert
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'COMMON_001', message: INVALID });
    expect(await listAppDevices()).toHaveLength(0);
  });

  it('허용 밖 항목은 필드 검사보다 먼저 그 이름으로 400 이다', async () => {
    // Arrange · Act — 잘못된 FID + 허용 밖 항목
    const res = await call('POST', APP_DEVICES, {
      registrationId: '',
      endpoint: 'https://x',
    });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('endpoint 는 허용되지 않은 항목입니다.');
  });

  it('검사 순서는 서버와 같다 — 인증 401 → 형식 400 → FCM 꺼짐 503', async () => {
    // Arrange
    await call('POST', '/v1/__mock/app-push-disabled', undefined, null);
    // Act
    const noAuth = await call(
      'POST',
      APP_DEVICES,
      { registrationId: '' },
      null
    );
    const badBody = await call('POST', APP_DEVICES, { registrationId: '' });
    const disabled = await call('POST', APP_DEVICES, { registrationId: FID });
    // Assert
    expect([noAuth.status, noAuth.body.code]).toEqual([401, 'AUTH_003']);
    expect([badBody.status, badBody.body.code]).toEqual([400, 'COMMON_001']);
    expect([disabled.status, disabled.body.code]).toEqual([503, 'PUSH_001']);
    expect(await listAppDevices()).toHaveLength(0);
  });

  it('해지는 204 로 그 기기만 지우고, 없어도 204, 형식이 틀리면 400 이다', async () => {
    // Arrange
    await call('POST', APP_DEVICES, { registrationId: FID });
    await call('POST', APP_DEVICES, { registrationId: 'fixture-fid-2' });
    // Act
    const removed = await call('DELETE', APP_DEVICES, { registrationId: FID });
    const missing = await call('DELETE', APP_DEVICES, { registrationId: FID });
    const invalid = await call('DELETE', APP_DEVICES, {
      registrationId: FID,
      deviceName: 'x',
    });
    // Assert
    expect(removed.status).toBe(204);
    expect(missing.status).toBe(204);
    expect(invalid.status).toBe(400);
    expect((await listAppDevices()).map((d) => d.registrationId)).toEqual([
      'fixture-fid-2',
    ]);
  });

  it('FCM 이 꺼져도 해지·목록은 된다', async () => {
    // Arrange
    await call('POST', APP_DEVICES, { registrationId: FID });
    await call('POST', '/v1/__mock/app-push-disabled', undefined, null);
    // Act
    const removed = await call('DELETE', APP_DEVICES, { registrationId: FID });
    // Assert
    expect(removed.status).toBe(204);
    expect(await listAppDevices()).toHaveLength(0);
  });

  it('시험 알림은 웹+앱 기기 합계이고, 둘 다 꺼졌을 때만 503 이다', async () => {
    // Arrange
    await call('POST', APP_DEVICES, { registrationId: FID });
    getStore().pushDevices.push({
      id: 'w1',
      endpoint: 'https://fcm.googleapis.com/fcm/send/fixture-1',
      userAgent: null,
      createdAt: new Date().toISOString(),
      lastSuccessAt: null,
    });
    // Act
    const both = await call('POST', '/v1/admin/push/test');
    await call('POST', '/v1/__mock/push-disabled', undefined, null);
    const appOnly = await call('POST', '/v1/admin/push/test');
    await call('POST', '/v1/__mock/app-push-disabled', undefined, null);
    const none = await call('POST', '/v1/admin/push/test');
    // Assert
    expect(both.body).toEqual({ sent: 2, removed: 0, failed: 0 });
    expect(appOnly.body).toEqual({ sent: 1, removed: 0, failed: 0 });
    expect([none.status, none.body.code]).toEqual([503, 'PUSH_001']);
  });
});
