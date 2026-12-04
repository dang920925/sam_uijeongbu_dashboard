'use client';

// ----------------------------------------------------------------------
// (apk-push J-AP4) 관리자 앱 기기 재등록 — 화면에 아무것도 그리지 않는다. 로그인 뒤 레이아웃에 한 번 붙인다.
// ----------------------------------------------------------------------
import { useAppPushReregister } from '@/src/layouts/admin/use-app-push-reregister';

export function AppPushReregister() {
  useAppPushReregister();
  return null;
}
