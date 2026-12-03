'use client';

// ----------------------------------------------------------------------
// 팀 자료실 쿼리 키와 훅(team-materials FN-TM1). 자료는 공개 페이지·다른 도메인과 무관해
// 변경 뒤 ROOT_KEYS.material 만 다시 받는다.
// 순서 변경은 낙관 표시(designer §4.2): onMutate 에서 바로 옮기고, 실패하면 원래 순서로 되돌린 뒤
// 다시 조회한다(MAT_002 = 다른 탭 변경 → 서버 목록으로 맞춤).
// ----------------------------------------------------------------------
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createMaterial,
  deleteMaterial,
  fetchMaterials,
  patchMaterial,
  reorderMaterials,
} from '@/src/api/performance-materials';
import { applyMaterialOrder } from '@/src/api/performance-materials-mapper';
import { ROOT_KEYS } from '@/src/api/root-keys';
import type {
  AdminMaterial,
  MaterialCreateRequest,
  MaterialPatchRequest,
} from '@/src/types/performance-materials';

export const materialKeys = {
  all: ROOT_KEYS.material,
  list: (performanceId: string) =>
    [...materialKeys.all, 'list', performanceId] as const,
};

export function useMaterials(performanceId: string) {
  return useQuery({
    queryKey: materialKeys.list(performanceId),
    queryFn: () => fetchMaterials(performanceId),
  });
}

function useInvalidateMaterials() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: materialKeys.all });
}

export function useCreateMaterial(performanceId: string) {
  const invalidate = useInvalidateMaterials();
  return useMutation({
    mutationFn: (body: MaterialCreateRequest) =>
      createMaterial(performanceId, body),
    onSuccess: invalidate,
  });
}

/** 404 MAT_001(대상이 사라짐)도 목록을 다시 받아야 해서 onSettled */
export function usePatchMaterial() {
  const invalidate = useInvalidateMaterials();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: MaterialPatchRequest }) =>
      patchMaterial(id, body),
    onSettled: invalidate,
  });
}

export function useDeleteMaterial() {
  const invalidate = useInvalidateMaterials();
  return useMutation({
    mutationFn: (id: string) => deleteMaterial(id),
    onSettled: invalidate,
  });
}

export function useReorderMaterials(performanceId: string) {
  const queryClient = useQueryClient();
  const key = materialKeys.list(performanceId);
  return useMutation({
    mutationFn: (materialIds: string[]) =>
      reorderMaterials(performanceId, materialIds),
    onMutate: async (materialIds) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<AdminMaterial[]>(key);
      if (previous)
        queryClient.setQueryData(
          key,
          applyMaterialOrder(previous, materialIds)
        );
      return { previous };
    },
    onError: (_error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (items) => queryClient.setQueryData(key, items),
    onSettled: (_data, error) =>
      error ? queryClient.invalidateQueries({ queryKey: key }) : undefined,
  });
}
