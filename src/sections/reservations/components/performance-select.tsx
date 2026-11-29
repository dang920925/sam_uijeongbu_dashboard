'use client';

// ----------------------------------------------------------------------
// 공연 선택(designer "공연" select, 폭 320) — MUI select 는 labelId + aria-labelledby 로 이름을 붙인다(qa1).
// (U69) 기본은 예매가 시작된 작품만 — 옆에 '예매가 닫힌 작품도 보기' 체크(지난·닫힌 공연의 예매로 가는 길).
// ----------------------------------------------------------------------
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useId } from 'react';

import { FormField } from '@/src/components/form-field';
import { Typo } from '@/src/components/typo';
import { MSG_D12 } from '@/src/shared/messages/d12';
import { LAYOUT } from '@/src/theme/layout-tokens';

interface PerformanceSelectProps {
  options: { id: string; title: string }[];
  value: string | null;
  onChange: (id: string) => void;
  showClosed: boolean;
  onShowClosedChange: (showClosed: boolean) => void;
}

export function PerformanceSelect({
  options,
  value,
  onChange,
  showClosed,
  onShowClosedChange,
}: PerformanceSelectProps) {
  const selectId = useId();
  const labelId = useId();
  return (
    <div className='flex flex-col gap-2 md:flex-row md:items-end md:gap-4'>
      <FormField
        label={MSG_D12.PERF_LABEL}
        htmlFor={selectId}
        labelId={labelId}
        helper={showClosed ? undefined : MSG_D12.PERF_FILTER_HELP}
      >
        <TextField
          id={selectId}
          select
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          sx={{ width: { xs: '100%', md: LAYOUT.panel } }}
          slotProps={{
            select: {
              labelId,
              SelectDisplayProps: { 'aria-labelledby': labelId },
            },
          }}
        >
          {options.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.title}
            </MenuItem>
          ))}
        </TextField>
      </FormField>
      <FormControlLabel
        sx={{ m: 0, ml: -2, gap: 1, minHeight: LAYOUT.touch }}
        control={
          <Checkbox
            checked={showClosed}
            onChange={(_, checked) => onShowClosedChange(checked)}
          />
        }
        label={
          <Typo.Badge.Medium>{MSG_D12.PERF_SHOW_CLOSED}</Typo.Badge.Medium>
        }
      />
    </div>
  );
}
