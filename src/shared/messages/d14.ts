// ----------------------------------------------------------------------
// SCR-D14 배역·캐스팅(R3 U26 · U33) 문구 — design §6 SCR-D14 · §12(모두 "제안") · develop §11.7 · §17.
// 오류 문구는 서버 계약 문구를 그대로 보인다(toApiErrorMessage).
// ----------------------------------------------------------------------
export const MSG_D14 = {
  TAB: '배역·캐스팅',
  /**
   * 홈페이지 공개(design §12) — (U68 · 사용자 결정 2026-11-30 "예매페이지에선 다 보여줘야합니다. 무조건")
   * 공개 스위치(castPublic)는 공개에 영향이 없어 없앴다. 읽기 전용 안내(지휘자 전달 문구).
   */
  PUBLIC_TITLE: '홈페이지 공개',
  PUBLIC_AUTO:
    '출연진은 예매가 열리면 예매 페이지에 자동으로 공개돼요 (배우 비공개여도 표시).',
  PUBLIC_NOW_LABEL: '공개 중',
  PUBLIC_NOT_YET_LABEL: '아직 공개 전',
  PUBLIC_WAIT_BOOKING: '아직 예매가 열린 회차가 없어요.',
  PUBLIC_WAIT_VISIBLE: '작품이 비노출이라 홈페이지에 보이지 않아요.',
  PUBLIC_PROFILE_HELP:
    '배우 비공개 설정은 배우 상세 페이지 링크에만 영향을 줘요. 연출진·참여자 노출은 각 관리 화면에서 바꿉니다.',
  LINK_MEMBERS: '단원 관리',
  LINK_STAFF: '연출진 관리',
  /** 배역 목록 */
  ROLES_TITLE: '배역',
  ROLE_ADD: '배역 추가',
  ENSEMBLE_ADD_PERFORMER: '출연자 추가',
  ENSEMBLE: '출연',
  ENSEMBLE_OPTION: '출연(배역 없음) 묶음',
  ENSEMBLE_EXISTS_HELP: '출연 묶음은 하나만 만들 수 있습니다.',
  ROLES_EMPTY: '등록된 배역이 없습니다',
  ROLE_ADD_TITLE: '배역 추가',
  ROLE_EDIT_TITLE: '배역 수정',
  ROLE_NAME: '배역 이름',
  ROLE_NAME_PH: '예: 햄릿',
  ROLE_NAME_REQUIRED: '배역 이름을 입력해주세요',
  ROLE_DESCRIPTION: '배역 설명',
  RECRUITING: '모집 중',
  ACTOR_ADD: '배우 추가',
  ACTOR_REMOVE_ARIA: (name: string) => `${name} 빼기`,
  ROLE_EDIT_ARIA: (name: string) => `${name} 수정`,
  ROLE_DELETE_ARIA: (name: string) => `${name} 삭제`,
  MOVE_UP_ARIA: (name: string) => `${name} 위로`,
  MOVE_DOWN_ARIA: (name: string) => `${name} 아래로`,
  ROLE_DELETE_CONFIRM: (name: string) => `${name} 배역을 삭제하시겠습니까?`,
  ROLE_DELETE_DESC: '기본 캐스트와 회차별 캐스팅도 함께 지워집니다.',
  HIDDEN_ACTOR: '비노출',
  /** 공개 안 됨 이유(publicNow=false — design §12) */
  /** (U68) 한 회차라도 예매가 열려야 공개 */
  REASON_BOOKING_NOT_OPEN: '공개 안 됨 — 예매 전',
  REASON_PERFORMANCE_HIDDEN: '공개 안 됨 — 작품 비노출',
  REASON_NO_PERFORMER: '공개 안 됨 — 출연자 없음',
  REASON_CREDIT_HIDDEN: '공개 안 됨 — 참여자 비노출',
  REASON_STAFF_HIDDEN: '공개 안 됨 — 연출진 비노출',
  PUBLIC_NOW: '공개 중',
  /** 회차별 캐스팅 */
  GRID_TITLE: '회차별 캐스팅',
  GRID_NO_SHOWS: '회차·예매 탭에서 회차를 먼저 추가해주세요.',
  GRID_DEFAULT: '기본',
  GRID_UNDECIDED: '미정',
  GRID_CLEAR: '해제',
  GRID_EDIT_ARIA: (role: string, show: string) =>
    `${show} ${role} 캐스트 고르기`,
  GRID_CLEAR_ARIA: (role: string, show: string) =>
    `${show} ${role} 회차 지정 해제`,
  GRID_SHOW_PICK: '회차 선택',
  GRID_ROLE_HEADER: '배역',
  /** 배우 고르기 */
  PICKER_TITLE_ROLE: (role: string) => `${role} — 배우 추가`,
  PICKER_TITLE_ENSEMBLE: '출연자 추가',
  PICKER_TITLE_CELL: (role: string, show: string) => `${show} · ${role}`,
  PICKER_SEARCH: '배우 이름으로 검색',
  PICKER_NOTE: '메모',
  PICKER_NOTE_PH: '예: A캐스트',
  PICKER_EMPTY: '고를 수 있는 배우가 없습니다',
  PICKER_NO_PROFILE: '프로필 없음',
  PICKER_DEFAULT_FIRST: '기본 캐스트',
  PICKER_SELECT_REQUIRED: '배우를 골라주세요',
  /** 참여자(크레딧) */
  CREDITS_TITLE: '참여자',
  CREDIT_ADD: '참여자 추가',
  CREDITS_EMPTY: '등록된 참여자가 없습니다',
  CREDIT_ADD_TITLE: '참여자 추가',
  CREDIT_EDIT_TITLE: '참여자 수정',
  CREDIT_TITLE: '직함',
  CREDIT_TITLE_PH: '예: 연출, 조연출, 연출 및 음악감독',
  CREDIT_TITLE_REQUIRED: '직함을 입력해주세요',
  CREDIT_PERSON: '사람',
  CREDIT_KIND_STAFF: '연출진',
  CREDIT_KIND_MEMBER: '단원',
  CREDIT_KIND_NAME: '이름만 입력',
  CREDIT_STAFF_PH: '연출진 선택',
  CREDIT_MEMBER_PH: '단원 선택',
  CREDIT_NAME_PH: '이름',
  CREDIT_PERSON_REQUIRED: '사람을 고르거나 이름을 입력해주세요',
  CREDIT_VISIBLE: '홈페이지 노출',
  CREDIT_EDIT_ARIA: (title: string) => `${title} 수정`,
  CREDIT_DELETE_ARIA: (title: string) => `${title} 삭제`,
  CREDIT_DELETE_CONFIRM: (title: string) =>
    `${title} 참여자를 삭제하시겠습니까?`,
  CREDIT_VISIBLE_ARIA: (title: string) => `${title} 노출`,
  /** 연결 해제 뒤 회차 지정이 남았을 때(develop §17.5 안내 문구) */
  overrideLeft: (n: number) =>
    `회차별 캐스팅 ${n}칸은 배역·캐스팅 탭에서 정리해주세요.`,
  /** (U45) 팀 구성 — 배우 × 팀(제안 문구) */
  TEAMS_TITLE: '팀 구성',
  TEAMS_HELP:
    '배우가 속한 팀을 고르면 그 팀이 연습실을 예약할 때 참석자로 체크할 수 있습니다. 한 배우가 여러 팀에 속할 수 있습니다.',
  TEAMS_TABLE_ARIA: '팀 구성(배우 × 팀)',
  TEAMS_COL_ACTOR: '배우',
  TEAMS_NO_TEAMS: '팀 계정이 없습니다. 팀 계정 탭에서 먼저 만들어주세요.',
  TEAMS_NO_ACTORS: '배역에 배우를 넣으면 여기서 팀을 정할 수 있습니다.',
  TEAMS_CHECK_ARIA: (name: string, team: string) => `${name} — ${team} 팀`,
  TEAMS_ERROR: '팀 구성을 불러오지 못했습니다.',
  /** (U48) 캐스트 사진 카드 — designer §19.4 제안 문구. 오류는 서버 문구(PHO_001~004 · UPL_003 · TEAM_005 · ROL_001) */
  PHOTO_TITLE: '캐스트 사진',
  PHOTO_HELP:
    "홈페이지 작품 상세 '캐스트'에 보이는 사진이에요. 올리기 전에 자동으로 줄여요.",
  PHOTO_METER: '배역 사진',
  PHOTO_METER_ARIA: '배역 사진 올린 수',
  PHOTO_VIEW_HOMEPAGE: '홈페이지에서 보기',
  PHOTO_INFO_PUBLIC:
    '홈페이지 순서: 단체샷 → 팀 탭·팀샷 → 배역 카드. 배역 사진이 없으면 배우 프로필 사진, 그것도 없으면 빈 실루엣으로 보여요.',
  PHOTO_INFO_PRIVATE:
    '지금은 홈페이지에 보이지 않아요. 예매가 열리면 단체샷·팀샷·배역 사진이 출연진과 함께 자동으로 공개돼요. 미리 올려 두어도 괜찮아요.',
  PHOTO_ERROR: '캐스트 사진을 불러오지 못했습니다.',
  PHOTO_GROUP_TITLE: '단체샷',
  PHOTO_GROUP_HELP: (max: number) =>
    `선택 · 최대 ${max}장 · 첫 장이 대표 · 사진마다 보이는 비율을 고를 수 있어요`,
  PHOTO_GROUP_MAIN: '대표',
  PHOTO_GROUP_UPLOAD: '단체샷 올리기',
  PHOTO_GROUP_UPLOAD_HELP:
    '눌러서 고르기 · 없으면 홈페이지에서 이 자리가 보이지 않아요',
  PHOTO_GROUP_ADD: '단체샷 추가',
  PHOTO_GROUP_ADD_LEFT: (n: number) => `${n}장 더`,
  PHOTO_GROUP_ALT: (n: number) => `단체샷 ${n}`,
  PHOTO_GROUP_LEFT_ARIA: (n: number) => `단체샷 ${n} 앞으로`,
  PHOTO_GROUP_RIGHT_ARIA: (n: number) => `단체샷 ${n} 뒤로`,
  PHOTO_GROUP_REPLACE_ARIA: (n: number) => `단체샷 ${n} 교체`,
  PHOTO_GROUP_DELETE_ARIA: (n: number) => `단체샷 ${n} 삭제`,
  PHOTO_TEAM_TITLE: '팀샷',
  PHOTO_TEAM_HELP:
    "선택 · 팀마다 1장 · 팀은 '팀 구성'에서 정해요 · 사진마다 보이는 비율을 고를 수 있어요",
  PHOTO_TEAM_NONE:
    "팀이 없어요. '팀 계정' 탭에서 팀을 만들면 팀샷을 올릴 수 있어요.",
  PHOTO_TEAM_NAME: (label: string) => `${label}팀`,
  PHOTO_TEAM_COUNT: (n: number) => `· ${n}명`,
  PHOTO_TEAM_UPLOAD: (label: string) => `${label}팀 사진 올리기`,
  PHOTO_TEAM_UPLOAD_HELP: (label: string) =>
    `없으면 ${label}팀 탭에 팀샷 자리가 없어요`,
  PHOTO_TEAM_ALT: (label: string) => `${label}팀 팀샷`,
  PHOTO_TEAM_REPLACE_ARIA: (label: string) => `${label}팀 팀샷 교체`,
  PHOTO_TEAM_DELETE_ARIA: (label: string) => `${label}팀 팀샷 삭제`,
  PHOTO_ROLE_TITLE: '배역 사진',
  PHOTO_ROLE_HELP:
    '배역 × 배우마다 1장 · 어떤 비율이든 괜찮아요 — [위치 조정]으로 카드·썸네일에 보일 부분을 정해요 · 배우 프로필 사진과 따로예요',
  PHOTO_ROLE_NONE: '배역에 배우를 넣으면 배역 사진을 올릴 수 있어요.',
  PHOTO_ROLE_MISSING_NONE: '사진이 없는 배역이 없어요.',
  PHOTO_FILTER_ARIA: '보기',
  PHOTO_FILTER_ALL: (n: number) => `전체 ${n}`,
  PHOTO_FILTER_MISSING: (n: number) => `사진 없음 ${n}`,
  PHOTO_ROLE_COUNT: (n: number) => `${n}명`,
  PHOTO_ROLE_ALT: (role: string, name: string) => `${role} · ${name} 배역 사진`,
  PHOTO_SRC_ROLE: '배역 사진',
  PHOTO_SRC_PROFILE: '홈페이지: 프로필 사진으로 보여요',
  PHOTO_SRC_SILHOUETTE: '홈페이지: 실루엣으로 보여요(프로필 사진도 없음)',
  PHOTO_SRC_UNKNOWN: '홈페이지: 프로필 사진 또는 실루엣으로 보여요',
  PHOTO_UPLOAD: '사진 올리기',
  PHOTO_UPLOAD_SHORT: '올리기',
  PHOTO_ROLE_UPLOAD_ARIA: (role: string, name: string) =>
    `${role} ${name} 사진 올리기`,
  PHOTO_ROLE_REPLACE_ARIA: (role: string, name: string) =>
    `${role} ${name} 사진 교체`,
  PHOTO_ROLE_DELETE_ARIA: (role: string, name: string) =>
    `${role} ${name} 사진 삭제`,
  PHOTO_OPTIMIZING: '줄이는 중…',
  PHOTO_UPLOADING: '올리는 중…',
  PHOTO_FAILED: '올리지 못했어요. 다시 시도해 주세요.',
  PHOTO_RETRY: '다시 시도',
  PHOTO_DISMISS: '닫기',
  PHOTO_DELETE_ROLE: '배역 사진을 지울까요?',
  PHOTO_DELETE_ROLE_DESC: (role: string, name: string, fallback: string) =>
    `${role} · ${name}. 홈페이지에서는 ${fallback}`,
  PHOTO_FALLBACK_PROFILE: (name: string) =>
    `${name} 배우의 프로필 사진으로 바뀌어요.`,
  PHOTO_FALLBACK_SILHOUETTE: '실루엣으로 바뀌어요.',
  PHOTO_DELETE_TEAM: (label: string) => `${label}팀 팀샷을 지울까요?`,
  PHOTO_DELETE_TEAM_DESC: (label: string) =>
    `홈페이지 ${label}팀 탭에서 팀샷 자리가 없어져요.`,
  PHOTO_DELETE_GROUP: (n: number) => `단체샷 ${n}을 지울까요?`,
  PHOTO_DELETE_GROUP_DESC: '뒤 사진이 한 칸씩 앞으로 당겨져요.',
  /** (U51) 보이는 비율 + 위치 조정 — designer §21 제안 문구 · 오류는 서버 문구(PHO_005·006 · COMMON_001) */
  CARD_RATIO_LABEL: '배역 카드 비율',
  CARD_RATIO_HELP: '홈페이지 배역 카드가 모두 이 비율로 보여요(공연마다 하나)',
  CARD_RATIO_SAVED: '배역 카드 비율을 바꿨어요',
  RATIO_ORIGINAL: '원본',
  RATIO_LABEL: (ratio: string) => (ratio === 'ORIGINAL' ? '원본' : ratio),
  ADJUST: '위치 조정',
  ADJUST_ROLE_ARIA: (role: string, name: string) =>
    `${role} ${name} 배역 사진 위치 조정`,
  ADJUST_GROUP_ARIA: (n: number) => `단체샷 ${n} 보이는 비율·위치 조정`,
  ADJUST_TEAM_ARIA: (label: string) => `${label}팀 팀샷 보이는 비율·위치 조정`,
  STATUS_ADJUSTED: '배역 사진 · 위치 조정됨',
  STATUS_CENTER: '배역 사진 · 가운데',
  TILE_ORIGINAL: '원본 전체가 보여요',
  TILE_CROPPED: (ratio: string) => `${ratio}로 잘라 보여요`,
  CROP_TITLE: '보이는 위치 조정',
  CROP_SUB: (who: string) => `${who} · 원본은 그대로 두고 보이는 부분만 정해요`,
  CROP_WHO_ROLE: (role: string, name: string) =>
    `${role} · ${name} · 배역 사진`,
  CROP_WHO_TEAM: (label: string) => `${label}팀 팀샷`,
  CROP_WHO_GROUP: (n: number) => `단체샷 ${n}`,
  CROP_NEW_ROLE:
    '사진을 올렸어요. 홈페이지에 보일 위치를 정해 주세요. 취소하면 가운데 기준으로 보여요. 나중에 [위치 조정]으로 언제든 바꿀 수 있어요.',
  CROP_NEW_WIDE:
    '사진을 올렸어요. 지금은 원본 전체가 보여요 — 그대로 저장해도 돼요. 비율을 고르면 보일 위치를 정할 수 있고, 나중에 [위치 조정]으로 언제든 바꿀 수 있어요.',
  CROP_TARGET_ARIA: '맞출 대상',
  CROP_TARGET_CARD: (ratio: string) => `카드 ${ratio}`,
  CROP_TARGET_THUMB: '썸네일 ○',
  CROP_TARGET_THUMB_AUTO: '썸네일 ○ 자동',
  CROP_RATIO_ARIA: '보이는 비율',
  CROP_STAGE_TAG: '원본 사진',
  CROP_FRAME_CARD: (ratio: string) => `카드 ${ratio}`,
  CROP_FRAME_WIDE: (ratio: string) => `보이는 비율 ${ratio}`,
  CROP_FRAME_THUMB: '썸네일',
  CROP_FRAME_THUMB_AUTO: '썸네일(자동)',
  CROP_FRAME_ARIA: (label: string) =>
    `${label} 보이는 위치. 끌거나 화살표 키로 옮기기, +/− 키로 확대`,
  CROP_ORIGINAL_NOTE:
    '원본 전체가 보여요. 비율을 고르면 보일 위치를 정할 수 있어요.',
  CROP_ZOOM: '확대',
  CROP_ZOOM_IN: '확대',
  CROP_ZOOM_OUT: '축소',
  CROP_READOUT: (x: number, y: number, zoomPercent: number) =>
    `가로 ${x}% · 세로 ${y}% · 확대 ${zoomPercent}%`,
  CROP_RESET: '가운데로 되돌리기',
  CROP_THUMB_AUTO: '썸네일을 카드에 맞추기(자동)',
  CROP_BLUR:
    '확대가 커서 PC 화면에서 흐릿하게 보일 수 있어요. 더 큰 사진을 올리거나 확대를 줄여 주세요.',
  CROP_HINT:
    '끌어서 옮기기 · 화살표 키 1% (Shift 10%) · 두 손가락으로 확대 · +/− 키로 확대',
  CROP_PREVIEW_TITLE: '홈페이지 미리보기',
  CROP_PREVIEW_HELP:
    '움직이는 대로 바로 바뀌어요 · 크기 비율은 실제와 같게 줄였어요',
  CROP_PREVIEW_MOBILE_CARD: '모바일 카드',
  CROP_PREVIEW_PC_CARD: 'PC 카드',
  CROP_PREVIEW_BOARD: '보드 썸네일',
  CROP_PREVIEW_MOBILE: '모바일',
  CROP_PREVIEW_PC: 'PC',
  CROP_NOTE_ROLE:
    '사진을 눌러 크게 보기(라이트박스)는 언제나 원본 전체예요. 배역 사진이 없어 프로필 사진으로 대신할 때는 가운데 기준이에요.',
  CROP_NOTE_WIDE:
    '고른 비율은 모바일·PC 모두 똑같이 적용돼요. 크게 보기(라이트박스)는 언제나 원본 전체예요.',
  CROP_LOADING: '사진을 여는 중…',
  CROP_LOAD_FAILED: '사진을 열지 못했어요. 닫고 다시 시도해 주세요.',
  CROP_CANCEL: '취소',
  CROP_SAVE: '저장',
  CROP_SAVED: '보이는 위치를 저장했어요',
  /** (U48) 홈페이지 미리보기 — §25.9(30분 토큰) */
  PREVIEW_BUTTON: '홈페이지 미리보기',
  PREVIEW_HELP: '공개 전 모습을 새 탭에서 봅니다. 링크는 30분 뒤 만료돼요.',
  PREVIEW_OPENED: '새 탭에서 미리보기를 열었어요. 링크는 30분 뒤 만료돼요.',
  PREVIEW_NO_CLIENT_URL:
    '홈페이지 주소(CLIENT_PUBLIC_URL)가 설정되지 않아 미리보기를 열 수 없어요.',
  PREVIEW_POPUP_BLOCKED:
    '새 탭이 막혔어요. 브라우저의 팝업 차단을 풀고 다시 눌러 주세요.',
} as const;
