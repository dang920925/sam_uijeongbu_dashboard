'use client';

// ----------------------------------------------------------------------
// SCR-TM2 행 수정(pen)·삭제(trash 빨강) 아이콘 버튼 — 40 / xs 44, aria-label "<이름> 수정"·"<이름> 삭제".
// ----------------------------------------------------------------------
import IconButton from '@mui/material/IconButton';

import { Iconify } from '@/src/components/iconify';
import type { MaterialRow } from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import { LAYOUT } from '@/src/theme/layout-tokens';

const BUTTON_SIZE = { xs: LAYOUT.touch, lg: LAYOUT.control };
const ICON_BUTTON_SX = {
  width: BUTTON_SIZE,
  height: BUTTON_SIZE,
  color: 'text.secondary',
  '&.Mui-disabled': { opacity: 0.4 },
};

interface MaterialEditButtonsProps {
  row: MaterialRow;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export function MaterialEditButtons({
  row,
  onEdit,
  onDelete,
}: MaterialEditButtonsProps) {
  return (
    <div className='flex items-center justify-end gap-1'>
      <IconButton
        aria-label={MSG_TM2.EDIT_ARIA(row.title)}
        onClick={() => onEdit(row.id)}
        sx={ICON_BUTTON_SX}
      >
        <Iconify icon='solar:pen-linear' />
      </IconButton>
      <IconButton
        aria-label={MSG_TM2.DELETE_ARIA(row.title)}
        onClick={() => onDelete(row.id)}
        sx={{ ...ICON_BUTTON_SX, color: 'error.main' }}
      >
        <Iconify icon='solar:trash-bin-trash-linear' />
      </IconButton>
    </div>
  );
}
