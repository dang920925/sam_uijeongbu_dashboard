'use client';

// ----------------------------------------------------------------------
// SwitchField — 라벨 + MUI Switch 한 줄(시안 `.d03-switch-row`). 터치 44.
// 선택 helperText(recruiting-switch SCR-RS1): 줄 아래 도움말(caption·text.secondary)을 두고
// 스위치 input 의 aria-describedby 로 잇는다. 없으면 예전 렌더 그대로(사용처 불변).
// 선택 describedBy(apk-push SCR-AP1): 줄 밖에 있는 설명 요소 id(예: 비활성 이유 알림)를 aria-describedby 에 더한다.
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
  /** 스위치를 설명하는 바깥 요소 id(비활성 이유 등) — 없으면 넘기지 않는다 */
  describedBy?: string;
}

export function SwitchField({
  label,
  checked,
  onChange,
  disabled = false,
  helperText,
  describedBy,
}: SwitchFieldProps) {
  const helperId = useId();
  const describedByIds = [helperText ? helperId : null, describedBy ?? null]
    .filter((id): id is string => id !== null)
    .join(' ');
  const row = (
    <FormControlLabel
      labelPlacement='start'
      sx={{ m: 0, minHeight: 44, justifyContent: 'space-between', gap: 3 }}
      control={
        <Switch
          checked={checked}
          disabled={disabled}
          onChange={(_, value) => onChange(value)}
          {...(describedByIds
            ? { slotProps: { input: { 'aria-describedby': describedByIds } } }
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
