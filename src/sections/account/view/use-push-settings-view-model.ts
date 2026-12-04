'use client';

// ----------------------------------------------------------------------
// SCR-D15 '예매·신청 알림' ViewModel(U37 — develop §21, design §16). JSX 없음.
// - 브라우저 상태(지원·권한·지금 구독 endpoint)는 마운트 뒤에 읽는다(서버 렌더와 어긋나지 않게).
// - 토글 = 내 기기 목록에 이 브라우저 endpoint 가 있는가. 켜기: 권한 요청 → 구독 → 서버 등록. 끄기: 구독 해지 → 서버 삭제(PU-7).
// - 기기 삭제: 이 기기면 토글 끄기와 같고, 다른 기기면 서버에서만 지운다(그 기기는 다음 발송부터 받지 않음).
// - 시험 알림: 이 계정 기기 전체 → "n대" 또는 "기기 없음".
// (apk-push SCR-AP1 · develop §5 · plan §2) 관리자 앱 안이면 토글이 앱 갈래로 동작한다.
// - 토글 = 앱 기기 목록에 이 폰의 registrationId 가 있는가.
// - 켜기: 브리지 enable(13+ 권한 대화상자) → 허용이고 FID 가 있으면 POST app-devices → ENABLED. 허용이 아니면 권한 안내.
//   FID 없음·등록 실패면 앱도 다시 끈다(앱만 '켜짐'으로 남아 로그인 때 몰래 재등록되지 않게 — J-AP4).
// - 끄기: DELETE app-devices → 브리지 disable → DISABLED.
// - 목록 = 웹 구독 + 앱 기기(등록 시각 순), 이 폰의 앱 기기에 '이 기기'. 브라우저에서도 같은 합친 목록이다.
// ----------------------------------------------------------------------
import { useEffect, useMemo, useState } from 'react';

import {
  toAppPushDevice,
  toAppPushDeviceRequest,
  toPushDevice,
  toPushSubscribeRequest,
} from '@/src/api/push-mapper';
import {
  useAppPushDevices,
  useDeleteAppPushDevice,
  useDeletePushDevice,
  usePushDevices,
  usePushPublicKey,
  useRegisterAppPushDevice,
  useRegisterPushDevice,
  useSendTestPush,
} from '@/src/api/push-queries';
import { useAppSnackbar } from '@/src/hooks/use-app-snackbar';
import { ApiError } from '@/src/lib/api-client';
import { disableAppPush, enableAppPush } from '@/src/lib/admin-app-push';
import {
  PushPermissionError,
  readCurrentPushEndpoint,
  readPushPermission,
  subscribeThisBrowser,
  unsubscribeThisBrowser,
  type PushPermission,
} from '@/src/lib/web-push-browser';
import {
  mergePushDevices,
  type PushCardDevice,
} from '@/src/sections/account/utils/merge-push-devices';
import { toPushCardStatus } from '@/src/sections/account/utils/push-card-status';
import { useAdminAppPush } from '@/src/sections/account/view/use-admin-app-push';
import { MSG_D15_PUSH } from '@/src/shared/messages/d15-push';
import { toApiErrorMessage } from '@/src/utils/api-error-message';

