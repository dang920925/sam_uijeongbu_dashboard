// ----------------------------------------------------------------------
// 회차 고르기·표기 — 기본 회차 = `?showId=` → 기기에 기억한 회차 → 지금 시각과 가장 가까운 회차(design SCR-D13 ①).
// (U75) 공연 드롭다운 + 회차 탭(6개 이하)·드롭다운(7개 이상) — 회차를 공연별로 묶고, 공연을 바꾸면 그 공연에서 지금과 가장
// 가까운 회차를 고른다. 공연은 거르지 않는다(사용자 결정 2026-11-30 — 당일 예매를 꺼도 입장 체크는 그 회차를 보여야 한다).
// 회차 날짜·시각은 KST 달력 값(YYYY-MM-DD · HH:mm).
// ----------------------------------------------------------------------
import type { AdmissionShow } from '@/src/api/admission-mapper';

const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 회차를 탭으로 보이는 최대 개수 — 넘으면 드롭다운(U75) */
export const SHOW_TABS_MAX = 6;

/** 'YYYY-MM-DD' + 'HH:mm' → "12/12 14:00" */
export function formatShowWhen(showDate: string, startTime: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(showDate);
  const time = startTime.slice(0, 5);
  return m ? `${Number(m[1])}/${Number(m[2])} ${time}` : time;
}

/** 'YYYY-MM-DD' + 'HH:mm' → "12/12(토) 14:00" — 회차 탭·드롭다운(U75) */
export function formatShowWhenWithDay(
  showDate: string,
  startTime: string
): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(showDate);
  const time = startTime.slice(0, 5);
  if (!m) return time;
  const day = WEEKDAYS[new Date(`${showDate}T00:00:00Z`).getUTCDay()];
  return `${Number(m[1])}/${Number(m[2])}(${day}) ${time}`;
}

/** 회차 시작 시각(ms) — KST 벽시계 */
export function showStartMs(
  show: Pick<AdmissionShow, 'showDate' | 'startTime'>
) {
  return Date.parse(`${show.showDate}T${show.startTime.slice(0, 5)}:00+09:00`);
}

export function pickShowId(
  shows: AdmissionShow[],
  options: { requested: string | null; stored: string | null; now: number }
): string | null {
  if (shows.length === 0) return null;
  const has = (id: string | null) =>
    id !== null && shows.some((show) => show.id === id);
  if (has(options.requested)) return options.requested;
  if (has(options.stored)) return options.stored;
  return closestShowId(shows, options.now);
}

/** 지금 시각과 가장 가까운 회차(같으면 앞 회차) — 없으면 null */
export function closestShowId(
  shows: Pick<AdmissionShow, 'id' | 'showDate' | 'startTime'>[],
  now: number
): string | null {
  if (shows.length === 0) return null;
  return shows.reduce((best, show) =>
    Math.abs(showStartMs(show) - now) < Math.abs(showStartMs(best) - now)
      ? show
      : best
  ).id;
}

export interface AdmissionPerformanceGroup {
  /** performanceId(옛 서버처럼 비어 오면 공연명) */
  key: string;
  title: string;
  shows: AdmissionShow[];
}

/** 회차를 공연별로 묶는다 — 공연 순서·공연 안 회차 순서는 받은 순서(서버 날짜·시각 asc) 그대로 */
export function groupShowsByPerformance(
  shows: AdmissionShow[]
): AdmissionPerformanceGroup[] {
  const groups: AdmissionPerformanceGroup[] = [];
  for (const show of shows) {
    const key = show.performanceId ?? show.performanceTitle;
    const group = groups.find((g) => g.key === key);
    if (group) group.shows.push(show);
    else groups.push({ key, title: show.performanceTitle, shows: [show] });
  }
  return groups;
}

/** 갱신 시각(ms) → KST "HH:mm" */
export function formatKstClock(ms: number): string {
  const d = new Date(ms + 9 * 60 * 60 * 1000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
