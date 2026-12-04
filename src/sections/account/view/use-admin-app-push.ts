'use client';

// ----------------------------------------------------------------------
// (apk-push SCR-AP1) 알림 카드가 쓰는 관리자 앱 상태 — 앱 판별과 앱이 알려 준 알림 상태. JSX 없음.
// - 판별·상태는 마운트 뒤에 읽는다(서버 렌더와 어긋나지 않게). 브리지는 src/lib/admin-app-push 로만 만진다.
// - 브리지 있는 앱(1.2.0+)만 상태를 묻는다. 앱이 제때 답하지 않으면(5초) '아직 안 물음'·꺼짐으로 보고 카드를 연다 —
//   켜기를 누르면 다시 묻고, 그때도 답이 없으면 실패 스낵바가 뜬다.
// ----------------------------------------------------------------------
import { useEffect, useState } from 'react';

import {
  detectAdminApp,
  readAppPushState,
  type AdminAppKind,
  type AppPushState,
} from '@/src/lib/admin-app-push';

export const UNKNOWN_APP_PUSH_STATE: AppPushState = {
  permission: 'prompt',
  enabled: false,
  registrationId: null,
  appVersion: '',
  deviceName: '',
};

export function useAdminAppPush() {
  const [appKind, setAppKind] = useState<AdminAppKind | null>(null);
  const [appState, setAppState] = useState<AppPushState | null>(null);

  useEffect(() => {
    let alive = true;
    const kind = detectAdminApp(navigator.userAgent);
    const state =
      kind === 'bridge'
        ? readAppPushState().catch(() => UNKNOWN_APP_PUSH_STATE)
        : Promise.resolve(null);
    void state.then((value) => {
      if (!alive) return;
      setAppKind(kind);
      setAppState(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { appKind, appState, setAppState };
}
