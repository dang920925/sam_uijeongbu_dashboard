// ----------------------------------------------------------------------
// 준비 상태 알림(design §6 SCR-D11 콘텐츠 1 · §6.1b) — missingFields(계약 필드명) → 한국어 항목.
// - 공연 단위 항목: 예매 설정 빈 칸(예매 설정 응답) + (U41) `basePrice`·`samRelatedPrice`(기본가·SAM 관계자가 없음 —
//   회차 응답에 섞여 옴)는 한 번만, 회차 필드는 회차마다 세어 "예매 오픈 시각(회차 4개)"(designer 시안 not-ready 순서).
// - 회차가 없으면 알림을 숨긴다(designer §13.7.3 1.4 empty — 회차 0 이면 info 문구가 거짓, §13.5 6 사용자 확인 대상).
// - 모르는 필드 이름은 이름 그대로 보인다(감추지 않음).
// - (U67) 입금 기한 방식이 '공연 전날 밤 12시까지'면 알림에 그 방식을 한 줄 적는다(DAY_BEFORE 면 서버가
//   depositDeadlineHours 를 missingFields 에 넣지 않는다).
// - (U66) 공연 단위 빈 칸(예매 설정·가격)이 있으면 알림에 "어디서 채우는지" 한 줄과 카드로 가는 링크를 붙이고,
//   회차 행 빈 칸에도 '예매 설정'·'가격'을 묶음 이름으로 적는다(회차만 고쳐서는 '준비 중'이 안 풀리는 이유가 보이게).
// ----------------------------------------------------------------------
import { MSG_D11 } from '@/src/shared/messages/d11';
import type { DepositDeadlineMode } from '@/src/types/booking';

/** develop §11.3 state ① 의 공연 설정 필드(계약 순서) */
export const POLICY_FIELDS = [
  'depositBank',
  'depositAccountNumber',
  'depositAccountHolder',
  'maxTicketsPerBooking',
  'depositDeadlineHours',
  'refundPolicyText',
] as const;

/** 회차 응답에 오지만 공연 단위인 필드(U41 가격 두 개 — 표시 순서) */
export const PRICE_FIELDS = ['basePrice', 'samRelatedPrice'] as const;

/** 회차 필드 표시 순서 */
const SHOW_FIELD_ORDER = ['totalSeats', 'bookingOpenAt', 'seatMap'];

/** (U66) 알림 링크 대상 카드 앵커 id */
export const READINESS_ANCHOR = {
  policy: 'booking-policy',
  price: 'booking-price',
} as const;

export interface ReadinessLink {
  href: string;
  label: string;
}

export interface ReadinessNotice {
  tone: 'warning' | 'info';
  message: string;
  /** (U66) 공연 단위 빈 칸이 어디서 채우는지 — 없으면 빈 배열 */
  hints: string[];
  links: ReadinessLink[];
}

const isPerformanceField = (field: string) =>
  (PRICE_FIELDS as readonly string[]).includes(field) ||
  (POLICY_FIELDS as readonly string[]).includes(field);

const labelOf = (labels: Record<string, string>, field: string) =>
  labels[field] ?? field;

/** 회차 한 개의 빈 회차 필드(공연 단위 필드 제외) — 표시 순서로 */
export function showOnlyMissingFields(missingFields: string[]): string[] {
  const own = missingFields.filter((field) => !isPerformanceField(field));
  const rank = (field: string) => {
    const index = SHOW_FIELD_ORDER.indexOf(field);
    return index === -1 ? SHOW_FIELD_ORDER.length : index;
  };
  return [...new Set(own)].sort((a, b) => rank(a) - rank(b));
}

const hasAny = (fields: string[], group: readonly string[]) =>
  fields.some((field) => group.includes(field));

/** 회차 행 "빈 칸: 오픈 시각, 예매 설정" — 공연 단위는 카드 이름 하나로 묶는다. 없으면 null */
export function toRowMissingText(missingFields: string[]): string | null {
  const items = [
    ...showOnlyMissingFields(missingFields).map((field) =>
      labelOf(MSG_D11.ROW_MISSING_LABEL, field)
    ),
    ...(hasAny(missingFields, POLICY_FIELDS)
      ? [MSG_D11.ROW_MISSING_POLICY]
      : []),
    ...(hasAny(missingFields, PRICE_FIELDS) ? [MSG_D11.ROW_MISSING_PRICE] : []),
  ];
  if (items.length === 0) return null;
  return MSG_D11.ROW_MISSING(items.join(MSG_D11.LIST_SEPARATOR));
}

export function buildReadinessNotice(
  policyMissingFields: string[],
  showsMissingFields: string[][],
  /** (U67) 입금 기한 방식 — '공연 전날 밤 12시까지'면 알림에 한 줄 덧붙인다 */
  deadlineMode: DepositDeadlineMode = 'HOURS'
): ReadinessNotice | null {
  if (showsMissingFields.length === 0) return null;
  const modeHints =
    deadlineMode === 'DAY_BEFORE' ? [MSG_D11.NOTICE_DEADLINE_DAY_BEFORE] : [];
  // 예매 설정 응답 + 회차 응답에 섞여 온 공연 설정 필드(둘 중 하나라도 비었다고 하면 보인다)
  const policyItems = POLICY_FIELDS.filter(
    (field) =>
      policyMissingFields.includes(field) ||
      showsMissingFields.some((fields) => fields.includes(field))
  ).map((field) => labelOf(MSG_D11.MISSING_LABEL, field));

  const tierItems = PRICE_FIELDS.filter((field) =>
    showsMissingFields.some((fields) => fields.includes(field))
  ).map((field) => labelOf(MSG_D11.MISSING_LABEL, field));

  const counts = new Map<string, number>();
  for (const fields of showsMissingFields) {
    for (const field of showOnlyMissingFields(fields)) {
      counts.set(field, (counts.get(field) ?? 0) + 1);
    }
  }
  const showItems = showOnlyMissingFields([...counts.keys()]).map((field) =>
    MSG_D11.NOTICE_SHOW_COUNT(
      labelOf(MSG_D11.MISSING_LABEL, field),
      counts.get(field) ?? 0
    )
  );

  const items = [...policyItems, ...tierItems, ...showItems];
  if (items.length > 0) {
    const needPolicy = policyItems.length > 0;
    const needPrice = tierItems.length > 0;
    return {
      tone: 'warning',
      message: MSG_D11.NOTICE_MISSING(items.join(MSG_D11.LIST_SEPARATOR)),
      hints: [
        ...(needPolicy ? [MSG_D11.NOTICE_WHERE_POLICY] : []),
        ...(needPrice ? [MSG_D11.NOTICE_WHERE_PRICE] : []),
        ...modeHints,
      ],
      links: [
        ...(needPolicy
          ? [
              {
                href: `#${READINESS_ANCHOR.policy}`,
                label: MSG_D11.NOTICE_GO_POLICY,
              },
            ]
          : []),
        ...(needPrice
          ? [
              {
                href: `#${READINESS_ANCHOR.price}`,
                label: MSG_D11.NOTICE_GO_PRICE,
              },
            ]
          : []),
      ],
    };
  }
  return {
    tone: 'info',
    message: MSG_D11.NOTICE_READY,
    hints: modeHints,
    links: [],
  };
}
