'use client';

// ----------------------------------------------------------------------
// SCR-TM2 주소 옆 "열기" — https 주소만 링크(방어), 새 탭 + rel="noopener noreferrer"(designer §5).
// ----------------------------------------------------------------------
import Button from '@mui/material/Button';

import { Iconify } from '@/src/components/iconify';
import type { MaterialRow } from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';

interface MaterialOpenLinkProps {
  row: MaterialRow;
}

export function MaterialOpenLink({ row }: MaterialOpenLinkProps) {
  if (!row.href) return null;
  return (
    <Button
      size='small'
      variant='text'
      href={row.href}
      target='_blank'
      rel='noopener noreferrer'
      aria-label={MSG_TM2.OPEN_ARIA(row.title)}
      endIcon={<Iconify icon='solar:square-arrow-right-up-linear' />}
      sx={{ flexShrink: 0 }}
    >
      {MSG_TM2.OPEN}
    </Button>
  );
}
