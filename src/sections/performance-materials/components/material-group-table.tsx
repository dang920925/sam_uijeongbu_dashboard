'use client';

// ----------------------------------------------------------------------
// SCR-TM2 종류 묶음 표(lg↑) — 머리 순서 · 이름 · 주소 · 관리, 묶음마다 tbody + 머리 행(종류 라벨 + 개수).
// 행의 "종류" 열·표 위 캡션은 없다(plan §5-2 지휘자 결정 — 종류는 묶음 머리, 변경은 수정 다이얼로그).
// DataTable 은 묶음 머리 행이 없어 MUI Table 을 직접 쓴다(SCR-D06 과 같은 예외). props 만으로 렌더.
// ----------------------------------------------------------------------
import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';

import { Typo } from '@/src/components/typo';
import { MaterialEditButtons } from '@/src/sections/performance-materials/components/material-edit-buttons';
import { MaterialMoveButtons } from '@/src/sections/performance-materials/components/material-move-buttons';
import { MaterialOpenLink } from '@/src/sections/performance-materials/components/material-open-link';
import type {
  MaterialGroup,
  MaterialMoveDirection,
} from '@/src/sections/performance-materials/utils/material-groups';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import { LAYOUT } from '@/src/theme/layout-tokens';

interface MaterialGroupTableProps {
  groups: MaterialGroup[];
  isReordering: boolean;
  onMove: (id: string, direction: MaterialMoveDirection) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

const COLUMN_COUNT = 4;
const COMPACT_SX = { width: '1%', whiteSpace: 'nowrap' } as const;

export function MaterialGroupTable({
  groups,
  isReordering,
  onMove,
  onEdit,
  onDelete,
}: MaterialGroupTableProps) {
  return (
    <Table aria-label={MSG_TM2.TABLE_ARIA}>
      <TableHead>
        <TableRow>
          <TableCell sx={COMPACT_SX}>{MSG_TM2.COL_ORDER}</TableCell>
          <TableCell>{MSG_TM2.COL_TITLE}</TableCell>
          <TableCell>{MSG_TM2.COL_URL}</TableCell>
          <TableCell align='right' sx={COMPACT_SX}>
            {MSG_TM2.COL_ACTIONS}
          </TableCell>
        </TableRow>
      </TableHead>
      {groups.map((group) => (
        <TableBody
          key={group.kind}
          data-testid={`material-group-${group.kind}`}
        >
          <TableRow>
            <TableCell
              component='th'
              scope='rowgroup'
              colSpan={COLUMN_COUNT}
              sx={{ bgcolor: 'semantic.surface.muted' }}
            >
              <span className='flex items-center gap-2'>
                <Typo.Badge.Semibold>{group.label}</Typo.Badge.Semibold>
                <Typo.Caption.Regular color='text.secondary'>
                  {MSG_TM2.GROUP_COUNT(group.count)}
                </Typo.Caption.Regular>
              </span>
            </TableCell>
          </TableRow>
          {group.rows.map((row) => (
            <TableRow
              key={row.id}
              hover
              data-testid='material-row'
              sx={{ '&:hover': { bgcolor: 'semantic.surface.hover' } }}
            >
              <TableCell sx={COMPACT_SX}>
                <MaterialMoveButtons
                  row={row}
                  isReordering={isReordering}
                  onMove={onMove}
                />
              </TableCell>
              <TableCell>
                <Typo.Body.Semibold sx={{ overflowWrap: 'anywhere' }}>
                  {row.title}
                </Typo.Body.Semibold>
              </TableCell>
              <TableCell>
                <div className='flex min-w-0 items-center gap-2'>
                  <Box sx={{ minWidth: 0, maxWidth: LAYOUT.panel }}>
                    <Typo.Badge.Regular
                      noWrap
                      title={row.url}
                      color='text.secondary'
                      sx={{ display: 'block' }}
                    >
                      {row.url}
                    </Typo.Badge.Regular>
                  </Box>
                  <MaterialOpenLink row={row} />
                </div>
              </TableCell>
              <TableCell align='right' sx={COMPACT_SX}>
                <MaterialEditButtons
                  row={row}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      ))}
    </Table>
  );
}
