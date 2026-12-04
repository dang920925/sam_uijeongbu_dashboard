'use client';

// ----------------------------------------------------------------------
// SwitchField — 라벨 + MUI Switch 한 줄(시안 `.d03-switch-row`). 터치 44.
// 선택 helperText(recruiting-switch SCR-RS1): 줄 아래 도움말(caption·text.secondary)을 두고
// 스위치 input 의 aria-describedby 로 잇는다. 없으면 예전 렌더 그대로(사용처 불변).
// ----------------------------------------------------------------------
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import { useId } from 'react';

import { Typo } from '@/src/components/typo';

interface SwitchFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  helperText?: string;
}

export function SwitchField({
  label,
  checked,
  onChange,
  disabled = false,
  helperText,
}: SwitchFieldProps) {
  const helperId = useId();
  const row = (
    <FormControlLabel
      labelPlacement='start'
      sx={{ m: 0, minHeight: 44, justifyContent: 'space-between', gap: 3 }}
      control={
        <Switch
          checked={checked}
          disabled={disabled}
          onChange={(_, value) => onChange(value)}
          {...(helperText
            ? { slotProps: { input: { 'aria-describedby': helperId } } }
            : {})}
        />
      }
      label={<Typo.Badge.Medium>{label}</Typo.Badge.Medium>}
    />
  );
  if (!helperText) return row;
  return (
    <div className='flex flex-col'>
      {row}
      <Typo.Caption.Regular id={helperId} color='text.secondary'>
        {helperText}
      </Typo.Caption.Regular>
    </div>
  );
}
