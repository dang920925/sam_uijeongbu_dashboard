// ----------------------------------------------------------------------
// apk-push 연동(T-10, integration-developer) — 관리자 앱(WebView) 안 '예매·신청 알림' 카드를 실서버 + 실제 FCM 에 붙여 본다.
// 앱 WebView 는 UA 끝에 ` SAMAdmin/<버전>` 을 붙이고 1.2.0+ 는 window.samAdminPush 브리지를 넣는다(develop §4·§5) —
// 테스트 브라우저에는 앱이 없으므로 UA 는 test.use, 브리지는 addInitScript 대역(목 E2E push-app.spec.ts 와 같은 모양)이다.
// 대역이 돌려주는 FID 는 실행마다 다른 가짜 값(fixture-apkpush-<실행 id>)이라 실제 FCM 이 거절한다 → 서버가 그 행을 지운다(AC-4).
// 서버 상태가 둘이라 INT_SCENARIO 별도 실행에서만 돈다(기본 연동 실행에서 실제 FCM 을 부르지 않게).
//   INT_SCENARIO=apk-push     — 서버에 FCM_SERVICE_ACCOUNT_JSON 있음 · VAPID 없음(AC-5 "VAPID 없이 FCM 만 있어도 앱으로")
//   INT_SCENARIO=apk-push-off — 서버에 FCM 없음 · VAPID 있음(AC-5 "FCM 없으면 appPushEnabled=false, 앱 등록 503, 웹 그대로")
// 공유 DB(P-012) — 픽스처 관리자 계정의 fixture-apkpush- 기기만 만들고 지운다. 다른 관리자 기기는 세지 않는다.
// 수용 기준: AC-1 · AC-4 · AC-5 · AC-7.
// ----------------------------------------------------------------------
import { randomBytes } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

import {
  adminApi,
  adminToken,
  INT_API_BASE_URL,
} from '@/e2e-pw/integration/support/integration-api';

