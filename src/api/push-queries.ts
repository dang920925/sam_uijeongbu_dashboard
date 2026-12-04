'use client';

// ----------------------------------------------------------------------
// 새 예매 푸시 쿼리·뮤테이션(U37). 공개키·내 기기 목록을 읽고, 등록·해지 뒤 기기 목록을 무효화한다.
// (apk-push) 관리자 앱 기기 목록은 키 `appDevices` — 앱 기기 등록·해지 뒤 무효화. 시험 알림은 웹·앱 기기를
// 함께 지울 수 있어(사라진 구독·등록 해제) 두 목록을 모두 무효화한다.
// ----------------------------------------------------------------------
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  deleteAppPushDevice,
  deletePushDevice,
  fetchAppPushDevices,
  fetchPushDevices,
  fetchPushPublicKey,
  registerAppPushDevice,
  registerPushDevice,
  sendTestPush,
} from '@/src/api/push';
import { ROOT_KEYS } from '@/src/api/root-keys';
import type {
  AppPushDeviceRegisterRequest,
  PushSubscribeRequest,
} from '@/src/types/push';

export const pushKeys = {
  all: ROOT_KEYS.push,
  publicKey: () => [...ROOT_KEYS.push, 'public-key'] as const,
  devices: () => [...ROOT_KEYS.push, 'devices'] as const,
  appDevices: () => [...ROOT_KEYS.push, 'app-devices'] as const,
};

export function usePushPublicKey() {
  return useQuery({
    queryKey: pushKeys.publicKey(),
    queryFn: fetchPushPublicKey,
    staleTime: Infinity,
  });
}

export function usePushDevices() {
  return useQuery({ queryKey: pushKeys.devices(), queryFn: fetchPushDevices });
}

export function useAppPushDevices() {
  return useQuery({
    queryKey: pushKeys.appDevices(),
    queryFn: fetchAppPushDevices,
  });
}

function useInvalidateAppDevices() {
  const queryClient = useQueryClient();
  return () =>
    void queryClient.invalidateQueries({ queryKey: pushKeys.appDevices() });
}

function useInvalidateDevices() {
  const queryClient = useQueryClient();
  return () =>
    void queryClient.invalidateQueries({ queryKey: pushKeys.devices() });
}

export function useRegisterPushDevice() {
  const onSettled = useInvalidateDevices();
  return useMutation({
    mutationFn: (body: PushSubscribeRequest) => registerPushDevice(body),
    onSettled,
  });
}

export function useDeletePushDevice() {
  const onSettled = useInvalidateDevices();
  return useMutation({
    mutationFn: (endpoint: string) => deletePushDevice({ endpoint }),
    onSettled,
  });
}

export function useRegisterAppPushDevice() {
  const onSettled = useInvalidateAppDevices();
  return useMutation({
    mutationFn: (body: AppPushDeviceRegisterRequest) =>
      registerAppPushDevice(body),
    onSettled,
  });
}

export function useDeleteAppPushDevice() {
  const onSettled = useInvalidateAppDevices();
  return useMutation({
    mutationFn: (registrationId: string) =>
      deleteAppPushDevice({ registrationId }),
    onSettled,
  });
}

export function useSendTestPush() {
  const invalidateDevices = useInvalidateDevices();
  const invalidateAppDevices = useInvalidateAppDevices();
  return useMutation({
    mutationFn: sendTestPush,
    onSettled: () => {
      invalidateDevices();
      invalidateAppDevices();
    },
  });
}
