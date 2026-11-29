'use client';

// ----------------------------------------------------------------------
// (U66) "모든 회차에 한 번에 적용" 다이얼로그 View — props 만으로 렌더.
// 순서: 안내 / 바꿀 항목(총 좌석 수 · 예매 오픈 시각(+지금) · 예매 받기(그대로·켜기·끄기) · 장소) /
// 적용할 회차(체크 목록, 지난 회차·종료는 기본 제외 표시) / 진행·부분 실패 문구.
// 폭 wide 640, xs 전체 화면(AdminDialog). 좌석 지정 공연은 좌석 칸 대신 한 줄 안내.
// ----------------------------------------------------------------------
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import LinearProgress from '@mui/material/LinearProgress';
import TextField from '@mui/material/TextField';
import { useId } from 'react';

import { AdminDialog } from '@/src/components/admin-dialog';
import { FormField } from '@/src/components/form-field';
import { Iconify } from '@/src/components/iconify';
import { Label } from '@/src/components/label';
import { SegmentPill } from '@/src/components/segment-pill';
import { Typo } from '@/src/components/typo';
import { UnitAdornment } from '@/src/sections/performance-shows/components/unit-adornment';
import type { BulkBookingMode } from '@/src/sections/performance-shows/utils/show-bulk';
import { SHOW_VENUE_MAX } from '@/src/sections/performance-shows/utils/show-form';
import type {
  ShowBulkApplyKey,
  ShowBulkDialogState,
} from '@/src/sections/performance-shows/view/use-show-bulk-dialog';
import { MSG_BOOKING } from '@/src/shared/messages/booking';
import { MSG_COMMON } from '@/src/shared/messages/common';
import { MSG_D11 } from '@/src/shared/messages/d11';

interface ShowBulkDialogProps {
  dialog: ShowBulkDialogState;
}

const BOOKING_OPTIONS: { value: BulkBookingMode; label: string }[] = [
  { value: 'keep', label: MSG_D11.BULK_BOOKING_KEEP },
  { value: 'on', label: MSG_D11.BULK_BOOKING_ON },
  { value: 'off', label: MSG_D11.BULK_BOOKING_OFF },
];

const SECTION_SX = {
  display: 'flex',
  flexDirection: 'column',
  gap: 3,
  pt: 4,
  borderTop: 1,
  borderColor: 'divider',
} as const;

/** fieldset 기본 테두리·여백을 지우고 위 구분선만 */
const FIELDSET_SX = {
  ...SECTION_SX,
  m: 0,
  px: 0,
  pb: 0,
  borderLeft: 0,
  borderRight: 0,
  borderBottom: 0,
  borderTopStyle: 'solid',
} as const;

