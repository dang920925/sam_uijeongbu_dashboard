// ----------------------------------------------------------------------
// 새 예매 푸시 요청 함수(U37 — develop §21). 브라우저 → BFF `/api/backend/v1/admin/push/*` → 서버.
// (apk-push develop §2) 관리자 앱 기기 — 목록·등록(200, registrationId 기준 갱신)·해지(204).
// ----------------------------------------------------------------------
import { endpoints } from '@/src/api/endpoints';
import { apiDelete, apiFetch, apiPost } from '@/src/lib/api-client';
import type {
  AppPushDeviceDeleteRequest,
  AppPushDeviceListResponse,
  AppPushDeviceRegisterRequest,
  AppPushDeviceResponse,
  PushDeviceListResponse,
  PushDeviceResponse,
  PushPublicKeyResponse,
  PushSubscribeRequest,
  PushTestResponse,
  PushUnsubscribeRequest,
} from '@/src/types/push';

export function fetchPushPublicKey(): Promise<PushPublicKeyResponse> {
  return apiFetch<PushPublicKeyResponse>(endpoints.push.publicKey);
}

export function fetchPushDevices(): Promise<PushDeviceListResponse> {
  return apiFetch<PushDeviceListResponse>(endpoints.push.subscriptions);
}

export function registerPushDevice(
  body: PushSubscribeRequest
): Promise<PushDeviceResponse> {
  return apiPost<PushDeviceResponse>(endpoints.push.subscriptions, body);
}

export function deletePushDevice(body: PushUnsubscribeRequest): Promise<void> {
  return apiDelete(endpoints.push.subscriptions, body);
}

export function fetchAppPushDevices(): Promise<AppPushDeviceListResponse> {
  return apiFetch<AppPushDeviceListResponse>(endpoints.push.appDevices);
}

export function registerAppPushDevice(
  body: AppPushDeviceRegisterRequest
): Promise<AppPushDeviceResponse> {
  return apiPost<AppPushDeviceResponse>(endpoints.push.appDevices, body);
}

export function deleteAppPushDevice(
  body: AppPushDeviceDeleteRequest
): Promise<void> {
  return apiDelete(endpoints.push.appDevices, body);
}

export function sendTestPush(): Promise<PushTestResponse> {
  return apiPost<PushTestResponse>(endpoints.push.test);
}
