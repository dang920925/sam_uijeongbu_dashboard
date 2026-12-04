// ----------------------------------------------------------------------
// 모든 엔드포인트는 여기 한 곳에(가이드 A6.3 endpoints 규약). 경로는 develop §3.4 관리 API.
// 브라우저 기준 BFF 경로 = BFF_API_PREFIX + 서버 경로(`/api/v1` 이후).
// ----------------------------------------------------------------------
import { BFF_API_PREFIX } from '@/src/config-global';

const admin = `${BFF_API_PREFIX}/admin`;

export const endpoints = {
  auth: {
    /** BFF 인증 라우트(쿠키 발급·삭제) — app/api/auth/{login,logout} */
    login: '/api/auth/login',
    logout: '/api/auth/logout',
    me: `${BFF_API_PREFIX}/auth/me`,
  },
  dashboard: { summary: `${admin}/dashboard/summary` },
  performances: {
    list: `${admin}/performances`,
    detail: (id: string) => `${admin}/performances/${id}`,
    classes: (id: string) => `${admin}/performances/${id}/classes`,
    /** FN-28 회차 목록·추가(develop §11.4) */
    shows: (id: string) => `${admin}/performances/${id}/shows`,
    /** FN-29 예매 설정 GET·PUT */
    bookingPolicy: (id: string) => `${admin}/performances/${id}/booking-policy`,
    /** 가격 등급 목록·추가(develop §11.10) */
    priceTiers: (id: string) => `${admin}/performances/${id}/price-tiers`,
    /** U41 초대 유형별 가격 GET·PUT(develop §22) */
    inviterPrices: (id: string) => `${admin}/performances/${id}/inviter-prices`,
    /** U34 팀 계정 목록·추가(develop §18.2) */
    teamAccounts: (id: string) => `${admin}/performances/${id}/team-accounts`,
    /** U34 팀 아이디 접두어 변경 */
    teamPrefix: (id: string) => `${admin}/performances/${id}/team-prefix`,
    /** U45 팀 구성 표(배우 × 팀) */
    teamMembers: (id: string) => `${admin}/performances/${id}/team-members`,
    /** R3 배역 목록·추가(develop §11.7) */
    roles: (id: string) => `${admin}/performances/${id}/roles`,
    rolesOrder: (id: string) => `${admin}/performances/${id}/roles/order`,
    /** R3 회차×배역 격자 */
    showCasts: (id: string) => `${admin}/performances/${id}/show-casts`,
    /** R3 참여자(크레딧) 목록·추가(develop §17.3) */
    credits: (id: string) => `${admin}/performances/${id}/credits`,
    creditsOrder: (id: string) => `${admin}/performances/${id}/credits/order`,
    /** U48 캐스트 사진 한눈에(back-end §25.2) */
    castPhotos: (id: string) => `${admin}/performances/${id}/cast-photos`,
    /** U48 단체샷 추가(POST) · 순서(PUT order) · 교체(PATCH)·삭제(DELETE) */
    groupPhotos: (id: string) => `${admin}/performances/${id}/group-photos`,
    groupPhotosOrder: (id: string) =>
      `${admin}/performances/${id}/group-photos/order`,
    groupPhoto: (id: string, photoId: string) =>
      `${admin}/performances/${id}/group-photos/${photoId}`,
    /** U51 단체샷 보이는 비율·위치 PATCH(back-end §27.4) */
    groupPhotoDisplay: (id: string, photoId: string) =>
      `${admin}/performances/${id}/group-photos/${photoId}/display`,
    /** U51 배역 카드 비율 PUT(공연 하나) */
    castCardRatio: (id: string) =>
      `${admin}/performances/${id}/cast-card-ratio`,
    /** U48 홈페이지 미리보기 토큰(POST, 30분 — §25.9) */
    previewToken: (id: string) => `${admin}/performances/${id}/preview-token`,
    /** 팀 자료실 목록 GET·추가 POST(team-materials develop §2 FN-TM1) */
    materials: (id: string) => `${admin}/performances/${id}/materials`,
    /** 팀 자료실 순서 PUT `{ materialIds }` — 그 작품 자료 전부 */
    materialsOrder: (id: string) =>
      `${admin}/performances/${id}/materials/order`,
  },
  /** 팀 자료 단건 PATCH·DELETE(team-materials FN-TM1) */
  materials: {
    detail: (id: string) => `${admin}/materials/${id}`,
  },
  /** U34 팀 계정 단건 — 재발급·사용 켜기/끄기 */
  teamAccounts: {
    detail: (id: string) => `${admin}/team-accounts/${id}`,
    /** U45 팀 소속 배우 넣기(PUT)·빼기(DELETE) */
    member: (id: string, memberId: string) =>
      `${admin}/team-accounts/${id}/members/${memberId}`,
    resetPassword: (id: string) =>
      `${admin}/team-accounts/${id}/reset-password`,
    /** U48 팀샷 PUT·DELETE */
    photo: (id: string) => `${admin}/team-accounts/${id}/photo`,
    /** U51 팀샷 보이는 비율·위치 PATCH */
    photoDisplay: (id: string) => `${admin}/team-accounts/${id}/photo/display`,
  },
  /** U34 연습실 예약(관리) — 기간 목록·삭제 */
  /** U46 연습실 시간 막기 */
  roomBlocks: {
    list: `${admin}/room-blocks`,
    conflicts: `${admin}/room-blocks/conflicts`,
    detail: (id: string) => `${admin}/room-blocks/${id}`,
    skip: (id: string) => `${admin}/room-blocks/${id}/skip`,
  },
  roomReservations: {
    list: `${admin}/room-reservations`,
    detail: (id: string) => `${admin}/room-reservations/${id}`,
  },
  /** R3 배역 단건 — PATCH·DELETE · 기본 캐스트 PUT(develop §11.7) */
  roles: {
    detail: (id: string) => `${admin}/roles/${id}`,
    defaultCast: (id: string) => `${admin}/roles/${id}/default-cast`,
    /** U48 배역 × 배우 개인샷 PUT·DELETE */
    photo: (id: string, actorProfileId: string) =>
      `${admin}/roles/${id}/photos/${actorProfileId}`,
    /** U51 배역 사진 위치(crop·thumbCrop) PATCH */
    photoDisplay: (id: string, actorProfileId: string) =>
      `${admin}/roles/${id}/photos/${actorProfileId}/display`,
  },
  /** R3 회차 지정 캐스트 PUT·DELETE */
  showRoleCast: (showId: string, roleId: string) =>
    `${admin}/shows/${showId}/roles/${roleId}/cast`,
  /** R3 참여자 단건 PATCH·DELETE(develop §17.3) */
  credits: { detail: (id: string) => `${admin}/credits/${id}` },
  /** R3 배우 쪽 SAM 출연작·참여 직함(develop §17.5) */
  memberCast: {
    samCredits: (memberId: string) =>
      `${admin}/members/${memberId}/sam-credits`,
    castRoles: (memberId: string) => `${admin}/members/${memberId}/cast-roles`,
    castRole: (memberId: string, roleId: string) =>
      `${admin}/members/${memberId}/cast-roles/${roleId}`,
    credits: (memberId: string) => `${admin}/members/${memberId}/credits`,
  },
  /** 가격 등급 단건(develop §11.10) — PATCH·DELETE, 링크 토큰 재발급 */
  priceTiers: {
    detail: (id: string) => `${admin}/price-tiers/${id}`,
    linkToken: (id: string) => `${admin}/price-tiers/${id}/link-token`,
  },
  /** FN-28 회차 단건·입장 체크 회차 선택(develop §11.4) */
  shows: {
    /** `GET ?from=YYYY-MM-DD` — 입장 체크 회차 선택용(공연명 포함) */
    list: `${admin}/shows`,
    detail: (id: string) => `${admin}/shows/${id}`,
    /** FN-36 입장 명단 `GET ?q=` */
    admission: (id: string) => `${admin}/shows/${id}/admission`,
    /** U35 좌석 배치·현황(GET·PUT) */
    seatMap: (id: string) => `${admin}/shows/${id}/seat-map`,
    seatMapCopy: (id: string) => `${admin}/shows/${id}/seat-map/copy-from`,
  },
  /** FN-33·34 예매 관리(develop §11.4) */
  reservations: {
    list: `${admin}/reservations`,
    summary: `${admin}/reservations/summary`,
    detail: (id: string) => `${admin}/reservations/${id}`,
    confirm: (id: string) => `${admin}/reservations/${id}/confirm`,
    unconfirm: (id: string) => `${admin}/reservations/${id}/unconfirm`,
    cancel: (id: string) => `${admin}/reservations/${id}/cancel`,
    restore: (id: string) => `${admin}/reservations/${id}/restore`,
    /** 등급 줄 교체(develop §11.10) `{ items?, customLine?, amountOverride?, version }` */
    items: (id: string) => `${admin}/reservations/${id}/items`,
    /** U35 좌석 변경 */
    seats: (id: string) => `${admin}/reservations/${id}/seats`,
    cancelOverdue: `${admin}/reservations/cancel-overdue`,
    /** FN-36 입장 증감 `{ delta }` */
    admission: (id: string) => `${admin}/reservations/${id}/admission`,
    /** FN-36 현장 확정 + 입장 `{ version, admit }` */
    confirmAndAdmit: (id: string) =>
      `${admin}/reservations/${id}/confirm-and-admit`,
  },
  /** FN-35 단원 초대 링크 */
  inviteCodes: {
    list: `${admin}/members/invite-codes`,
    issue: (memberId: string) => `${admin}/members/${memberId}/invite-code`,
  },
  /** FN-41 계정 변경 — BFF 라우트(app/api/auth/account)가 새 토큰을 쿠키로 바꿔 넣는다(develop §11.5) */
  account: { update: '/api/auth/account' },
  classes: {
    list: `${admin}/classes`,
    detail: (id: string) => `${admin}/classes/${id}`,
  },
  members: {
    list: `${admin}/members`,
    detail: (id: string) => `${admin}/members/${id}`,
    actorProfile: (id: string) => `${admin}/members/${id}/actor-profile`,
  },
  applications: {
    list: `${admin}/applications`,
    pendingCount: `${admin}/applications/pending-count`,
    detail: (id: string) => `${admin}/applications/${id}`,
    member: (id: string) => `${admin}/applications/${id}/member`,
    contact: (id: string) => `${admin}/applications/${id}/contact`,
    progress: (id: string) => `${admin}/applications/${id}/progress`,
  },
  galleries: {
    list: `${admin}/galleries`,
    detail: (id: string) => `${admin}/galleries/${id}`,
  },
  schedules: {
    list: `${admin}/schedules`,
    detail: (id: string) => `${admin}/schedules/${id}`,
    cancel: (id: string) => `${admin}/schedules/${id}/cancel`,
    restore: (id: string) => `${admin}/schedules/${id}/restore`,
    cancelImpact: (id: string) => `${admin}/schedules/${id}/cancel-impact`,
  },
  staff: {
    list: `${admin}/staff`,
    detail: (id: string) => `${admin}/staff/${id}`,
  },
  popups: {
    list: `${admin}/popups`,
    detail: (id: string) => `${admin}/popups/${id}`,
  },
  uploads: { create: `${admin}/uploads` },
  /** R2 입금 알림(SCR-D12 '입금 알림' 탭) — 목록 · 예매별 받은 금액 · 문구 시험 · 연결 확정 · 무시 */
  depositNotifications: {
    list: `${admin}/deposit-notifications`,
    receivedAmounts: `${admin}/deposit-notifications/received-amounts`,
    preview: `${admin}/deposit-notifications/preview`,
    match: (id: string) => `${admin}/deposit-notifications/${id}/match`,
    ignore: (id: string) => `${admin}/deposit-notifications/${id}/ignore`,
  },
  /** U43 입금 알림 기기 — 목록 · 등록(토큰 한 번) · 해제 */
  depositDevices: {
    list: `${admin}/deposit-devices`,
    revoke: (id: string) => `${admin}/deposit-devices/${id}`,
  },
  /** U37 새 예매 푸시(develop §21) — 공개키 · 내 기기 GET·POST·DELETE · 시험 발송 · (apk-push) 관리자 앱 기기 GET·POST·DELETE */
  push: {
    publicKey: `${admin}/push/public-key`,
    subscriptions: `${admin}/push/subscriptions`,
    appDevices: `${admin}/push/app-devices`,
    test: `${admin}/push/test`,
  },
} as const;