export function ShowBulkDialog({ dialog }: ShowBulkDialogProps) {
  const seatsId = useId();
  const openDateId = useId();
  const openTimeId = useId();
  const venueId = useId();
  const bookingId = useId();
  const targetsId = useId();
  const { form, errors } = dialog;
  const busy = dialog.isSubmitting;

  const applyBox = (key: ShowBulkApplyKey, label: string) => (
    <FormControlLabel
      sx={{ m: 0, ml: -2, gap: 1 }}
      control={
        <Checkbox
          checked={form[key]}
          disabled={busy}
          onChange={(_, checked) => dialog.onApplyChange(key, checked)}
        />
      }
      label={<Typo.Badge.Medium>{label}</Typo.Badge.Medium>}
    />
  );

  return (
    <AdminDialog
      open={dialog.isOpen}
      title={MSG_D11.BULK_TITLE}
      onClose={dialog.onClose}
      onSubmit={dialog.onSubmit}
      isBusy={busy}
      blockMessage={errors.form}
      wide
      actions={
        <>
          <Button
            variant='outlined'
            color='inherit'
            onClick={dialog.onClose}
            disabled={busy}
          >
            {MSG_COMMON.CANCEL}
          </Button>
          <Button type='submit' variant='contained' disabled={busy}>
            {dialog.submitLabel}
          </Button>
        </>
      }
    >
      <Typo.Caption.Regular color='text.secondary'>
        {MSG_D11.BULK_INTRO}
      </Typo.Caption.Regular>

      <Box component='fieldset' sx={FIELDSET_SX}>
        <legend className='sr-only'>{MSG_D11.BULK_FIELDS}</legend>
        {dialog.seatsLocked ? (
          <div className='flex items-start gap-2'>
            <Iconify
              icon='solar:info-circle-linear'
              sx={{ color: 'text.secondary', flexShrink: 0 }}
            />
            <Typo.Caption.Regular color='text.secondary'>
              {MSG_D11.BULK_SEATS_LOCKED}
            </Typo.Caption.Regular>
          </div>
        ) : (
          <div className='flex flex-col gap-2'>
            {applyBox('applySeats', MSG_D11.BULK_APPLY_SEATS)}
            <FormField
              label={MSG_D11.BULK_SEATS}
              htmlFor={seatsId}
              error={errors.totalSeats}
            >
              <TextField
                id={seatsId}
                value={form.totalSeats}
                disabled={busy}
                error={Boolean(errors.totalSeats)}
                onChange={(e) =>
                  dialog.onFieldChange('totalSeats', e.target.value)
                }
                slotProps={{
                  htmlInput: { inputMode: 'numeric', maxLength: 5 },
                  input: {
                    endAdornment: (
                      <UnitAdornment unit={MSG_BOOKING.SEAT_UNIT} />
                    ),
                  },
                }}
              />
            </FormField>
          </div>
        )}

        <div className='flex flex-col gap-2'>
          {applyBox('applyOpenAt', MSG_D11.BULK_APPLY_OPEN)}
          <div className='grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end'>
            <FormField label={MSG_D11.BULK_OPEN_DATE} htmlFor={openDateId}>
              <TextField
                id={openDateId}
                type='date'
                value={form.openDate}
                disabled={busy}
                error={Boolean(errors.openAt)}
                onChange={(e) =>
                  dialog.onFieldChange('openDate', e.target.value)
                }
              />
            </FormField>
            <FormField label={MSG_D11.BULK_OPEN_TIME} htmlFor={openTimeId}>
              <TextField
                id={openTimeId}
                type='time'
                value={form.openTime}
                disabled={busy}
                error={Boolean(errors.openAt)}
                onChange={(e) =>
                  dialog.onFieldChange('openTime', e.target.value)
                }
              />
            </FormField>
            <Button
              variant='outlined'
              color='inherit'
              disabled={busy}
              onClick={dialog.onOpenNow}
              startIcon={<Iconify icon='solar:clock-circle-linear' />}
            >
              {MSG_D11.BULK_OPEN_NOW}
            </Button>
          </div>
          {errors.openAt ? (
            <Typo.Caption.Regular color='error.main' role='alert'>
              {errors.openAt}
            </Typo.Caption.Regular>
          ) : (
            <Typo.Caption.Regular color='text.secondary'>
              {MSG_D11.BULK_OPEN_HELP}
            </Typo.Caption.Regular>
          )}
        </div>

        <FormField label={MSG_D11.BULK_BOOKING} labelId={bookingId} asGroup>
          <SegmentPill
            ariaLabel={MSG_D11.BULK_BOOKING}
            options={BOOKING_OPTIONS}
            value={form.booking}
            onChange={dialog.onBookingChange}
          />
        </FormField>

        <div className='flex flex-col gap-2'>
          {applyBox('applyVenue', MSG_D11.BULK_APPLY_VENUE)}
          <FormField
            label={MSG_D11.BULK_VENUE}
            htmlFor={venueId}
            error={errors.venue}
          >
            <TextField
              id={venueId}
              value={form.venue}
              disabled={busy}
              error={Boolean(errors.venue)}
              onChange={(e) => dialog.onFieldChange('venue', e.target.value)}
              slotProps={{ htmlInput: { maxLength: SHOW_VENUE_MAX } }}
            />
          </FormField>
        </div>
      </Box>

      <Box component='section' aria-labelledby={targetsId} sx={SECTION_SX}>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-col gap-1'>
            <Typo.Badge.Medium id={targetsId} component='h3'>
              {MSG_D11.BULK_TARGETS}
            </Typo.Badge.Medium>
            <Typo.Caption.Regular color='text.secondary'>
              {dialog.countText}
            </Typo.Caption.Regular>
          </div>
          <div className='flex gap-2'>
            <Button
              size='small'
              variant='text'
              disabled={busy}
              onClick={dialog.onSelectAll}
            >
              {MSG_D11.BULK_SELECT_ALL}
            </Button>
            <Button
              size='small'
              variant='text'
              color='inherit'
              disabled={busy}
              onClick={dialog.onSelectNone}
            >
              {MSG_D11.BULK_SELECT_NONE}
            </Button>
          </div>
        </div>
        {dialog.hasExcluded ? (
          <Typo.Caption.Regular color='text.secondary'>
            {MSG_D11.BULK_EXCLUDED_NOTE}
          </Typo.Caption.Regular>
        ) : null}
        <ul className='m-0 flex list-none flex-col p-0'>
          {dialog.targets.map((target) => (
            <li key={target.id} className='flex items-center gap-2'>
              <FormControlLabel
                sx={{ m: 0, ml: -2, gap: 1, flex: 1, minWidth: 0 }}
                control={
                  <Checkbox
                    checked={target.isSelected}
                    disabled={busy}
                    onChange={(_, checked) =>
                      dialog.onTargetToggle(target.id, checked)
                    }
                    slotProps={{
                      input: {
                        'aria-label': MSG_D11.BULK_TARGET_ARIA(target.label),
                      },
                    }}
                  />
                }
                label={<Typo.Badge.Regular>{target.label}</Typo.Badge.Regular>}
              />
              {target.reasonLabel ? (
                <Label tone='neutral' variant='soft'>
                  {target.reasonLabel}
                </Label>
              ) : null}
            </li>
          ))}
        </ul>
      </Box>

      {dialog.progressText ? (
        <div className='flex flex-col gap-2' role='status'>
          <Typo.Caption.Regular color='text.secondary'>
            {dialog.progressText}
          </Typo.Caption.Regular>
          <LinearProgress />
        </div>
      ) : null}

      {dialog.failureSummary ? (
        <Alert
          severity='error'
          icon={<Iconify icon='solar:danger-circle-linear' />}
          sx={{
            bgcolor: 'semantic.alert.errorBg',
            color: 'semantic.alert.errorFg',
            border: 1,
            borderColor: 'semantic.alert.errorBorder',
          }}
        >
          <div className='flex flex-col gap-1'>
            <Typo.Caption.Regular color='inherit'>
              {dialog.failureSummary}
            </Typo.Caption.Regular>
            <ul className='m-0 flex flex-col gap-1 pl-4'>
              {dialog.failureLines.map((line) => (
                <li key={line}>
                  <Typo.Caption.Regular color='inherit'>
                    {line}
                  </Typo.Caption.Regular>
                </li>
              ))}
            </ul>
          </div>
        </Alert>
      ) : null}
    </AdminDialog>
  );
}
