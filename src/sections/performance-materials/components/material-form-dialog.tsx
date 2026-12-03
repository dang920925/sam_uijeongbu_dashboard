'use client';

// ----------------------------------------------------------------------
// SCR-TM2 자료 추가·수정 다이얼로그(AdminDialog 512, xs 전체 화면 — designer §3·§4.2).
// 필드: 종류*(select, 기본값 없음) · 이름*(n/100) · 주소*(https, 2000자, 도움말). 첫 필드(종류)에 포커스.
// 오류는 제출·blur 때 필드 아래(aria-invalid + aria-describedby), 제출 실패면 첫 오류 필드로 포커스.
// 저장 중: 입력·취소·닫기·ESC·바깥 클릭 막음, 저장 버튼 스피너 + "저장 중...". 서버 실패는 폼 안 error Alert.
// 폼 값·오류는 ViewModel(use-material-dialog)이 들고 props 로 받는다.
// ----------------------------------------------------------------------
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useEffect, useId, useRef } from 'react';

import { AdminDialog } from '@/src/components/admin-dialog';
import { FormField } from '@/src/components/form-field';
import { Typo } from '@/src/components/typo';
import type { MaterialFormField } from '@/src/sections/performance-materials/utils/material-form';
import type { MaterialDialogState } from '@/src/sections/performance-materials/view/use-material-dialog';
import { MSG_COMMON } from '@/src/shared/messages/common';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import {
  MATERIAL_KIND_LABEL,
  MATERIAL_KINDS,
  type MaterialKind,
} from '@/src/types/performance-materials';

interface MaterialFormDialogProps {
  dialog: MaterialDialogState;
}

interface FieldMessageProps {
  id: string;
  error: string | null;
  helper?: string;
  counter?: string;
}

/** 필드 아래 줄 — 왼쪽 오류(없으면 도움말) · 오른쪽 글자 수(designer 시안 add-error) */
function FieldMessage({ id, error, helper, counter }: FieldMessageProps) {
  if (!error && !helper && !counter) return null;
  return (
    <div className='flex items-start justify-between gap-2'>
      {error ? (
        <Typo.Caption.Regular id={id} color='error.main' role='alert'>
          {error}
        </Typo.Caption.Regular>
      ) : (
        <Typo.Caption.Regular id={id} color='text.secondary'>
          {helper ?? ''}
        </Typo.Caption.Regular>
      )}
      {counter ? (
        <Typo.Caption.Regular color='text.secondary' sx={{ flexShrink: 0 }}>
          {counter}
        </Typo.Caption.Regular>
      ) : null}
    </div>
  );
}

