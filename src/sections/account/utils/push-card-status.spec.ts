import { describe, expect, it } from 'vitest';

import {
  toPushCardStatus,
  type PushCardStatusInput,
} from '@/src/sections/account/utils/push-card-status';

const READY: PushCardStatusInput = {
  isLoading: false,
  isError: false,
  publicKey: 'fixture-key',
  permission: 'default',
  appKind: 'none',
  appPushEnabled: true,
  appPermission: null,
};

const APP_READY: PushCardStatusInput = {
  ...READY,
  // 앱 WebView 는 브라우저 푸시를 못 쓴다 — 브라우저 상태와 상관없이 앱 갈래로 판정한다
  permission: 'unsupported',
  appKind: 'bridge',
  appPermission: 'prompt',
};

describe('toPushCardStatus — 브라우저', () => {
  it('공개키가 있고 브라우저가 지원하면 ready 다(권한 granted·default)', () => {
    expect(toPushCardStatus(READY)).toBe('ready');
    expect(toPushCardStatus({ ...READY, permission: 'granted' })).toBe('ready');
  });

  it('불러오는 중이거나 브라우저 상태를 아직 모르면 loading, 오류면 error 가 먼저다', () => {
    expect(toPushCardStatus({ ...READY, isLoading: true })).toBe('loading');
    expect(toPushCardStatus({ ...READY, permission: null })).toBe('loading');
    expect(toPushCardStatus({ ...READY, isLoading: true, isError: true })).toBe(
      'error'
    );
  });

  it('서버 꺼짐 → 미지원 → 권한 거부 순으로 알린다', () => {
    expect(
      toPushCardStatus({ ...READY, publicKey: null, permission: 'unsupported' })
    ).toBe('server-disabled');
    expect(toPushCardStatus({ ...READY, permission: 'unsupported' })).toBe(
      'unsupported'
    );
    expect(toPushCardStatus({ ...READY, permission: 'denied' })).toBe('denied');
  });

  it('브라우저에서는 서버 앱 알림(FCM)이 꺼져 있어도 기존 판정 그대로다(AC-7)', () => {
    expect(toPushCardStatus({ ...READY, appPushEnabled: false })).toBe('ready');
  });

  it('앱인지 아직 판별하지 않았으면 loading 이다', () => {
    expect(toPushCardStatus({ ...READY, appKind: null })).toBe('loading');
  });
});

describe('toPushCardStatus — 관리자 앱 안(SCR-AP1)', () => {
  it('브리지 있는 앱에서 권한이 granted·prompt 면 app-ready 다', () => {
    expect(toPushCardStatus(APP_READY)).toBe('app-ready');
    expect(toPushCardStatus({ ...APP_READY, appPermission: 'granted' })).toBe(
      'app-ready'
    );
  });

  it('앱이 알려 준 권한이 denied 면 app-denied 다', () => {
    expect(toPushCardStatus({ ...APP_READY, appPermission: 'denied' })).toBe(
      'app-denied'
    );
  });

  it('브리지 없는 구버전 앱(1.1.0)은 권한을 묻지 않고 app-outdated 다', () => {
    expect(
      toPushCardStatus({
        ...APP_READY,
        appKind: 'outdated',
        appPermission: null,
      })
    ).toBe('app-outdated');
  });

  it('서버 앱 알림이 꺼져 있으면(appPushEnabled=false) 구버전·거부보다 server-disabled 가 먼저다', () => {
    expect(toPushCardStatus({ ...APP_READY, appPushEnabled: false })).toBe(
      'server-disabled'
    );
    expect(
      toPushCardStatus({
        ...APP_READY,
        appKind: 'outdated',
        appPermission: null,
        appPushEnabled: false,
      })
    ).toBe('server-disabled');
    expect(
      toPushCardStatus({
        ...APP_READY,
        appPermission: 'denied',
        appPushEnabled: false,
      })
    ).toBe('server-disabled');
  });

  it('앱 안에서는 웹 공개키가 없어도(웹 푸시 꺼짐) 앱 판정을 쓴다', () => {
    expect(toPushCardStatus({ ...APP_READY, publicKey: null })).toBe(
      'app-ready'
    );
  });

  it('브리지 있는 앱의 상태를 아직 못 받았으면 loading, 오류가 그보다 먼저다', () => {
    expect(toPushCardStatus({ ...APP_READY, appPermission: null })).toBe(
      'loading'
    );
    expect(toPushCardStatus({ ...APP_READY, isLoading: true })).toBe('loading');
    expect(
      toPushCardStatus({ ...APP_READY, isLoading: true, isError: true })
    ).toBe('error');
  });
});
