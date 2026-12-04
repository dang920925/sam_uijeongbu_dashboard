// ----------------------------------------------------------------------
// (apk-push SCR-AP1) '알림을 받는 기기' 목록 = 웹 구독 + 관리자 앱 기기를 등록 시각 순으로 한 목록에 — 순수 함수.
// 같은 시각이면 웹이 먼저(입력 순서 유지 — 안정 정렬).
// ----------------------------------------------------------------------
import type { AppPushDevice, PushDevice } from '@/src/api/push-mapper';

export type PushCardDevice = PushDevice | AppPushDevice;

export function mergePushDevices(
  web: PushDevice[],
  app: AppPushDevice[]
): PushCardDevice[] {
  const all: PushCardDevice[] = [...web, ...app];
  return all
    .map((device, index) => ({
      device,
      index,
      at: Date.parse(device.createdAt),
    }))
    .sort((a, b) => a.at - b.at || a.index - b.index)
    .map(({ device }) => device);
}
