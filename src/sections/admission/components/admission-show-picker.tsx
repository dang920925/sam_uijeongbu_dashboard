'use client';

// ----------------------------------------------------------------------
// (U75) 회차 고르기 — 사용자 요청 2026-11-30 "태그가 너무 많아요. 드롭다운으로 공연 선택하고 탭 혹은 드롭다운으로 시간 선택".
//   [공연 ▾] (예매 관리 공연 select 와 같은 꼴 — FormField + labelId/aria-labelledby, md↑ 폭 320)
//   [회차] 회차 6개 이하 = 탭(AdmissionShowChips), 7개 이상 = 드롭다운.
// xs 는 위아래로 쌓고(탭 줄만 가로 스크롤), md↑ 한 줄(공연 | 회차). 조작 높이 48(현장 터치).
// ----------------------------------------------------------------------
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useId } from 'react';

import { FormField } from '@/src/components/form-field';
import { ADMISSION_SX } from '@/src/sections/admission/components/admission-field-sx';
import {
  AdmissionShowChips,
  type AdmissionShowChip,
} from '@/src/sections/admission/components/admission-show-chips';
import { MSG_D13 } from '@/src/shared/messages/d13';
import { LAYOUT } from '@/src/theme/layout-tokens';

interface AdmissionShowPickerProps {
  performances: { id: string; label: string }[];
  performanceId: string | null;
  showMode: 'tabs' | 'select';
  shows: AdmissionShowChip[];
  showId: string | null;
  onSelectPerformance: (id: string) => void;
  onSelectShow: (id: string) => void;
}

interface PickerSelectProps {
  id: string;
  labelId: string;
  value: string | null;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
}

function PickerSelect({
  id,
  labelId,
  value,
  options,
  onChange,
}: PickerSelectProps) {
  return (
    <TextField
      id={id}
      select
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value)}
      sx={{
        width: { xs: '100%', md: LAYOUT.panel },
        // 현장 터치 48 — 눌리는 칸(combobox) 자체를 48 로(위아래 12 + 글자 줄 24)
        '& .MuiSelect-select.MuiInputBase-input': {
          py: 3,
          minHeight: ADMISSION_SX.touch - 24,
          lineHeight: `${ADMISSION_SX.touch - 24}px`,
        },
      }}
      slotProps={{
        select: {
          labelId,
          SelectDisplayProps: { 'aria-labelledby': labelId },
        },
      }}
    >
      {options.map((option) => (
        <MenuItem key={option.id} value={option.id}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function AdmissionShowPicker({
  performances,
  performanceId,
  showMode,
  shows,
  showId,
  onSelectPerformance,
  onSelectShow,
}: AdmissionShowPickerProps) {
  const perfId = useId();
  const perfLabelId = useId();
  const showSelectId = useId();
  const showLabelId = useId();
  return (
    <div className='flex flex-col gap-3 md:flex-row md:items-start md:gap-4'>
      <FormField
        label={MSG_D13.PERF_LABEL}
        htmlFor={perfId}
        labelId={perfLabelId}
      >
        <PickerSelect
          id={perfId}
          labelId={perfLabelId}
          value={performanceId}
          options={performances}
          onChange={onSelectPerformance}
        />
      </FormField>
      <div className='min-w-0 flex-1'>
        <FormField
          label={MSG_D13.SHOWS_LABEL}
          htmlFor={showMode === 'select' ? showSelectId : undefined}
          labelId={showLabelId}
        >
          {showMode === 'select' ? (
            <PickerSelect
              id={showSelectId}
              labelId={showLabelId}
              value={showId}
              options={shows}
              onChange={onSelectShow}
            />
          ) : (
            <AdmissionShowChips
              chips={shows}
              labelledBy={showLabelId}
              onSelect={onSelectShow}
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
