'use client';

// ----------------------------------------------------------------------
// SCR-TM2 '자료실' 카드(designer §3) — 머리(제목 + "n개 · 작품당 최대 100개" + "자료 추가") →
// 안내 Alert(info, 두 문장) → 본문: 로딩 스켈레톤 / 오류 "다시 시도" / 빈 상태(Alert 는 남김) / 종류 묶음 표(lg)·카드(lg 미만).
// 순서 저장이 끝나면 옮긴 행의 같은 방향 버튼(막혔으면 반대 방향)으로 포커스를 돌린다(designer §4.2).
// ----------------------------------------------------------------------
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useEffect, useId, useRef } from 'react';

import { EmptyContent } from '@/src/components/empty-content';
import { ErrorRetry } from '@/src/components/error-retry';
import { Iconify } from '@/src/components/iconify';
import { TableSkeleton } from '@/src/components/table-skeleton';
import { Typo } from '@/src/components/typo';
import { ShowsSectionCard } from '@/src/sections/performance-shows/components/shows-section-card';
import { MaterialGroupCards } from '@/src/sections/performance-materials/components/material-group-cards';
import { MaterialGroupTable } from '@/src/sections/performance-materials/components/material-group-table';
import type {
  PerformanceMaterialsBodyStatus,
  PerformanceMaterialsViewModel,
} from '@/src/sections/performance-materials/view/use-performance-materials-view-model';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';

interface MaterialsCardProps {
  bodyStatus: PerformanceMaterialsBodyStatus;
  bodyErrorMessage: string | null;
  onBodyRetry: () => void;
  card: PerformanceMaterialsViewModel['card'];
}

/** 화면에 보이는(display:none 이 아닌) 쪽에서 버튼을 찾는다 — 표와 카드가 함께 DOM 에 있다 */
function findMoveButton(
  root: HTMLElement,
  id: string,
  direction: number
): HTMLButtonElement | null {
  const selector = `button[data-move-id="${CSS.escape(id)}"][data-move-dir="${direction}"]`;
  const buttons = Array.from(
    root.querySelectorAll<HTMLButtonElement>(selector)
  );
  return buttons.find((button) => button.getClientRects().length > 0) ?? null;
}

export function MaterialsCard({
  bodyStatus,
  bodyErrorMessage,
  onBodyRetry,
  card,
}: MaterialsCardProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  /** ▲▼ 저장이 시작된 것을 본 이동 — 저장이 끝난 뒤 한 번만 포커스를 옮긴다(버튼이 저장 중 비활성이라 포커스를 잃는다) */
  const armedMoveRef = useRef<typeof card.lastMove>(null);
  const { lastMove, isReordering } = card;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !lastMove) return;
    if (isReordering) {
      armedMoveRef.current = lastMove;
      return;
    }
    if (armedMoveRef.current !== lastMove) return;
    armedMoveRef.current = null;
    const same = findMoveButton(root, lastMove.id, lastMove.direction);
    const target =
      same && !same.disabled
        ? same
        : findMoveButton(root, lastMove.id, -lastMove.direction);
    if (target && !target.disabled) target.focus();
  }, [lastMove, isReordering]);

  const notice = (
    <Alert
      severity='info'
      icon={<Iconify icon='solar:info-circle-linear' />}
      sx={{ bgcolor: 'semantic.alert.infoBg', color: 'semantic.alert.infoFg' }}
    >
      <Typo.Badge.Regular component='p' color='inherit'>
        {MSG_TM2.NOTICE_LOGIN}
      </Typo.Badge.Regular>
      <Typo.Badge.Regular component='p' color='inherit'>
        {MSG_TM2.NOTICE_SHARE}
      </Typo.Badge.Regular>
    </Alert>
  );

  const list = (
    <>
      <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
        <MaterialGroupTable
          groups={card.groups}
          isReordering={isReordering}
          onMove={card.onMove}
          onEdit={card.onEdit}
          onDelete={card.onDelete}
        />
      </Box>
      <Box sx={{ display: { xs: 'block', lg: 'none' } }}>
        <MaterialGroupCards
          groups={card.groups}
          isReordering={isReordering}
          onMove={card.onMove}
          onEdit={card.onEdit}
          onDelete={card.onDelete}
        />
      </Box>
    </>
  );

  return (
    <ShowsSectionCard
      title={MSG_TM2.TITLE}
      subtitle={card.subtitle || undefined}
      titleId={titleId}
      isFlush
      action={
        <Button
          variant='contained'
          onClick={card.onAdd}
          startIcon={<Iconify icon='solar:add-circle-linear' />}
        >
          {MSG_TM2.ADD}
        </Button>
      }
    >
      <div ref={rootRef} className='flex flex-col gap-4'>
        <div className='px-4 md:px-6'>{notice}</div>
        {bodyStatus === 'loading' ? (
          <TableSkeleton cardBelow='lg' />
        ) : bodyStatus === 'error' ? (
          <ErrorRetry message={bodyErrorMessage ?? ''} onRetry={onBodyRetry} />
        ) : bodyStatus === 'empty' ? (
          <EmptyContent
            message={MSG_TM2.EMPTY}
            icon='solar:link-round-linear'
          />
        ) : (
          list
        )}
      </div>
    </ShowsSectionCard>
  );
}
