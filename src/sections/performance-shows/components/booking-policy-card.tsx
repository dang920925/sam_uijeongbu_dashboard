'use client';

// ----------------------------------------------------------------------
// 예매 설정 카드(design §6 SCR-D11 콘텐츠 2 · designer 시안) — xs 1열 · md↑ 2열.
// 입금 은행 | 계좌번호 / 예금주 | 1인 최대 매수 / 입금 기한 | 문의처(develop §11.10 — 시안에 없어 빈 칸 자리, 자체 결정) /
// 취소·환불 규정(2열 전체, "기본 문구 넣기") / 저장(오른쪽).
// (U67) 입금 기한(2열 전체) = 방식 고르기: ( ) 예매 후 정한 시간 안에 [N 시간] / ( ) 공연 전날 밤 12시까지(+ 당일 온라인 마감 안내).
//   '전날 밤 12시까지'면 시간 칸을 잠그고 보낼 때 null. 저장하면 입금 대기 예매의 기한을 서버가 다시 계산한다는 안내.
// props 만으로 렌더 — 값·검증·저장은 use-booking-policy-form.
// ----------------------------------------------------------------------
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import { useId } from 'react';

import { FormField } from '@/src/components/form-field';
import { Iconify } from '@/src/components/iconify';
import { Typo } from '@/src/components/typo';
import { ShowsSectionCard } from '@/src/sections/performance-shows/components/shows-section-card';
import { READINESS_ANCHOR } from '@/src/sections/performance-shows/utils/booking-readiness';
import { UnitAdornment } from '@/src/sections/performance-shows/components/unit-adornment';
import {
  POLICY_INQUIRY_MAX,
  POLICY_REFUND_MAX,
  POLICY_TEXT_MAX,
} from '@/src/sections/performance-shows/utils/booking-policy-form';
import type { BookingPolicyFormState } from '@/src/sections/performance-shows/view/use-booking-policy-form';
import { MSG_BOOKING } from '@/src/shared/messages/booking';
import { MSG_COMMON } from '@/src/shared/messages/common';
import { MSG_D11 } from '@/src/shared/messages/d11';
import type { DepositDeadlineMode } from '@/src/types/booking';
import { LAYOUT } from '@/src/theme/layout-tokens';

interface BookingPolicyCardProps {
  policyForm: BookingPolicyFormState;
}

