import { describe, expect, it } from 'vitest';

import type { AppPushDevice, PushDevice } from '@/src/api/push-mapper';
import { mergePushDevices } from '@/src/sections/account/utils/merge-push-devices';

function web(id: string, createdAt: string): PushDevice {
  return {
    kind: 'web',
    id,
    endpoint: `https://fcm.googleapis.com/fcm/send/fixture-${id}`,
    name: 'Mac · Chrome',
    registeredAt: '2026.12.04',
    createdAt,
    isCurrent: false,
  };
}

function app(id: string, createdAt: string): AppPushDevice {
  return {
    kind: 'app',
    id,
    registrationId: `fixture-fid-${id}`,
    name: 'SAM 의정부 관리 앱 · fixture-폰',
    registeredAt: '2026.12.04',
    createdAt,
    isCurrent: false,
  };
}

describe('mergePushDevices', () => {
  it('웹 구독과 앱 기기를 등록 시각 순으로 한 목록에 합친다', () => {
    // Arrange
    const webDevices = [
      web('w1', '2026-12-01T00:00:00.000Z'),
      web('w2', '2026-12-03T00:00:00.000Z'),
    ];
    const appDevices = [app('a1', '2026-12-02T00:00:00.000Z')];
    // Act
    const merged = mergePushDevices(webDevices, appDevices);
    // Assert
    expect(merged.map((d) => d.id)).toEqual(['w1', 'a1', 'w2']);
  });

  it('같은 시각이면 웹이 먼저고, 한쪽이 비어도 다른 쪽을 그대로 돌려준다', () => {
    // Arrange
    const at = '2026-12-04T00:00:00.000Z';
    // Act · Assert
    expect(mergePushDevices([web('w1', at)], [app('a1', at)])).toEqual([
      web('w1', at),
      app('a1', at),
    ]);
    expect(mergePushDevices([], [app('a1', at)]).map((d) => d.kind)).toEqual([
      'app',
    ]);
    expect(mergePushDevices([], [])).toEqual([]);
  });
});
