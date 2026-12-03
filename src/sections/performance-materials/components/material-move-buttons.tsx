'use client';

// ----------------------------------------------------------------------
// SCR-TM2 행 ▲▼ — 같은 묶음 안만(묶음 첫 행 ▲·끝 행 ▼ 비활성), 순서 저장 중엔 모두 비활성(designer §4.2).
// 버튼 40(LAYOUT.control) / xs 44(designer §5). data-move-id·data-move-dir 는 저장 뒤 포커스를 되돌릴 때 찾는 표식.
// ----------------------------------------------------------------------
import IconButton from '@mui/material/IconButton';

import { Iconify } from '@/src/components/iconify';
import type {
  MaterialMoveDirection,
  MaterialRow,
} from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import { LAYOUT } from '@/src/theme/layout-tokens';

const BUTTON_SIZE = { xs: LAYOUT.touch, lg: LAYOUT.control };
const ICON_BUTTON_SX = {
  width: BUTTON_SIZE,
  height: BUTTON_SIZE,
  color: 'text.secondary',
  '&.Mui-disabled': { opacity: 0.4 },
};

interface MaterialMoveButtonsProps {
  row: MaterialRow;
  isReordering: boolean;
  onMove: (id: string, direction: MaterialMoveDirection) => void;
}

export function MaterialMoveButtons({
  row,
  isReordering,
  onMove,
}: MaterialMoveButtonsProps) {
  return (
    <div className='flex items-center'>
      <IconButton
        aria-label={MSG_TM2.MOVE_UP_ARIA(row.title)}
        data-move-id={row.id}
        data-move-dir='-1'
        disabled={!row.canMoveUp || isReordering}
        onClick={() => onMove(row.id, -1)}
        sx={ICON_BUTTON_SX}
      >
        <Iconify icon='solar:alt-arrow-up-linear' />
      </IconButton>
      <IconButton
        aria-label={MSG_TM2.MOVE_DOWN_ARIA(row.title)}
        data-move-id={row.id}
        data-move-dir='1'
        disabled={!row.canMoveDown || isReordering}
        onClick={() => onMove(row.id, 1)}
        sx={ICON_BUTTON_SX}
      >
        <Iconify icon='solar:alt-arrow-down-linear' />
      </IconButton>
    </div>
  );
}