const SCENARIO = process.env.INT_SCENARIO;
const PREFIX = 'fixture-apkpush-';
const FID = `${PREFIX}${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
const DEVICE_NAME = 'fixture-apkpush Pixel 8';
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36';

interface AppDeviceItem {
  registrationId: string;
  deviceName: string | null;
  appVersion: string | null;
}

interface PublicKeyBody {
  publicKey: string | null;
  appPushEnabled: boolean;
}

/** 앱 브리지 대역 — enable 은 권한 허용으로 답하고 가짜 FID 를 돌려준다(develop §4 메시지 모양) */
async function fakeAppBridge(page: Page) {
  await page.addInitScript(
    ({ fid, deviceName }) => {
      type Listener = (event: { data: unknown }) => void;
      const listeners = new Set<Listener>();
      const state = {
        permission: 'prompt',
        enabled: false,
        registrationId: fid,
        appVersion: '1.2.0',
        deviceName,
      };
      (window as unknown as { samAdminPush: unknown }).samAdminPush = {
        postMessage: (message: string) => {
          const { type } = JSON.parse(message) as { type: string };
          if (type === 'enable') {
            state.permission = 'granted';
            state.enabled = true;
          }
          if (type === 'disable') state.enabled = false;
          const reply = JSON.stringify({ type: 'state', ...state });
          setTimeout(() => {
            for (const listener of [...listeners]) listener({ data: reply });
          }, 50);
        },
        addEventListener: (_type: string, listener: Listener) =>
          listeners.add(listener),
        removeEventListener: (_type: string, listener: Listener) =>
          listeners.delete(listener),
      };
    },
    { fid: FID, deviceName: DEVICE_NAME }
  );
}

function card(page: Page) {
  return page.getByRole('region', { name: '예매·신청 알림' });
}

function appToggle(page: Page) {
  return card(page).getByRole('switch', {
    name: '이 앱에서 예매·신청 알림 받기',
  });
}

async function myFixtureDevices(): Promise<AppDeviceItem[]> {
  const list = await adminApi<{ items: AppDeviceItem[] }>(
    'GET',
    '/admin/push/app-devices'
  );
  return list.items.filter((item) => item.registrationId.startsWith(PREFIX));
}

/** 픽스처 관리자의 fixture-apkpush- 기기만 해지한다(DELETE 는 내 계정 범위 — 다른 관리자 기기는 못 지움) */
async function removeMyFixtureDevices(): Promise<void> {
  for (const item of await myFixtureDevices()) {
    await adminApi('DELETE', '/admin/push/app-devices', {
      registrationId: item.registrationId,
    });
  }
}

test.describe('FCM 이 켜진 실서버(VAPID 없음)', () => {
  test.skip(SCENARIO !== 'apk-push', 'INT_SCENARIO=apk-push 실행 전용');

  test.beforeEach(removeMyFixtureDevices);
  test.afterEach(removeMyFixtureDevices);

  test.describe('관리자 앱 1.2.0(브리지 있음)', () => {
    test.use({ userAgent: `${ANDROID_UA} SAMAdmin/1.2.0` });

    test('켜면 실서버 목록에 1행 → 시험 알림을 실제 FCM 이 거절해 removed 1 이고 그 행이 지워진다(AC-1·AC-4·AC-5)', async ({
      page,
    }) => {
      // Arrange — 서버는 앱 알림만 켜져 있다(VAPID 없이 FCM 만)
      const publicKey = await adminApi<PublicKeyBody>(
        'GET',
        '/admin/push/public-key'
      );
      expect(publicKey).toEqual({ publicKey: null, appPushEnabled: true });
      await fakeAppBridge(page);
      await page.goto('/account');
      await expect(appToggle(page)).toBeEnabled();
      await expect(appToggle(page)).not.toBeChecked();

      // Act — 켜기
      const registered = page.waitForResponse(
        (response) =>
          response.url().endsWith('/admin/push/app-devices') &&
          response.request().method() === 'POST'
      );
      await appToggle(page).click();

      // Assert — POST 200 · 화면 '이 기기' 1행 · 실서버 목록 1행
      expect((await registered).status()).toBe(200);
      await expect(
        page.getByText('이 기기에서 예매·신청 알림을 받습니다.')
      ).toBeVisible();
      await expect(appToggle(page)).toBeChecked();
      const row = card(page)
        .getByRole('listitem')
        .filter({ hasText: `SAM 의정부 관리 앱 · ${DEVICE_NAME}` });
      await expect(row).toHaveCount(1);
      await expect(row.getByText('이 기기', { exact: true })).toBeVisible();
      expect(await myFixtureDevices()).toEqual([
        expect.objectContaining({
          registrationId: FID,
          deviceName: DEVICE_NAME,
          appVersion: '1.2.0',
        }),
      ]);

      // Act — 시험 알림(웹 구독 없음 + 가짜 FID 1대 → 실제 FCM 호출)
      const tested = page.waitForResponse(
        (response) =>
          response.url().endsWith('/admin/push/test') &&
          response.request().method() === 'POST'
      );
      await card(page)
        .getByRole('button', { name: '시험 알림 보내기' })
        .click();

      // Assert — 실제 FCM 이 가짜 FID 를 거절(installation-id-not-registered) → 지움 1 · 보냄 0
      const testResponse = await tested;
      expect(testResponse.status()).toBe(200);
      expect(await testResponse.json()).toEqual({
        sent: 0,
        removed: 1,
        failed: 0,
      });
      await expect(
        page.getByText('알림을 받을 기기가 없습니다.')
      ).toBeVisible();
      await expect(row).toHaveCount(0);
      await expect(appToggle(page)).not.toBeChecked();
      expect(await myFixtureDevices()).toEqual([]);
    });
  });

  test.describe('관리자 앱 1.1.0(브리지 없음)', () => {
    test.use({ userAgent: `${ANDROID_UA} SAMAdmin/1.1.0` });

    test('스위치를 잠그고 1.2.0 업데이트 안내를 접근 설명으로 잇는다(AC-7)', async ({
      page,
    }) => {
      // Act
      await page.goto('/account');
      // Assert
      const alert = card(page).getByRole('alert');
      await expect(alert).toHaveText(
        '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.'
      );
      await expect(appToggle(page)).toBeDisabled();
      await expect(appToggle(page)).toHaveAccessibleDescription(
        '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.'
      );
      expect(await myFixtureDevices()).toEqual([]);
    });
  });

  test('브라우저로 열면 기존 동작 그대로 — VAPID 가 없으니 서버 꺼짐 문구다(AC-7)', async ({
    page,
  }) => {
    await page.goto('/account');

    await expect(card(page).getByRole('alert')).toHaveText(
      '이 서버에서는 알림 기능이 꺼져 있습니다.'
    );
    await expect(appToggle(page)).toHaveCount(0);
    await expect(
      card(page).getByRole('switch', {
        name: '이 기기에서 예매·신청 알림 받기',
      })
    ).toBeDisabled();
  });
});

test.describe('FCM 없이 띄운 실서버(VAPID 있음)', () => {
  test.skip(SCENARIO !== 'apk-push-off', 'INT_SCENARIO=apk-push-off 실행 전용');

  test('appPushEnabled=false 이고 앱 등록은 503 PUSH_001, 웹 푸시 공개키는 그대로다(AC-5)', async () => {
    // Act
    const publicKey = await adminApi<PublicKeyBody>(
      'GET',
      '/admin/push/public-key'
    );
    const response = await fetch(
      `${INT_API_BASE_URL}/api/v1/admin/push/app-devices`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${await adminToken()}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          registrationId: FID,
          deviceName: DEVICE_NAME,
          appVersion: '1.2.0',
        }),
      }
    );
    // Assert
    expect(publicKey.appPushEnabled).toBe(false);
    expect(publicKey.publicKey).toEqual(expect.any(String));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: 'PUSH_001' });
    expect(await myFixtureDevices()).toEqual([]);
  });

  test.describe('관리자 앱 1.2.0(브리지 있음)', () => {
    test.use({ userAgent: `${ANDROID_UA} SAMAdmin/1.2.0` });

    test('카드는 서버 꺼짐 문구로 스위치를 잠근다(AC-7)', async ({ page }) => {
      await fakeAppBridge(page);
      await page.goto('/account');

      await expect(card(page).getByRole('alert')).toHaveText(
        '이 서버에서는 알림 기능이 꺼져 있습니다.'
      );
      await expect(appToggle(page)).toBeDisabled();
      await expect(appToggle(page)).toHaveAccessibleDescription(
        '이 서버에서는 알림 기능이 꺼져 있습니다.'
      );
    });
  });

  test.describe('브라우저(아직 알림을 묻지 않음)', () => {
    test('웹 푸시 카드는 그대로 켤 수 있다(AC-5·AC-7)', async ({ page }) => {
      // 테스트 브라우저에는 푸시 서비스가 없어 권한·구독 조회만 흉내 낸다(목 E2E push.spec.ts 와 같은 방식)
      await page.addInitScript(() => {
        Object.defineProperty(Notification, 'permission', {
          get: () => 'default',
        });
        PushManager.prototype.getSubscription = () => Promise.resolve(null);
      });
      await page.goto('/account');

      await expect(
        card(page).getByRole('switch', {
          name: '이 기기에서 예매·신청 알림 받기',
        })
      ).toBeEnabled();
      await expect(card(page)).not.toContainText(
        '이 서버에서는 알림 기능이 꺼져 있습니다.'
      );
      await expect(appToggle(page)).toHaveCount(0);
    });
  });
});
