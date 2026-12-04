// ----------------------------------------------------------------------
// SCR-D15 '예매·신청 알림' 카드 문구(U37) — 근거: design §16(제안 문구) · 기획 project-manager §26(iOS 안내 제안) ·
// develop §21. 서버 오류(PUSH_001·002)는 서버 message 를 그대로 보인다.
// (application-push, 2026-12-04) 참관·단원 상담 신청도 같은 푸시로 오므로 제목·설명·토글·스낵바를 '예매·신청 알림'으로
// 바꿨다 — 근거: docs/specs/sam-uijeongbu/application-push/spec.md AC-5 · plan §2·§5-2.
// ----------------------------------------------------------------------
export const MSG_D15_PUSH = {
  /** 카드 제목(design §16 "예매 알림" 제안 → application-push AC-5 로 신청 포함) */
  TITLE: '예매·신청 알림',
  /** 카드 설명(application-push AC-5 — 공개 예매 접수 + 참관·단원 상담 신청 접수) */
  DESCRIPTION:
    '홈페이지에서 새 예매나 참관·단원 상담 신청이 들어오면 이 기기로 알려 드립니다.',
  /** 토글(design §16 제안 → application-push plan §5-2 로 제목과 맞춤) */
  TOGGLE: '이 기기에서 예매·신청 알림 받기',
  /** 기기 목록 머리 */
  DEVICES: '알림을 받는 기기',
  DEVICES_EMPTY: '아직 알림을 받는 기기가 없습니다.',
  THIS_DEVICE: '이 기기',
  REGISTERED_AT: '등록',
  /** 기기 삭제 버튼 aria-label — 기기 이름을 뒤에 붙인다 */
  DELETE_DEVICE: '알림 기기 삭제',
  /** 시험 알림(design §16 제안) */
  TEST: '시험 알림 보내기',
  /** iOS 안내(기획 §26 제안 문구 그대로) */
  IOS_NOTICE:
    "iPhone 은 iOS 16.4 이상에서 '홈 화면에 추가'한 앱에서만 알림을 받을 수 있습니다.",
  /** 권한 거부(design §16 제안) */
  PERMISSION_DENIED: '브라우저 설정에서 알림을 허용해주세요.',
  /** 브라우저 미지원(자체 문구) */
  UNSUPPORTED: '이 브라우저에서는 알림을 받을 수 없습니다.',
  /** 서버 VAPID 키 없음(서버 PUSH_001 과 같은 문구) */
  SERVER_DISABLED: '이 서버에서는 알림 기능이 꺼져 있습니다.',
  /** 성공·결과 스낵바(자체 문구) */
  ENABLED: '이 기기에서 예매·신청 알림을 받습니다.',
  DISABLED: '이 기기의 예매·신청 알림을 껐습니다.',
  DEVICE_DELETED: '알림 기기를 삭제했습니다.',
  TEST_SENT: (n: number) => `시험 알림을 보냈습니다. (${n}대)`,
  TEST_NONE: '알림을 받을 기기가 없습니다.',
  /** (apk-push) 기기 목록의 관리자 앱 기기 이름 머리 — design SCR-AP1 제안 문구 "SAM 의정부 관리 앱 · {기기 이름}" */
  APP_DEVICE_PREFIX: 'SAM 의정부 관리 앱',
  /** (apk-push) 관리자 앱 안 토글 — design SCR-AP1 제안 문구 */
  APP_TOGGLE: '이 앱에서 예매·신청 알림 받기',
  /** (apk-push) 브리지 없는 구버전 앱(1.1.0) — design SCR-AP1 제안 문구 */
  APP_OUTDATED: '앱을 1.2.0 으로 업데이트하면 이 앱에서 알림을 받을 수 있어요.',
  /** (apk-push) 앱 알림 권한 거부 — design SCR-AP1 제안 문구 */
  APP_DENIED: '폰 설정 → 애플리케이션 → SAM 의정부 관리 → 알림을 켜 주세요.',
  /** (apk-push) 앱 안에서는 iOS 안내 대신 — design SCR-AP1 제안 문구 */
  APP_DESCRIPTION_NOTE: '알림을 누르면 이 앱에서 해당 화면이 열려요.',
  /** 브라우저 구독 실패(권한 외 — 자체 문구) */
  SUBSCRIBE_FAILED: '알림을 켜지 못했습니다. 잠시 후 다시 시도해주세요.',
} as const;
