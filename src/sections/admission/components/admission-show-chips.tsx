'use client';

// ----------------------------------------------------------------------
// 회차 탭(design SCR-D13 ① · U75) — 고른 공연의 회차를 "12/12(토) 14:00" 버튼으로(6개 이하). 높이 48, aria-pressed,
// 묶음 이름은 보이는 '회차' 라벨(aria-labelledby). xs 는 가로 스크롤(페이지는 넘치지 않음), md↑ 줄바꿈.
// ----------------------------------------------------------------------
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

import { Typo } from '@/src/components/typo';
import { ADMISSION_SX } from '@/src/sections/admission/components/admission-field-sx';

export interface AdmissionShowChip {
  id: string;
  label: string;
  isSelected: boolean;
}

interface AdmissionShowChipsProps {
  chips: AdmissionShowChip[];
  labelledBy: string;
  onSelect: (id: string) => void;
}

export function AdmissionShowChips({
  chips,
  labelledBy,
  onSelect,
}: AdmissionShowChipsProps) {
  return (
    <Box
      role='group'
      aria-labelledby={labelledBy}
      sx={{
        display: 'flex',
        gap: 2,
        flexWrap: { xs: 'nowrap', md: 'wrap' },
        overflowX: { xs: 'auto', md: 'visible' },
        mx: { xs: -4, md: 0 },
        px: { xs: 4, md: 0 },
        // 포커스 윤곽 자리(py) — 옆 드롭다운과 줄이 맞게 같은 만큼 바깥 여백을 뺀다
        py: 1,
        my: -1,
      }}
    >
      {chips.map((chip) => (
        <ButtonBase
          key={chip.id}
          aria-pressed={chip.isSelected}
          onClick={() => onSelect(chip.id)}
          sx={{
            flexShrink: 0,
            minHeight: ADMISSION_SX.touch,
            px: 4,
            borderRadius: 9999,
            bgcolor: chip.isSelected
              ? 'primary.main'
              : 'semantic.surface.muted',
            color: chip.isSelected
              ? 'primary.contrastText'
              : 'semantic.text.onMuted',
            '&:focus-visible': {
              outline: 2,
              outlineColor: 'primary.main',
              outlineOffset: 2,
            },
          }}
        >
          <Typo.Badge.Semibold color='inherit'>
            {chip.label}
          </Typo.Badge.Semibold>
        </ButtonBase>
      ))}
    </Box>
  );
}
