// ----------------------------------------------------------------------
// 준비 상태 알림(design §6 SCR-D11 콘텐츠 1) — 경고(amber, 빈 항목 나열) / info(파랑, 모두 채워짐).
// 색은 semantic.alert.* 토큰(designer 시안 alert--warning · alert--info).
// (U66) 공연 단위 빈 칸이면 "어디서 채우는지" 줄과 카드로 가는 링크(예매 설정으로 이동 · 가격으로 이동).
// ----------------------------------------------------------------------
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { Iconify } from '@/src/components/iconify';
import { Typo } from '@/src/components/typo';
import type { ReadinessLink } from '@/src/sections/performance-shows/utils/booking-readiness';

interface ReadinessNoticeProps {
  tone: 'warning' | 'info';
  message: string;
  hints?: string[];
  links?: ReadinessLink[];
}

export function ReadinessNotice({
  tone,
  message,
  hints = [],
  links = [],
}: ReadinessNoticeProps) {
  const isWarning = tone === 'warning';
  return (
    <Box
      role='status'
      data-tone={tone}
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        px: 4,
        py: 3,
        borderRadius: 2,
        border: 1,
        borderColor: isWarning ? 'semantic.alert.warningBorder' : 'transparent',
        bgcolor: isWarning
          ? 'semantic.alert.warningBg'
          : 'semantic.alert.infoBg',
        color: isWarning ? 'semantic.alert.warningFg' : 'semantic.alert.infoFg',
      }}
    >
      <Iconify
        icon={
          isWarning
            ? 'solar:danger-triangle-linear'
            : 'solar:check-circle-linear'
        }
        sx={{ flexShrink: 0 }}
      />
      <div className='flex min-w-0 flex-col gap-1'>
        <Typo.Badge.Medium color='inherit'>{message}</Typo.Badge.Medium>
        {hints.map((hint) => (
          <Typo.Caption.Regular key={hint} color='inherit'>
            {hint}
          </Typo.Caption.Regular>
        ))}
        {links.length > 0 ? (
          <div className='flex flex-wrap gap-2 pt-1'>
            {links.map((link) => (
              <Button
                key={link.href}
                component='a'
                href={link.href}
                size='small'
                variant='outlined'
                color='inherit'
                endIcon={<Iconify icon='solar:arrow-right-linear' />}
              >
                {link.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </Box>
  );
}
