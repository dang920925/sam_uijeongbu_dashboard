'use client';

// ----------------------------------------------------------------------
// (U66) "모든 회차에 한 번에 적용" 다이얼로그 ViewModel. JSX 없음.
// - 열 때의 시각으로 기본 제외(지난 회차·종료)를 정하고, 나머지는 모두 고른 상태로 시작한다.
// - 칸에 값을 넣으면 그 항목의 "바꾸기" 체크가 저절로 켜진다(고른 항목만 보낸다).
// - 저장: 고른 회차마다 PATCH 를 차례로(진행 n/m). 전부 성공 → 닫고 스낵바.
//   일부 실패 → 성공한 것은 그대로 두고(되돌리지 않음) 실패 회차·서버 문구를 창 안에 나열, 선택을 실패 회차로 좁혀
//   "다시 시도"가 실패한 것만 보내게 한다. 끝나면 목록을 다시 받는다(useSaveShowsBulk onSettled).
// ----------------------------------------------------------------------
import { useState } from 'react';

import type { Show } from '@/src/api/show-mapper';
import { useSaveShowsBulk } from '@/src/api/show-queries';
import { useAppSnackbar } from '@/src/hooks/use-app-snackbar';
import {
  bulkExcludeReason,
  defaultBulkSelection,
  EMPTY_SHOW_BULK_FORM,
  hasShowBulkError,
  NO_SHOW_BULK_ERRORS,
  nowKstParts,
  toShowBulkPatch,
  validateShowBulkForm,
  type BulkBookingMode,
  type ShowBulkErrors,
  type ShowBulkForm,
} from '@/src/sections/performance-shows/utils/show-bulk';
import { formatShowDate } from '@/src/sections/performance-shows/utils/show-row';
import { MSG_D11 } from '@/src/shared/messages/d11';
import { toApiErrorMessage } from '@/src/utils/api-error-message';

export type ShowBulkTextField =
  'totalSeats' | 'openDate' | 'openTime' | 'venue';
export type ShowBulkApplyKey = 'applySeats' | 'applyOpenAt' | 'applyVenue';

const APPLY_OF: Record<ShowBulkTextField, ShowBulkApplyKey> = {
  totalSeats: 'applySeats',
  openDate: 'applyOpenAt',
  openTime: 'applyOpenAt',
  venue: 'applyVenue',
};

export interface ShowBulkTarget {
  id: string;
  label: string;
  /** 기본 제외 이유 라벨(지난 회차·종료) — 없으면 null */
  reasonLabel: string | null;
  isSelected: boolean;
}

export interface ShowBulkDialogState {
  isOpen: boolean;
  form: ShowBulkForm;
  errors: ShowBulkErrors;
  seatsLocked: boolean;
  targets: ShowBulkTarget[];
  selectedCount: number;
  countText: string;
  hasExcluded: boolean;
  isSubmitting: boolean;
  progressText: string | null;
  submitLabel: string;
  /** 일부 실패 요약 + 실패 회차 줄 */
  failureSummary: string | null;
  failureLines: string[];
  onOpen: () => void;
  onClose: () => void;
  onFieldChange: (field: ShowBulkTextField, value: string) => void;
  onApplyChange: (key: ShowBulkApplyKey, checked: boolean) => void;
  onOpenNow: () => void;
  onBookingChange: (mode: BulkBookingMode) => void;
  onTargetToggle: (id: string, checked: boolean) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onSubmit: () => void;
}

const showLabel = (show: Show) =>
  `${formatShowDate(show.showDate)} ${show.startTime}`;