export function BookingPolicyCard({ policyForm }: BookingPolicyCardProps) {
  const titleId = useId();
  const bankId = useId();
  const accountId = useId();
  const holderId = useId();
  const maxId = useId();
  const hoursId = useId();
  const hoursHelpId = useId();
  const deadlineLabelId = useId();
  const dayBeforeHelpId = useId();
  const refundId = useId();
  const inquiryId = useId();
  const refundHelpId = useId();
  const { form, errors, onFieldChange } = policyForm;
  const isDayBefore = form.depositDeadlineMode === 'DAY_BEFORE';

  return (
    <ShowsSectionCard
      title={MSG_D11.POLICY_TITLE}
      subtitle={MSG_D11.POLICY_SUBTITLE}
      titleId={titleId}
      anchorId={READINESS_ANCHOR.policy}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          policyForm.onSubmit();
        }}
        className='flex flex-col gap-4'
      >
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <FormField label={MSG_D11.DEPOSIT_BANK} htmlFor={bankId}>
            <TextField
              id={bankId}
              value={form.depositBank}
              onChange={(e) => onFieldChange('depositBank', e.target.value)}
              slotProps={{ htmlInput: { maxLength: POLICY_TEXT_MAX } }}
            />
          </FormField>
          <FormField
            label={MSG_D11.ACCOUNT_NUMBER}
            htmlFor={accountId}
            error={errors.depositAccountNumber}
          >
            <TextField
              id={accountId}
              value={form.depositAccountNumber}
              placeholder={MSG_D11.ACCOUNT_NUMBER_PH}
              error={Boolean(errors.depositAccountNumber)}
              onChange={(e) =>
                onFieldChange('depositAccountNumber', e.target.value)
              }
              slotProps={{
                htmlInput: { maxLength: POLICY_TEXT_MAX, inputMode: 'tel' },
              }}
            />
          </FormField>
          <FormField label={MSG_D11.ACCOUNT_HOLDER} htmlFor={holderId}>
            <TextField
              id={holderId}
              value={form.depositAccountHolder}
              onChange={(e) =>
                onFieldChange('depositAccountHolder', e.target.value)
              }
              slotProps={{ htmlInput: { maxLength: POLICY_TEXT_MAX } }}
            />
          </FormField>
          <FormField
            label={MSG_D11.MAX_TICKETS}
            htmlFor={maxId}
            helper={MSG_D11.MAX_TICKETS_HELP}
            error={errors.maxTicketsPerBooking}
          >
            <TextField
              id={maxId}
              value={form.maxTicketsPerBooking}
              error={Boolean(errors.maxTicketsPerBooking)}
              onChange={(e) =>
                onFieldChange('maxTicketsPerBooking', e.target.value)
              }
              slotProps={{
                htmlInput: { inputMode: 'numeric', maxLength: 2 },
                input: {
                  endAdornment: (
                    <UnitAdornment unit={MSG_BOOKING.TICKET_UNIT} />
                  ),
                },
              }}
            />
          </FormField>
          <div className='md:col-span-2'>
            <FormField
              label={MSG_D11.DEADLINE_LABEL}
              asGroup
              labelId={deadlineLabelId}
              error={errors.depositDeadlineHours}
            >
              <RadioGroup
                aria-labelledby={deadlineLabelId}
                value={form.depositDeadlineMode}
                onChange={(event) =>
                  policyForm.onDeadlineModeChange(
                    event.target.value as DepositDeadlineMode
                  )
                }
                className='gap-1'
              >
                <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                  <FormControlLabel
                    value='HOURS'
                    control={<Radio />}
                    label={
                      <Typo.Badge.Regular>
                        {MSG_D11.DEADLINE_MODE_HOURS}
                      </Typo.Badge.Regular>
                    }
                    sx={{ m: 0, minHeight: 44 }}
                  />
                  <TextField
                    id={hoursId}
                    value={isDayBefore ? '' : form.depositDeadlineHours}
                    placeholder={MSG_D11.DEADLINE_HOURS_PH}
                    disabled={isDayBefore}
                    error={Boolean(errors.depositDeadlineHours)}
                    onChange={(e) =>
                      onFieldChange('depositDeadlineHours', e.target.value)
                    }
                    sx={{ width: LAYOUT.hoursInput, ml: { xs: 8, sm: 0 } }}
                    slotProps={{
                      htmlInput: {
                        inputMode: 'numeric',
                        maxLength: 3,
                        'aria-label': MSG_D11.DEADLINE_HOURS,
                        'aria-describedby': hoursHelpId,
                      },
                      input: {
                        endAdornment: (
                          <UnitAdornment unit={MSG_D11.HOUR_UNIT} />
                        ),
                      },
                    }}
                  />
                </div>
                <Typo.Caption.Regular
                  id={hoursHelpId}
                  color='text.secondary'
                  sx={{ pl: 8 }}
                >
                  {MSG_D11.DEADLINE_HOURS_HELP}
                </Typo.Caption.Regular>
                <FormControlLabel
                  value='DAY_BEFORE'
                  control={
                    <Radio
                      slotProps={{
                        input: { 'aria-describedby': dayBeforeHelpId },
                      }}
                    />
                  }
                  label={
                    <Typo.Badge.Regular>
                      {MSG_D11.DEADLINE_MODE_DAY_BEFORE}
                    </Typo.Badge.Regular>
                  }
                  sx={{ m: 0, minHeight: 44 }}
                />
                <Typo.Caption.Regular
                  id={dayBeforeHelpId}
                  color='text.secondary'
                  sx={{ pl: 8 }}
                >
                  {MSG_D11.DEADLINE_DAY_BEFORE_HELP}
                </Typo.Caption.Regular>
              </RadioGroup>
              <div className='flex items-start gap-2 pt-1'>
                <Iconify
                  icon='solar:info-circle-linear'
                  sx={{ color: 'text.secondary', flexShrink: 0 }}
                />
                <Typo.Caption.Regular color='text.secondary'>
                  {MSG_D11.DEADLINE_RECALC_NOTE}
                </Typo.Caption.Regular>
              </div>
            </FormField>
          </div>
          <FormField
            label={MSG_D11.INQUIRY}
            htmlFor={inquiryId}
            helper={MSG_D11.INQUIRY_HELP}
            error={errors.inquiryContact}
          >
            <TextField
              id={inquiryId}
              value={form.inquiryContact}
              placeholder={MSG_D11.INQUIRY_PH}
              error={Boolean(errors.inquiryContact)}
              onChange={(e) => onFieldChange('inquiryContact', e.target.value)}
              slotProps={{ htmlInput: { maxLength: POLICY_INQUIRY_MAX } }}
            />
          </FormField>
        </div>
        <div className='flex flex-col gap-1'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <label htmlFor={refundId}>
              <Typo.Badge.Medium component='span'>
                {MSG_D11.REFUND}
              </Typo.Badge.Medium>
            </label>
            <Button
              variant='outlined'
              color='inherit'
              size='small'
              onClick={policyForm.onInsertDefaultRefund}
              startIcon={<Iconify icon='solar:document-add-linear' />}
            >
              {MSG_D11.REFUND_DEFAULT_BUTTON}
            </Button>
          </div>
          <TextField
            id={refundId}
            multiline
            minRows={4}
            value={form.refundPolicyText}
            placeholder={MSG_D11.REFUND_PH}
            onChange={(e) => onFieldChange('refundPolicyText', e.target.value)}
            slotProps={{
              htmlInput: {
                maxLength: POLICY_REFUND_MAX,
                'aria-describedby': refundHelpId,
              },
            }}
          />
          <Typo.Caption.Regular id={refundHelpId} color='text.secondary'>
            {MSG_D11.REFUND_HELP}
          </Typo.Caption.Regular>
        </div>
        <div className='flex justify-end pt-2'>
          <Button
            type='submit'
            variant='contained'
            disabled={policyForm.isSaving}
            startIcon={
              policyForm.isSaving ? (
                <CircularProgress size={16} color='inherit' />
              ) : undefined
            }
          >
            {MSG_COMMON.SAVE}
          </Button>
        </div>
      </form>
    </ShowsSectionCard>
  );
}
