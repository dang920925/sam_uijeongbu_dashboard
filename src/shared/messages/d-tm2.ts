// ----------------------------------------------------------------------
// SCR-TM2 공연 상세 '자료실' 탭 문구(MSG-TM2-*) — 화면은 식별자만 인용한다(가이드 §11.9).
// 근거: team-materials designer.md §3 SCR-TM2 · §4.2 · project-manager-design.md SCR-TM2(제안 문구) ·
// develop §2 오류 문구(MAT_*·https 검증). "(자체)" 표시는 근거 문서에 없어 front-end 가 정한 문구다.
// ----------------------------------------------------------------------
import { MATERIAL_RULES } from '@/src/types/performance-materials';

export const MSG_TM2 = {
  /** 카드 제목 — design SCR-TM2 머리 "자료실"(제안) */
  TITLE: '자료실',
  /** 카드 부제 — designer §3 "9개 · 작품당 최대 100개"(J-TM4) */
  SUBTITLE: (count: number) =>
    `${count}개 · 작품당 최대 ${MATERIAL_RULES.maxCountPerPerformance}개`,
  /** 머리 버튼 — design SCR-TM2 "자료 추가"(제안) */
  ADD: '자료 추가',

  /** 안내 Alert 두 문장 — designer §3(기획 제안을 지휘자 요청 취지로 다듬음, S-tm-01) */
  NOTICE_LOGIN:
    '배우는 이 작품 팀 계정으로 홈페이지 연습실에 로그인해야 자료 목록을 볼 수 있어요.',
  NOTICE_SHARE:
    "드라이브 공유가 '링크가 있는 모든 사용자'이면, 주소를 받은 사람은 누구나 로그인 없이 파일을 열 수 있어요. 팀만 봐야 하는 파일은 드라이브에서 공유 범위를 확인해 주세요.",

  /** 표 — designer §3 열(종류 열은 묶음 머리로 옮김 — plan §5-2 지휘자 결정) */
  TABLE_ARIA: '자료 목록',
  COL_ORDER: '순서',
  COL_TITLE: '이름',
  COL_URL: '주소',
  COL_ACTIONS: '관리',
  /** 묶음 머리 개수(자체 — designer 부제 "n개" 표기와 같게) */
  GROUP_COUNT: (count: number) => `${count}개`,
  /** 주소 옆 "열기"(designer §3) · 새 탭 안내 aria(자체) */
  OPEN: '열기',
  OPEN_ARIA: (title: string) => `${title} 열기 (새 탭)`,
  /** 행 버튼 aria-label — designer §3 "위로 — <이름>"·"아래로 — <이름>"·"<이름> 수정"·"<이름> 삭제" */
  MOVE_UP_ARIA: (title: string) => `위로 — ${title}`,
  MOVE_DOWN_ARIA: (title: string) => `아래로 — ${title}`,
  EDIT_ARIA: (title: string) => `${title} 수정`,
  DELETE_ARIA: (title: string) => `${title} 삭제`,

  /** 빈 상태 — design SCR-TM2(제안) */
  EMPTY: '등록된 자료가 없습니다. 자료 추가로 드라이브 주소를 넣어주세요.',

  /** 다이얼로그 — 추가 제목은 버튼과 같은 말, 수정 제목(자체) */
  DIALOG_ADD: '자료 추가',
  DIALOG_EDIT: '자료 수정',
  FIELD_KIND: '종류',
  /** 종류 고르기 전 자리표시(자체) */
  FIELD_KIND_PH: '종류 선택',
  FIELD_TITLE: '이름',
  /** designer §3 placeholder */
  FIELD_TITLE_PH: '예) Requiem MR-A',
  FIELD_URL: '주소',
  FIELD_URL_PH: 'https://drive.google.com/…',
  /** 주소 도움말 — designer §3·§8-4(자체 문구, 사용자 확인 시 변경 가능) */
  FIELD_URL_HELP: "드라이브에서 '링크 복사'로 받은 주소를 붙여 넣어 주세요.",
  /** 이름 글자 수 n/100 — designer §3 카운터 */
  TITLE_COUNTER: (length: number) =>
    `${length}/${MATERIAL_RULES.titleMaxLength}`,

  /** 검증 문구 — 종류 빈 값(자체) */
  KIND_REQUIRED: '종류를 선택해주세요.',
  /** 이름 빈 값 — designer §3(D14 ROLE_NAME_REQUIRED 결) */
  TITLE_REQUIRED: '이름을 입력해주세요.',
  /** 이름 101자 이상(자체 — 주소 2000자 문구와 같은 결) */
  TITLE_TOO_LONG: `이름은 ${MATERIAL_RULES.titleMaxLength}자까지 입력할 수 있어요.`,
  /** https 아님·빈 값 — develop §2 서버 검증 문구 그대로 */
  URL_HTTPS: 'https:// 로 시작하는 주소를 입력해주세요.',
  /** 2001자 이상 — designer §3(자체 문구) */
  URL_TOO_LONG: `주소는 ${MATERIAL_RULES.urlMaxLength}자까지 입력할 수 있어요.`,

  /** 저장 중 버튼 — designer §4.2 "스피너 + 저장 중..." */
  SAVING: '저장 중...',
  /** 네트워크·5xx — designer §4.2·§8-4(자체 문구) */
  SAVE_FAILED: '저장하지 못했어요. 잠시 후 다시 시도해주세요.',

  /** 삭제 확인 — design SCR-TM2(제안) */
  DELETE_CONFIRM:
    '이 자료를 목록에서 지울까요? 드라이브 파일은 지워지지 않아요.',
  /** 삭제 성공 스낵바(자체 — 다른 화면 "…을 삭제했습니다." 결) */
  DELETED: '자료를 삭제했습니다.',
} as const;
