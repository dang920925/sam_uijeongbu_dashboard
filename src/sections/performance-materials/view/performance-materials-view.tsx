'use client';

// ----------------------------------------------------------------------
// SCR-TM2 공연 상세 '자료실' 탭 View(designer §3) — 공연 상세 머리(탭 '자료실') → 자료실 카드 +
// 추가·수정 다이얼로그 + 삭제 확인(ConfirmDialog, 제목 없음). props 만으로 렌더.
// ----------------------------------------------------------------------
import Skeleton from '@mui/material/Skeleton';

import { ConfirmDialog } from '@/src/components/confirm-dialog';
import { PageContainer } from '@/src/components/page-container';
import { SectionStack } from '@/src/components/section-stack';
import { PerformanceDetailHead } from '@/src/sections/performance-detail/components/performance-detail-head';
import { MaterialFormDialog } from '@/src/sections/performance-materials/components/material-form-dialog';
import { MaterialsCard } from '@/src/sections/performance-materials/components/materials-card';
import type { PerformanceMaterialsViewModel } from '@/src/sections/performance-materials/view/use-performance-materials-view-model';
import { MSG_COMMON } from '@/src/shared/messages/common';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';

interface PerformanceMaterialsViewProps {
  performanceId: string;
  vm: PerformanceMaterialsViewModel;
}

export function PerformanceMaterialsView({
  performanceId,
  vm,
}: PerformanceMaterialsViewProps) {
  return (
    <PageContainer>
      <SectionStack>
        <PerformanceDetailHead
          performanceId={performanceId}
          title={vm.title ?? <Skeleton variant='text' width={160} />}
          current='materials'
        />
        <MaterialsCard
          bodyStatus={vm.bodyStatus}
          bodyErrorMessage={vm.bodyErrorMessage}
          onBodyRetry={vm.onBodyRetry}
          card={vm.card}
        />
      </SectionStack>
      <MaterialFormDialog dialog={vm.dialog} />
      <ConfirmDialog
        open={vm.deleteConfirm.isOpen}
        message={MSG_TM2.DELETE_CONFIRM}
        description={vm.deleteConfirm.description}
        confirmLabel={MSG_COMMON.DELETE}
        isLoading={vm.deleteConfirm.isLoading}
        onConfirm={vm.deleteConfirm.onConfirm}
        onCancel={vm.deleteConfirm.onCancel}
      />
    </PageContainer>
  );
}