export function MaterialFormDialog({ dialog }: MaterialFormDialogProps) {
  const kindId = useId();
  const kindLabelId = useId();
  const titleId = useId();
  const urlId = useId();
  const kindMessageId = useId();
  const titleMessageId = useId();
  const urlMessageId = useId();
  const fieldRefs = useRef<Record<MaterialFormField, HTMLDivElement | null>>({
    kind: null,
    title: null,
    url: null,
  });
  const { submitCount, firstErrorField, errors, form, isSubmitting } = dialog;

  // 제출했는데 화면 검증에 걸리면 첫 오류 필드로 포커스(designer §4.2)
  useEffect(() => {
    if (submitCount === 0 || !firstErrorField) return;
    const wrapper = fieldRefs.current[firstErrorField];
    wrapper
      ?.querySelector<HTMLElement>(
        '[role="combobox"], input:not([aria-hidden="true"]), textarea'
      )
      ?.focus();
    // submitCount 가 바뀔 때(제출할 때)만 옮긴다 — 입력 중에는 건드리지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitCount]);

  const describedBy = (error: string | null, messageId: string) =>
    error ? messageId : undefined;

  return (
    <AdminDialog
      open={dialog.isOpen}
      title={
        dialog.mode === 'create' ? MSG_TM2.DIALOG_ADD : MSG_TM2.DIALOG_EDIT
      }
      onClose={dialog.onClose}
      onSubmit={dialog.onSubmit}
      errorMessage={dialog.serverError}
      isBusy={isSubmitting}
      actions={
        <>
          <Button
            variant='outlined'
            color='inherit'
            onClick={dialog.onClose}
            disabled={isSubmitting}
          >
            {MSG_COMMON.CANCEL}
          </Button>
          <Button
            type='submit'
            variant='contained'
            disabled={isSubmitting}
            startIcon={
              isSubmitting ? (
                <CircularProgress size={16} color='inherit' />
              ) : undefined
            }
          >
            {isSubmitting ? MSG_TM2.SAVING : MSG_COMMON.SAVE}
          </Button>
        </>
      }
    >
      <div
        ref={(node) => {
          fieldRefs.current.kind = node;
        }}
      >
        <FormField
          label={MSG_TM2.FIELD_KIND}
          htmlFor={kindId}
          labelId={kindLabelId}
          required
        >
          <TextField
            id={kindId}
            select
            value={form.kind ?? ''}
            error={Boolean(errors.kind)}
            disabled={isSubmitting}
            autoFocus
            onChange={(e) =>
              dialog.onChange('kind', e.target.value as MaterialKind)
            }
            onBlur={(e) => {
              // 목록을 열 때도 blur 가 온다 — 목록(listbox)으로 옮겨 간 것은 떠난 것으로 치지 않는다
              const next = e.relatedTarget as HTMLElement | null;
              if (!next?.closest('[role="listbox"]')) dialog.onBlur('kind');
            }}
            slotProps={{
              select: {
                displayEmpty: true,
                renderValue: (value) =>
                  value ? (
                    MATERIAL_KIND_LABEL[value as MaterialKind]
                  ) : (
                    <Typo.Body.Regular color='text.secondary'>
                      {MSG_TM2.FIELD_KIND_PH}
                    </Typo.Body.Regular>
                  ),
                SelectDisplayProps: {
                  'aria-labelledby': kindLabelId,
                  'aria-invalid': Boolean(errors.kind),
                  'aria-describedby': describedBy(errors.kind, kindMessageId),
                } as object,
              },
            }}
          >
            {MATERIAL_KINDS.map((kind) => (
              <MenuItem key={kind} value={kind}>
                {MATERIAL_KIND_LABEL[kind]}
              </MenuItem>
            ))}
          </TextField>
          <FieldMessage id={kindMessageId} error={errors.kind} />
        </FormField>
      </div>
      <div
        ref={(node) => {
          fieldRefs.current.title = node;
        }}
      >
        <FormField label={MSG_TM2.FIELD_TITLE} htmlFor={titleId} required>
          <TextField
            id={titleId}
            value={form.title}
            placeholder={MSG_TM2.FIELD_TITLE_PH}
            error={Boolean(errors.title)}
            disabled={isSubmitting}
            onChange={(e) => dialog.onChange('title', e.target.value)}
            onBlur={() => dialog.onBlur('title')}
            slotProps={{
              htmlInput: {
                'aria-describedby': describedBy(errors.title, titleMessageId),
              },
            }}
          />
          <FieldMessage
            id={titleMessageId}
            error={errors.title}
            counter={MSG_TM2.TITLE_COUNTER(form.title.length)}
          />
        </FormField>
      </div>
      <div
        ref={(node) => {
          fieldRefs.current.url = node;
        }}
      >
        <FormField label={MSG_TM2.FIELD_URL} htmlFor={urlId} required>
          <TextField
            id={urlId}
            type='url'
            value={form.url}
            placeholder={MSG_TM2.FIELD_URL_PH}
            error={Boolean(errors.url)}
            disabled={isSubmitting}
            onChange={(e) => dialog.onChange('url', e.target.value)}
            onBlur={() => dialog.onBlur('url')}
            slotProps={{
              htmlInput: {
                inputMode: 'url',
                'aria-describedby': urlMessageId,
              },
            }}
          />
          <FieldMessage
            id={urlMessageId}
            error={errors.url}
            helper={MSG_TM2.FIELD_URL_HELP}
          />
        </FormField>
      </div>
    </AdminDialog>
  );
}
