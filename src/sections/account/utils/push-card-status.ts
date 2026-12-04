// ----------------------------------------------------------------------
// SCR-D15 '예매·신청 알림' 카드 상태(U37) — 순수 함수.
// 브라우저: 불러오는 중 → 불러오기 오류 → 서버 푸시 꺼짐(공개키 null) → 브라우저 미지원 → 권한 거부 → 사용 가능.
// (apk-push SCR-AP1) 관리자 앱 안: 불러오는 중 → 오류 → 서버 앱 알림 꺼짐(appPushEnabled=false) → 앱 구버전(브리지 없음)
//   → 앱 권한 거부 → 사용 가능. 오류가 불러오는 중보다 먼저다(브라우저와 같음).
// ----------------------------------------------------------------------
import type { AdminAppKind, AppPushPermission } from '@/src/lib/admin-app-push';
import type { PushPermission } from '@/src/lib/web-push-browser';

export type PushCardStatus =
  | 'loading'
  | 'error'
  | 'server-disabled'
  | 'unsupported'
  | 'denied'
  | 'ready'
  | 'app-outdated'
  | 'app-denied'
  | 'app-ready';

export interface PushCardStatusInput {
  isLoading: boolean;
  isError: boolean;
  publicKey: string | null | undefined;
  /** null = 브라우저 상태를 아직 읽지 않음 */
  permission: PushPermission | null;
  /** 브라우저 / 구버전 앱 / 브리지 있는 앱 — null = 아직 판별하지 않음 */
  appKind: AdminAppKind | null;
  /** 서버 FCM 켜짐 여부(public-key 응답) */
  appPushEnabled: boolean | undefined;
  /** 앱이 알려 준 알림 권한 — null = 아직 묻지 않음(브리지 있는 앱에서만 쓴다) */
  appPermission: AppPushPermission | null;
}

function toBrowserStatus(input: PushCardStatusInput): PushCardStatus {
  if (input.permission === null) return 'loading';
  if (!input.publicKey) return 'server-disabled';
  if (input.permission === 'unsupported') return 'unsupported';
  if (input.permission === 'denied') return 'denied';
  return 'ready';
}

function toAppStatus(input: PushCardStatusInput): PushCardStatus {
  if (input.appKind === 'bridge' && input.appPermission === null)
    return 'loading';
  if (!input.appPushEnabled) return 'server-disabled';
  if (input.appKind === 'outdated') return 'app-outdated';
  if (input.appPermission === 'denied') return 'app-denied';
  return 'app-ready';
}

export function toPushCardStatus(input: PushCardStatusInput): PushCardStatus {
  if (input.isError) return 'error';
  if (input.isLoading || input.appKind === null) return 'loading';
  return input.appKind === 'none' ? toBrowserStatus(input) : toAppStatus(input);
}
