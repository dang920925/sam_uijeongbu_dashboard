'use client';

// ----------------------------------------------------------------------
// (apk-push J-AP4) 관리자 앱 안에서 로그인한 뒤 한 번, 앱이 '켜짐'이면 이 폰의 앱 기기 등록을 다시 올린다(upsert).
// FID 가 바뀐 경우(앱 데이터 삭제·재설치)와 같은 폰을 다른 관리자가 쓰는 경우(소유 이전)를 맞춘다 — spec §4.
// - 브리지가 있는 앱(1.2.0+)이고 state.enabled 이며 FID 가 있을 때만. 브라우저·구버전 앱은 아무것도 하지 않는다.
// - 레이아웃(로그인 뒤 화면 묶음)에 한 번 붙어 라우트 이동에도 다시 돌지 않는다(ref 로 StrictMode 두 번 실행도 막음).
// - 실패(시간 초과·503·네트워크)는 화면에 알리지 않는다 — 카드에서 다시 켤 수 있다.
// ----------------------------------------------------------------------
import { useEffect, useRef } from 'react';

import { toAppPushDeviceRequest } from '@/src/api/push-mapper';
import { useRegisterAppPushDevice } from '@/src/api/push-queries';
import { detectAdminApp, readAppPushState } from '@/src/lib/admin-app-push';

export function useAppPushReregister(): void {
  const { mutate } = useRegisterAppPushDevice();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (detectAdminApp(navigator.userAgent) !== 'bridge') return;
    readAppPushState()
      .then((state) => {
        const body = state.enabled ? toAppPushDeviceRequest(state) : null;
        if (body) mutate(body);
      })
      .catch(() => undefined);
  }, [mutate]);
}
