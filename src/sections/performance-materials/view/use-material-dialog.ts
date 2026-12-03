'use client';

// ----------------------------------------------------------------------
// SCR-TM2 자료 추가·수정 다이얼로그 ViewModel(designer §3·§4.2). JSX 없음.
// - 폼 값·떠난 필드·제출 여부를 들고, 오류는 제출·blur 때 보인다(AC-3). 화면 검증을 통과해야 요청한다.
// - 저장 실패: 4xx 서버 문구·네트워크/5xx 안내는 폼 안 Alert(입력 유지), 404 MAT_001 은 닫고 스낵바(목록은 훅이 다시 조회).
// - 수정으로 종류가 바뀌면 PATCH 성공 뒤 그 자료를 새 종류 묶음 끝에 둔 전체 목록으로 순서를 저장한다(지휘자 결정 3).
// ----------------------------------------------------------------------
import { useState } from 'react';

import {
  toMaterialCreateRequest,
  toMaterialFormInput,
  toMaterialPatchRequest,
} from '@/src/api/performance-materials-mapper';
import {
  useCreateMaterial,
  usePatchMaterial,
} from '@/src/api/performance-materials-queries';
import type { AppSnackbar } from '@/src/hooks/use-app-snackbar';
import {
  EMPTY_MATERIAL_FORM,
  firstMaterialErrorField,
  hasMaterialFormErrors,
  toMaterialSaveFailure,
  toVisibleMaterialErrors,
  UNTOUCHED_MATERIAL_FORM,
  validateMaterialForm,
  type MaterialFormErrors,
  type MaterialFormField,
  type MaterialFormTouched,
} from '@/src/sections/performance-materials/utils/material-form';
import { moveToGroupEnd } from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_COMMON } from '@/src/shared/messages/common';
import type {
  AdminMaterial,
  MaterialFormInput,
  MaterialKind,
} from '@/src/types/performance-materials';

export interface MaterialDialogState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  form: MaterialFormInput;
  errors: MaterialFormErrors;
  /** 보이는 오류 중 화면 순서로 첫 필드 — 제출 실패 때 포커스 대상 */
  firstErrorField: MaterialFormField | null;
  /** 제출할 때마다 1 증가 — 화면이 첫 오류 필드로 포커스를 옮기는 신호 */
  submitCount: number;
  isSubmitting: boolean;
  serverError: string | null;
  onChange: <K extends keyof MaterialFormInput>(
    field: K,
    value: MaterialFormInput[K]
  ) => void;
  onBlur: (field: MaterialFormField) => void;
  onSubmit: () => void;
  onClose: () => void;
}

interface UseMaterialDialogOptions {
  performanceId: string;
  items: AdminMaterial[];
  snackbar: AppSnackbar;
  /** 종류가 바뀐 뒤 순서 저장(펼친 전체 id) */
  onReorder: (materialIds: string[]) => void;
}

type DialogTarget =
  { mode: 'create' } | { mode: 'edit'; material: AdminMaterial } | null;

export function useMaterialDialog({
  performanceId,
  items,
  snackbar,
  onReorder,
}: UseMaterialDialogOptions) {
  const create = useCreateMaterial(performanceId);
  const patch = usePatchMaterial();
  const [target, setTarget] = useState<DialogTarget>(null);
  const [form, setForm] = useState<MaterialFormInput>(EMPTY_MATERIAL_FORM);
  const [touched, setTouched] = useState<MaterialFormTouched>(
    UNTOUCHED_MATERIAL_FORM
  );
  const [submitCount, setSubmitCount] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const isSubmitting = create.isPending || patch.isPending;

  const open = (
    next: Exclude<DialogTarget, null>,
    value: MaterialFormInput
  ) => {
    setTarget(next);
    setForm(value);
    setTouched(UNTOUCHED_MATERIAL_FORM);
    setSubmitCount(0);
    setServerError(null);
  };
  const close = () => {
    setTarget(null);
    setServerError(null);
  };
  const saved = () => {
    close();
    snackbar.success(MSG_COMMON.SAVED);
  };
  const fail = (error: unknown) => {
    const failure = toMaterialSaveFailure(error);
    if (failure.type === 'dialog') setServerError(failure.message);
    if (failure.type === 'gone') {
      close();
      snackbar.error(failure.message);
    }
  };

  const submit = () => {
    setSubmitCount((count) => count + 1);
    if (isSubmitting || target === null) return;
    if (hasMaterialFormErrors(validateMaterialForm(form)) || !form.kind) return;
    const input = { ...form, kind: form.kind as MaterialKind };
    setServerError(null);
    if (target.mode === 'create') {
      create.mutate(toMaterialCreateRequest(input), {
        onSuccess: saved,
        onError: fail,
      });
      return;
    }
    const before = target.material;
    const body = toMaterialPatchRequest(before, input);
    if (Object.keys(body).length === 0) return close();
    // 순서 계산은 요청 시점 목록으로 — 수정 대상만 새 종류로 옮긴다(id 집합은 같다)
    const snapshot = items;
    patch.mutate(
      { id: before.id, body },
      {
        onSuccess: (updated) => {
          saved();
          if (body.kind === undefined) return;
          const ids = moveToGroupEnd(snapshot, updated.id, updated.kind);
          if (ids) onReorder(ids);
        },
        onError: fail,
      }
    );
  };

  const errors = toVisibleMaterialErrors(
    validateMaterialForm(form),
    touched,
    submitCount > 0
  );

  const state: MaterialDialogState = {
    isOpen: target !== null,
    mode: target?.mode ?? 'create',
    form,
    errors,
    firstErrorField: firstMaterialErrorField(errors),
    submitCount,
    isSubmitting,
    serverError,
    onChange: (field, value) =>
      setForm((prev) => ({ ...prev, [field]: value })),
    onBlur: (field) => setTouched((prev) => ({ ...prev, [field]: true })),
    onSubmit: submit,
    onClose: () => {
      if (!isSubmitting) close();
    },
  };

  return {
    state,
    onOpenCreate: () => open({ mode: 'create' }, EMPTY_MATERIAL_FORM),
    onOpenEdit: (material: AdminMaterial) =>
      open({ mode: 'edit', material }, toMaterialFormInput(material)),
  };
}
