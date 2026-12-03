'use client';

// ----------------------------------------------------------------------
// SCR-TM2 공연 상세 '자료실' 탭 ViewModel(team-materials FN-TM1 · designer §3·§4.2). JSX 없음.
// - 공연(제목·404)은 D04 상태 카드, 자료 목록은 본문 로딩·오류·빈·내용.
// - 목록은 종류 묶음(대본→악보→MR→AR→기타, 빈 묶음 숨김). ▲▼ 는 같은 묶음 안만, 묶음 순서대로 펼친 전체 id 를 PUT.
//   낙관 이동·실패 되돌림·다시 조회는 useReorderMaterials 가 하고, 여기서는 실패 스낵바(MAT_002 는 서버 문구)만 띄운다.
// - 순서 저장 중(수정 뒤 종류 이동 포함)에는 모든 ▲▼ 를 막고, 끝나면 옮긴 행의 같은 방향 버튼으로 포커스를 돌린다.
// ----------------------------------------------------------------------
import { useState } from 'react';

import { usePerformance } from '@/src/api/performance-queries';
import {
  useDeleteMaterial,
  useMaterials,
  useReorderMaterials,
} from '@/src/api/performance-materials-queries';
import { useAppSnackbar } from '@/src/hooks/use-app-snackbar';
import {
  moveWithinGroup,
  toMaterialGroups,
  type MaterialMoveDirection,
} from '@/src/sections/performance-materials/utils/material-groups';
import { useMaterialDialog } from '@/src/sections/performance-materials/view/use-material-dialog';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import {
  isNotFoundError,
  toApiErrorMessage,
} from '@/src/utils/api-error-message';

export type PerformanceMaterialsStatus = 'not-found' | 'error' | 'ready';
export type PerformanceMaterialsBodyStatus =
  'loading' | 'error' | 'empty' | 'ready';

/** 마지막 ▲▼ — 저장이 끝나면 이 행의 같은 방향(막혔으면 반대) 버튼으로 포커스 */
export interface MaterialMoveFocus {
  id: string;
  direction: MaterialMoveDirection;
}

export function usePerformanceMaterialsViewModel(performanceId: string) {
  const snackbar = useAppSnackbar();
  const performanceQuery = usePerformance(performanceId);
  const materialsQuery = useMaterials(performanceId);
  const reorder = useReorderMaterials(performanceId);
  const remove = useDeleteMaterial();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<MaterialMoveFocus | null>(null);

  const items = materialsQuery.data ?? [];
  const fail = (error: unknown) => snackbar.error(toApiErrorMessage(error));
  const saveOrder = (materialIds: string[]) =>
    reorder.mutate(materialIds, { onError: fail });
  const dialog = useMaterialDialog({
    performanceId,
    items,
    snackbar,
    // 수정 뒤 종류 이동 저장은 ▲▼ 포커스 복귀 대상이 아니다
    onReorder: (materialIds) => {
      setLastMove(null);
      saveOrder(materialIds);
    },
  });

  const status: PerformanceMaterialsStatus = performanceQuery.isError
    ? isNotFoundError(performanceQuery.error)
      ? 'not-found'
      : 'error'
    : 'ready';
  const bodyStatus: PerformanceMaterialsBodyStatus = materialsQuery.isPending
    ? 'loading'
    : materialsQuery.isError
      ? 'error'
      : items.length === 0
        ? 'empty'
        : 'ready';
  const deleteTarget = items.find((item) => item.id === deleteId) ?? null;

  return {
    status,
    errorMessage: performanceQuery.isError
      ? toApiErrorMessage(performanceQuery.error)
      : null,
    onRetry: () => void performanceQuery.refetch(),
    title: performanceQuery.data?.title ?? null,
    bodyStatus,
    bodyErrorMessage: materialsQuery.isError
      ? toApiErrorMessage(materialsQuery.error)
      : null,
    onBodyRetry: () => void materialsQuery.refetch(),
    card: {
      subtitle: materialsQuery.isSuccess ? MSG_TM2.SUBTITLE(items.length) : '',
      groups: toMaterialGroups(items),
      isReordering: reorder.isPending,
      lastMove,
      onAdd: dialog.onOpenCreate,
      onMove: (id: string, direction: MaterialMoveDirection) => {
        if (reorder.isPending) return;
        const ids = moveWithinGroup(items, id, direction);
        if (!ids) return;
        setLastMove({ id, direction });
        saveOrder(ids);
      },
      onEdit: (id: string) => {
        const material = items.find((item) => item.id === id);
        if (material) dialog.onOpenEdit(material);
      },
      onDelete: (id: string) => setDeleteId(id),
    },
    dialog: dialog.state,
    deleteConfirm: {
      isOpen: deleteTarget !== null,
      description: deleteTarget?.title ?? null,
      isLoading: remove.isPending,
      onConfirm: () => {
        if (!deleteId) return;
        remove.mutate(deleteId, {
          onSuccess: () => {
            setDeleteId(null);
            snackbar.success(MSG_TM2.DELETED);
          },
          onError: (error) => {
            setDeleteId(null);
            fail(error);
          },
        });
      },
      onCancel: () => setDeleteId(null),
    },
  };
}

export type PerformanceMaterialsViewModel = ReturnType<
  typeof usePerformanceMaterialsViewModel
>;
