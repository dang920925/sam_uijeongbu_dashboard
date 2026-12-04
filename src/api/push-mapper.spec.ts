import { describe, expect, it } from 'vitest';

import {
  toAppDeviceName,
  toAppPushDevice,
  toAppPushDeviceRequest,
  toDeviceName,
  toPushDevice,
  toPushSubscribeRequest,
  UNKNOWN_DEVICE_NAME,
} from '@/src/api/push-mapper';

const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  androidSamsung:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  macChrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  windowsEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  linuxFirefox:
    'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
};

describe('toDeviceName', () => {
  it('기기와 브라우저를 "기기 · 브라우저" 로 만든다', () => {
    expect(toDeviceName(UA.iphoneSafari)).toBe('iPhone · Safari');
    expect(toDeviceName(UA.androidSamsung)).toBe('Android · 삼성 인터넷');
    expect(toDeviceName(UA.macChrome)).toBe('Mac · Chrome');
    expect(toDeviceName(UA.windowsEdge)).toBe('Windows · Edge');
    expect(toDeviceName(UA.linuxFirefox)).toBe('Linux · Firefox');
  });

  it('값이 없거나 알 수 없으면 "알 수 없는 기기" 다', () => {
    expect(toDeviceName(null)).toBe(UNKNOWN_DEVICE_NAME);
    expect(toDeviceName('fixture-ua')).toBe(UNKNOWN_DEVICE_NAME);
  });
});

describe('toPushDevice', () => {
  const response = {
    id: 'd1',
    endpoint: 'https://fcm.googleapis.com/fcm/send/fixture-1',
    userAgent: UA.macChrome,
    createdAt: '2026-11-19T16:30:00.000Z',
    lastSuccessAt: null,
  };

  it('등록일을 KST 날짜로, 지금 구독과 같으면 이 기기로 표시한다', () => {
    expect(toPushDevice(response, response.endpoint)).toEqual({
      kind: 'web',
      id: 'd1',
      endpoint: response.endpoint,
      name: 'Mac · Chrome',
      registeredAt: '2026.11.20',
      createdAt: '2026-11-19T16:30:00.000Z',
      isCurrent: true,
    });
  });

  it('지금 구독이 없거나 다르면 이 기기가 아니다', () => {
    expect(toPushDevice(response, null).isCurrent).toBe(false);
    expect(toPushDevice(response, 'https://other.test.example').isCurrent).toBe(
      false
    );
  });
});

describe('toPushSubscribeRequest', () => {
  it('endpoint·keys 와 200자로 자른 userAgent 를 담는다', () => {
    expect(
      toPushSubscribeRequest(
        { endpoint: 'https://e', keys: { p256dh: 'p', auth: 'a' } },
        'u'.repeat(300)
      )
    ).toEqual({
      endpoint: 'https://e',
      keys: { p256dh: 'p', auth: 'a' },
      userAgent: 'u'.repeat(200),
    });
  });

  it('키가 빠진 구독은 null 이다', () => {
    expect(toPushSubscribeRequest({ endpoint: 'https://e' }, null)).toBeNull();
    expect(
      toPushSubscribeRequest({ keys: { p256dh: 'p', auth: 'a' } }, null)
    ).toBeNull();
  });
});

describe('toAppPushDevice(apk-push)', () => {
  const response = {
    id: 'a1',
    registrationId: 'fixture-fid_1:abc',
    deviceName: 'SM-S921N',
    appVersion: '1.2.0',
    createdAt: '2026-12-03T16:30:00.000Z',
    updatedAt: '2026-12-04T01:00:00.000Z',
  };

  it('이름을 "SAM 의정부 관리 앱 · 기기 이름"으로, 등록일을 KST 로, 앱이 알려 준 FID 와 같으면 이 기기로 만든다', () => {
    expect(toAppPushDevice(response, 'fixture-fid_1:abc')).toEqual({
      kind: 'app',
      id: 'a1',
      registrationId: 'fixture-fid_1:abc',
      name: 'SAM 의정부 관리 앱 · SM-S921N',
      registeredAt: '2026.12.04',
      createdAt: '2026-12-03T16:30:00.000Z',
      isCurrent: true,
    });
  });

  it('앱 밖(FID 없음)이거나 다른 FID 면 이 기기가 아니다', () => {
    expect(toAppPushDevice(response, null).isCurrent).toBe(false);
    expect(toAppPushDevice(response, 'fixture-other').isCurrent).toBe(false);
  });

  it('기기 이름이 없거나 공백이면 앱 이름만 쓴다', () => {
    expect(toAppDeviceName(null)).toBe('SAM 의정부 관리 앱');
    expect(toAppDeviceName('  ')).toBe('SAM 의정부 관리 앱');
  });
});

describe('toAppPushDeviceRequest(apk-push)', () => {
  const state = {
    permission: 'granted' as const,
    enabled: true,
    registrationId: 'fixture-fid_1:abc',
    appVersion: ' 1.2.0 ',
    deviceName: ' SM-S921N ',
  };

  it('FID·기기 이름·앱 버전을 앞뒤 공백 없이 담는다', () => {
    expect(toAppPushDeviceRequest(state)).toEqual({
      registrationId: 'fixture-fid_1:abc',
      deviceName: 'SM-S921N',
      appVersion: '1.2.0',
    });
  });

  it('기기 이름은 200자, 앱 버전은 20자로 자르고 빈 값은 null 이다', () => {
    expect(
      toAppPushDeviceRequest({
        ...state,
        deviceName: 'n'.repeat(250),
        appVersion: 'v'.repeat(30),
      })
    ).toEqual({
      registrationId: 'fixture-fid_1:abc',
      deviceName: 'n'.repeat(200),
      appVersion: 'v'.repeat(20),
    });
    expect(
      toAppPushDeviceRequest({ ...state, deviceName: '', appVersion: ' ' })
    ).toEqual({
      registrationId: 'fixture-fid_1:abc',
      deviceName: null,
      appVersion: null,
    });
  });

  it('FID 가 아직 없으면 null(등록하지 않음)이다', () => {
    expect(
      toAppPushDeviceRequest({ ...state, registrationId: null })
    ).toBeNull();
  });
});
