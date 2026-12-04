// ----------------------------------------------------------------------
// apk-push SCR-AP1 — 관리자 앱(WebView) 안의 '예매·신청 알림' 카드(목 백엔드).
// 앱 WebView 는 User-Agent 끝에 ` SAMAdmin/<버전>` 을 붙이고, 1.2.0+ 앱은 대시보드 출처에만 window.samAdminPush 브리지를
// 넣는다(develop §4·§5). 테스트 브라우저에는 앱이 없으므로 UA 는 test.use 로, 브리지는 addInitScript 대역으로 흉내 낸다 —
// 대역은 develop §4 메시지 모양(페이지 → 앱 {"type":…}, 앱 → 페이지 state JSON 문자열)을 그대로 따른다.
// 수용 기준: AC-1(켜면 POST 200·목록 1행, 끄면 행 없음) · AC-7(구버전 = 업데이트 안내·스위치 비활성, 권한 거부 = 폰 설정 안내,
// 서버 꺼짐 = 기존 문구). 브라우저 = 기존 동작은 e2e-pw/push.spec.ts 가 그대로 지킨다.
// ----------------------------------------------------------------------
import { expect, test, type Page } from '@playwright/test';

import { adminApi, resetMock } from '@/e2e-pw/support/mock-api';

const PREFIX = 'fixture-apkpush-';
const FID = `${PREFIX}fid_1:this-phone`;
const OTHER_FID = `${PREFIX}fid_2:other-phone`;
const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36';
const APP_TOGGLE = '이 앱에서 예매·신청 알림 받기';

interface AppDeviceItem {
  registrationId: string;
  deviceName: string | null;
  appVersion: string | null;
}