export function useShowBulkDialog(
  shows: Show[],
  seatsLocked: boolean
): ShowBulkDialogState {
  const snackbar = useAppSnackbar();
  const bulk = useSaveShowsBulk();
  const [isOpen, setIsOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<Date | null>(null);
  const [form, setForm] = useState<ShowBulkForm>(EMPTY_SHOW_BULK_FORM);
  const [errors, setErrors] = useState<ShowBulkErrors>(NO_SHOW_BULK_ERRORS);
  const [selected, setSelected] = useState<string[]>([]);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  /** 실패 회차 — 라벨은 보낼 때 적어 둔다(404 로 목록에서 사라져도 날짜·시각이 보이게) */
  const [failures, setFailures] = useState<
    { id: string; label: string; message: string }[]
  >([]);
  const [okCount, setOkCount] = useState(0);
  const isSubmitting = bulk.isPending || progress !== null;

  const selectedIds = shows
    .filter((show) => selected.includes(show.id))
    .map((show) => show.id);
  const now = openedAt ?? new Date(0);
  const targets: ShowBulkTarget[] = shows.map((show) => {
    const reason = bulkExcludeReason(show, now);
    return {
      id: show.id,
      label: showLabel(show),
      reasonLabel:
        reason === 'completed'
          ? MSG_D11.BULK_REASON_COMPLETED
          : reason === 'past'
            ? MSG_D11.BULK_REASON_PAST
            : null,
      isSelected: selected.includes(show.id),
    };
  });

  const clearFormError = () =>
    setErrors((prev) => (prev.form ? { ...prev, form: null } : prev));

  const handleSubmit = () => {
    if (isSubmitting) return;
    const nextErrors = validateShowBulkForm(
      form,
      seatsLocked,
      selectedIds.length
    );
    setErrors(nextErrors);
    if (hasShowBulkError(nextErrors)) return;
    const patch = toShowBulkPatch(form, seatsLocked);
    const labels = new Map(shows.map((show) => [show.id, showLabel(show)]));
    const total = selectedIds.length;
    setFailures([]);
    setProgress({ done: 0, total });
    bulk
      .mutateAsync({
        ids: selectedIds,
        patch,
        onProgress: (done) => setProgress({ done, total }),
      })
      .then((results) => {
        const failed = results.filter((result) => result.error !== null);
        if (failed.length === 0) {
          setIsOpen(false);
          snackbar.success(MSG_D11.BULK_DONE(total));
          return;
        }
        setOkCount(total - failed.length);
        setFailures(
          failed.map((result) => ({
            id: result.id,
            label: labels.get(result.id) ?? result.id,
            message: toApiErrorMessage(result.error),
          }))
        );
        setSelected(failed.map((result) => result.id));
      })
      .catch((error: unknown) => snackbar.error(toApiErrorMessage(error)))
      .finally(() => setProgress(null));
  };

  const failureLines = failures.map((failure) =>
    MSG_D11.BULK_FAILED_ITEM(failure.label, failure.message)
  );

  return {
    isOpen,
    form,
    errors,
    seatsLocked,
    targets,
    selectedCount: selectedIds.length,
    countText: MSG_D11.BULK_TARGETS_COUNT(selectedIds.length, shows.length),
    hasExcluded: targets.some((target) => target.reasonLabel !== null),
    isSubmitting,
    progressText: progress
      ? MSG_D11.BULK_PROGRESS(progress.done, progress.total)
      : null,
    submitLabel: MSG_D11.BULK_SUBMIT(selectedIds.length),
    failureSummary:
      failures.length > 0
        ? MSG_D11.BULK_PARTIAL(okCount, failures.length)
        : null,
    failureLines,
    onOpen: () => {
      const at = new Date();
      setOpenedAt(at);
      setForm(EMPTY_SHOW_BULK_FORM);
      setErrors(NO_SHOW_BULK_ERRORS);
      setFailures([]);
      setSelected(defaultBulkSelection(shows, at));
      setIsOpen(true);
    },
    onClose: () => {
      if (!isSubmitting) setIsOpen(false);
    },
    onFieldChange: (field, value) => {
      setForm((prev) => ({ ...prev, [field]: value, [APPLY_OF[field]]: true }));
      const errorKey =
        field === 'openDate' || field === 'openTime' ? 'openAt' : field;
      setErrors((prev) => ({ ...prev, [errorKey]: null, form: null }));
    },
    onApplyChange: (key, checked) => {
      setForm((prev) => ({ ...prev, [key]: checked }));
      if (!checked) {
        const errorKey =
          key === 'applySeats'
            ? 'totalSeats'
            : key === 'applyOpenAt'
              ? 'openAt'
              : 'venue';
        setErrors((prev) => ({ ...prev, [errorKey]: null }));
      }
      clearFormError();
    },
    onOpenNow: () => {
      const { date, time } = nowKstParts(new Date());
      setForm((prev) => ({
        ...prev,
        openDate: date,
        openTime: time,
        applyOpenAt: true,
      }));
      setErrors((prev) => ({ ...prev, openAt: null, form: null }));
    },
    onBookingChange: (mode) => {
      setForm((prev) => ({ ...prev, booking: mode }));
      clearFormError();
    },
    onTargetToggle: (id, checked) => {
      setSelected((prev) =>
        checked ? [...prev, id] : prev.filter((item) => item !== id)
      );
      clearFormError();
    },
    onSelectAll: () => {
      setSelected(shows.map((show) => show.id));
      clearFormError();
    },
    onSelectNone: () => setSelected([]),
    onSubmit: handleSubmit,
  };
}