export function usePushSettingsViewModel() {
  const publicKeyQuery = usePushPublicKey();
  const devicesQuery = usePushDevices();
  const appDevicesQuery = useAppPushDevices();
  const register = useRegisterPushDevice();
  const remove = useDeletePushDevice();
  const registerApp = useRegisterAppPushDevice();
  const removeApp = useDeleteAppPushDevice();
  const test = useSendTestPush();
  const snackbar = useAppSnackbar();
  const { appKind, appState, setAppState } = useAdminAppPush();
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    let alive = true;
    const current = readPushPermission();
    const endpoint =
      current === 'unsupported'
        ? Promise.resolve(null)
        : readCurrentPushEndpoint().catch(() => null);
    void endpoint.then((value) => {
      if (!alive) return;
      setPermission(current);
      setCurrentEndpoint(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  const isApp = appKind === 'outdated' || appKind === 'bridge';
  const registrationId = appState?.registrationId ?? null;
  const publicKey = publicKeyQuery.data?.publicKey ?? null;
  const devices: PushCardDevice[] = useMemo(
    () =>
      mergePushDevices(
        (devicesQuery.data?.items ?? []).map((item) =>
          toPushDevice(item, currentEndpoint)
        ),
        (appDevicesQuery.data?.items ?? []).map((item) =>
          toAppPushDevice(item, registrationId)
        )
      ),
    [devicesQuery.data, appDevicesQuery.data, currentEndpoint, registrationId]
  );
  const status = toPushCardStatus({
    isLoading:
      publicKeyQuery.isPending ||
      devicesQuery.isPending ||
      appDevicesQuery.isPending,
    isError:
      publicKeyQuery.isError || devicesQuery.isError || appDevicesQuery.isError,
    publicKey,
    permission,
    appKind,
    appPushEnabled: publicKeyQuery.data?.appPushEnabled,
    appPermission: appState?.permission ?? null,
  });
  const isBusy =
    isWorking ||
    register.isPending ||
    remove.isPending ||
    registerApp.isPending ||
    removeApp.isPending ||
    test.isPending;

  const showError = (error: unknown) => {
    if (error instanceof PushPermissionError) {
      setPermission(readPushPermission());
      snackbar.error(MSG_D15_PUSH.PERMISSION_DENIED);
      return;
    }
    snackbar.error(
      error instanceof ApiError
        ? toApiErrorMessage(error)
        : MSG_D15_PUSH.SUBSCRIBE_FAILED
    );
  };

  const turnOn = async () => {
    if (!publicKey) return;
    const subscription = await subscribeThisBrowser(publicKey);
    setPermission(readPushPermission());
    const body = toPushSubscribeRequest(subscription, navigator.userAgent);
    if (!body) throw new Error('push-subscription-without-keys');
    await register.mutateAsync(body);
    setCurrentEndpoint(body.endpoint);
    snackbar.success(MSG_D15_PUSH.ENABLED);
  };

  const turnOff = async () => {
    const endpoint = (await unsubscribeThisBrowser()) ?? currentEndpoint;
    if (endpoint) await remove.mutateAsync(endpoint);
    setCurrentEndpoint(null);
    snackbar.success(MSG_D15_PUSH.DISABLED);
  };

  const turnOnApp = async () => {
    const state = await enableAppPush();
    setAppState(state);
    if (state.permission !== 'granted') {
      snackbar.error(MSG_D15_PUSH.APP_DENIED);
      return;
    }
    try {
      const body = toAppPushDeviceRequest(state);
      if (!body) throw new Error('app-push-without-fid'); // 권한은 허용, FID 없음
      await registerApp.mutateAsync(body);
    } catch (error: unknown) {
      const rolledBack = await disableAppPush().catch(() => null);
      if (rolledBack) setAppState(rolledBack);
      throw error;
    }
    snackbar.success(MSG_D15_PUSH.ENABLED);
  };

  const turnOffApp = async () => {
    if (registrationId) await removeApp.mutateAsync(registrationId);
    setAppState(await disableAppPush());
    snackbar.success(MSG_D15_PUSH.DISABLED);
  };

  const run = async (task: () => Promise<void>) => {
    setIsWorking(true);
    try {
      await task();
    } catch (error: unknown) {
      showError(error);
    } finally {
      setIsWorking(false);
    }
  };

  const onToggle = (checked: boolean) => {
    if (isApp) void run(checked ? turnOnApp : turnOffApp);
    else void run(checked ? turnOn : turnOff);
  };

  const onDeleteDevice = (device: PushCardDevice) =>
    void run(async () => {
      if (device.isCurrent)
        return device.kind === 'app' ? turnOffApp() : turnOff();
      if (device.kind === 'app')
        await removeApp.mutateAsync(device.registrationId);
      else await remove.mutateAsync(device.endpoint);
      snackbar.success(MSG_D15_PUSH.DEVICE_DELETED);
    });

  const onSendTest = () =>
    void run(async () => {
      const result = await test.mutateAsync();
      if (result.sent > 0)
        snackbar.success(MSG_D15_PUSH.TEST_SENT(result.sent));
      else snackbar.error(MSG_D15_PUSH.TEST_NONE);
    });

  const onRetry = () => {
    void publicKeyQuery.refetch();
    void devicesQuery.refetch();
    void appDevicesQuery.refetch();
  };

  return {
    status,
    isApp,
    enabled: devices.some(
      (device) => device.isCurrent && (device.kind === 'app') === isApp
    ),
    devices,
    isBusy,
    loadErrorMessage: toApiErrorMessage(
      publicKeyQuery.error ?? devicesQuery.error ?? appDevicesQuery.error
    ),
    onToggle,
    onDeleteDevice,
    onSendTest,
    onRetry,
  };
}

export type PushSettingsViewModel = ReturnType<typeof usePushSettingsViewModel>;