/** 앱 브리지 대역 — nextPermission 은 enable(권한 대화상자)에 돌려줄 값. 받은 요청 종류를 window.__appPushCalls 에 남긴다 */
async function fakeAppBridge(
  page: Page,
  nextPermission: 'granted' | 'denied',
  initialPermission: 'granted' | 'denied' | 'prompt' = 'prompt'
) {
  await page.addInitScript(
    ({ fid, next, initial }) => {
      type Listener = (event: { data: unknown }) => void;
      const listeners = new Set<Listener>();
      const calls: string[] = [];
      const state = {
        permission: initial,
        enabled: false,
        registrationId: fid,
        appVersion: '1.2.0',
        deviceName: 'fixture-Pixel 8',
      };
      (window as unknown as { __appPushCalls: string[] }).__appPushCalls =
        calls;
      (window as unknown as { samAdminPush: unknown }).samAdminPush = {
        postMessage: (message: string) => {
          const { type } = JSON.parse(message) as { type: string };
          calls.push(type);
          if (type === 'enable') {
            state.permission = next;
            state.enabled = next === 'granted';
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
    { fid: FID, next: nextPermission, initial: initialPermission }
  );
}

function appCalls(page: Page): Promise<string[]> {
  return page.evaluate(
    () => (window as unknown as { __appPushCalls: string[] }).__appPushCalls
  );
}

function card(page: Page) {
  return page.getByRole('region', { name: '예매·신청 알림' });
}

function appToggle(page: Page) {
  return card(page).getByRole('switch', { name: APP_TOGGLE });
}

async function listAppDevices(
  request: Parameters<typeof adminApi>[0]
): Promise<AppDeviceItem[]> {
  const list = await adminApi<{ items: AppDeviceItem[] }>(
    request,
    'GET',
    '/admin/push/app-devices'
  );
  return list.items;
}

test.beforeEach(async ({ request }) => {
  await resetMock(request);
});

test.describe('관리자 앱 1.2.0(브리지 있음)', () => {
  test.use({ userAgent: `${ANDROID_UA} SAMAdmin/1.2.0` });

  test('켜면 이 앱 기기가 등록되어 목록에 이 기기로 보이고, 끄면 그 행이 사라진다(AC-1)', async ({
    page,
    request,
  }) => {
    // Arrange
    await fakeAppBridge(page, 'granted');
    await page.goto('/account');
    await expect(appToggle(page)).toBeEnabled();
    await expect(appToggle(page)).not.toBeChecked();
    await expect(card(page)).toContainText(
      '알림을 누르면 이 앱에서 해당 화면이 열려요.'
    );
    await expect(card(page)).not.toContainText('iPhone 은 iOS 16.4');
    // Act — 켜기
    const registered = page.waitForResponse(
      (response) =>
        response.url().endsWith('/admin/push/app-devices') &&
        response.request().method() === 'POST'
    );
    await appToggle(page).click();
    // Assert
    expect((await registered).status()).toBe(200);
    await expect(
      page.getByText('이 기기에서 예매·신청 알림을 받습니다.')
    ).toBeVisible();
    await expect(appToggle(page)).toBeChecked();
    const row = card(page)
      .getByRole('listitem')
      .filter({ hasText: 'SAM 의정부 관리 앱 · fixture-Pixel 8' });
    await expect(row).toHaveCount(1);
    await expect(row.getByText('이 기기', { exact: true })).toBeVisible();
    expect(await listAppDevices(request)).toEqual([
      expect.objectContaining({
        registrationId: FID,
        deviceName: 'fixture-Pixel 8',
        appVersion: '1.2.0',
      }),
    ]);
    expect(await appCalls(page)).toContain('enable');

    // Act — 시험 알림(웹 + 앱 합계)
    await card(page).getByRole('button', { name: '시험 알림 보내기' }).click();
    await expect(page.getByText('시험 알림을 보냈습니다. (1대)')).toBeVisible();

    // Act — 끄기
    const removed = page.waitForResponse(
      (response) =>
        response.url().endsWith('/admin/push/app-devices') &&
        response.request().method() === 'DELETE'
    );
    await appToggle(page).click();
    // Assert
    expect((await removed).status()).toBe(204);
    await expect(
      page.getByText('이 기기의 예매·신청 알림을 껐습니다.')
    ).toBeVisible();
    await expect(appToggle(page)).not.toBeChecked();
    await expect(card(page)).toContainText('아직 알림을 받는 기기가 없습니다.');
    expect(await listAppDevices(request)).toEqual([]);
    expect(await appCalls(page)).toContain('disable');
  });

  test('끄면 내 이 폰만 지우고 다른 앱 기기는 남는다(AC-1)', async ({
    page,
    request,
  }) => {
    // Arrange — 같은 계정의 다른 폰 1대 + 이 폰
    await adminApi(request, 'POST', '/admin/push/app-devices', {
      registrationId: OTHER_FID,
      deviceName: 'fixture-다른 폰',
      appVersion: '1.2.0',
    });
    await fakeAppBridge(page, 'granted');
    await page.goto('/account');
    await appToggle(page).click();
    await expect(appToggle(page)).toBeChecked();
    // Act
    await appToggle(page).click();
    // Assert
    await expect(appToggle(page)).not.toBeChecked();
    await expect(card(page)).toContainText(
      'SAM 의정부 관리 앱 · fixture-다른 폰'
    );
    expect(
      (await listAppDevices(request)).map((d) => d.registrationId)
    ).toEqual([OTHER_FID]);
  });

  test('권한 대화상자에서 거부하면 폰 설정 안내를 보이고 등록하지 않는다(AC-7)', async ({
    page,
    request,
  }) => {
    // Arrange
    await fakeAppBridge(page, 'denied');
    await page.goto('/account');
    // Act
    await appToggle(page).click();
    // Assert
    const alert = card(page).getByRole('alert');
    await expect(alert).toHaveText(
      '폰 설정 → 애플리케이션 → SAM 의정부 관리 → 알림을 켜 주세요.'
    );
    await expect(appToggle(page)).toBeDisabled();
    await expect(appToggle(page)).toHaveAccessibleDescription(
      '폰 설정 → 애플리케이션 → SAM 의정부 관리 → 알림을 켜 주세요.'
    );
    expect(await listAppDevices(request)).toEqual([]);
  });

  test('이미 권한이 거부된 앱으로 열면 처음부터 폰 설정 안내와 비활성 스위치다(AC-7)', async ({
    page,
  }) => {
    await fakeAppBridge(page, 'denied', 'denied');
    await page.goto('/account');

    await expect(card(page).getByRole('alert')).toHaveText(
      '폰 설정 → 애플리케이션 → SAM 의정부 관리 → 알림을 켜 주세요.'
    );
    await expect(appToggle(page)).toBeDisabled();
  });

  test('서버에서 앱 알림(FCM)이 꺼져 있으면 기존 서버 꺼짐 문구로 잠근다(AC-7)', async ({
    page,
    request,
  }) => {
    await request.post('/api/backend/v1/__mock/app-push-disabled');
    await fakeAppBridge(page, 'granted');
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

test.describe('관리자 앱 1.1.0(브리지 없음)', () => {
  test.use({ userAgent: `${ANDROID_UA} SAMAdmin/1.1.0` });

  test('스위치를 잠그고 1.2.0 업데이트 안내를 접근 설명으로 잇는다(AC-7)', async ({
    page,
    request,
  }) => {
    // Act
    await page.goto('/account');
    // Assert
    await expect(appToggle(page)).toBeDisabled();
    const alert = card(page).getByRole('alert');
    await expect(alert).toHaveText(
      '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.'
    );
    await expect(appToggle(page)).toHaveAccessibleDescription(
      '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.'
    );
    await expect(appToggle(page)).toHaveAttribute(
      'aria-describedby',
      (await alert.getAttribute('id')) ?? 'missing-id'
    );
    expect(await listAppDevices(request)).toEqual([]);
  });
});
