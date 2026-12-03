'use client';

// ----------------------------------------------------------------------
// SCR-TM2 lg 미만 카드 목록(designer §3 xs — D06·D08 규칙) — 묶음 머리(h3 종류 라벨 + 개수) 아래 카드:
// 1줄 이름 · 2줄 주소 + 열기 · 3줄 ▲▼ · 수정 · 삭제(44). props 만으로 렌더.
// ----------------------------------------------------------------------
import Box from '@mui/material/Box';

import { Typo } from '@/src/components/typo';
import { MaterialEditButtons } from '@/src/sections/performance-materials/components/material-edit-buttons';
import { MaterialMoveButtons } from '@/src/sections/performance-materials/components/material-move-buttons';
import { MaterialOpenLink } from '@/src/sections/performance-materials/components/material-open-link';
import type {
  MaterialGroup,
  MaterialMoveDirection,
} from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';

interface MaterialGroupCardsProps {
  groups: MaterialGroup[];
  isReordering: boolean;
  onMove: (id: string, direction: MaterialMoveDirection) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

export function MaterialGroupCards({
  groups,
  isReordering,
  onMove,
  onEdit,
  onDelete,
}: MaterialGroupCardsProps) {
  return (
    <div className='flex flex-col'>
      {groups.map((group) => (
        <section
          key={group.kind}
          data-testid={`material-card-group-${group.kind}`}
        >
          <Box
            component='h3'
            sx={{
              m: 0,
              px: 4,
              py: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              bgcolor: 'semantic.surface.muted',
            }}
          >
            <Typo.Badge.Semibold>{group.label}</Typo.Badge.Semibold>
            <Typo.Caption.Regular color='text.secondary'>
              {MSG_TM2.GROUP_COUNT(group.count)}
            </Typo.Caption.Regular>
          </Box>
          <ul className='m-0 list-none p-0' aria-label={group.label}>
            {group.rows.map((row) => (
              <Box
                component='li'
                key={row.id}
                data-testid='material-card'
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  p: 4,
                  borderBottom: 1,
                  borderColor: 'divider',
                }}
              >
                <Typo.Body.Semibold sx={{ overflowWrap: 'anywhere' }}>
                  {row.title}
                </Typo.Body.Semibold>
                <div className='flex min-w-0 items-center gap-2'>
                  <Typo.Badge.Regular
                    noWrap
                    title={row.url}
                    color='text.secondary'
                    sx={{ minWidth: 0, flex: 1 }}
                  >
                    {row.url}
                  </Typo.Badge.Regular>
                  <MaterialOpenLink row={row} />
                </div>
                <div className='flex items-center justify-between gap-2'>
                  <MaterialMoveButtons
                    row={row}
                    isReordering={isReordering}
                    onMove={onMove}
                  />
                  <MaterialEditButtons
                    row={row}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </div>
              </Box>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
