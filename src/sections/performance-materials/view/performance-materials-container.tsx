'use client';

// ----------------------------------------------------------------------
// SCR-TM2 `/performances/[id]/materials` 분기 컨테이너 — 공연 404(PERF_001)·조회 오류는 D04 상태 카드,
// 그 밖은 View(자료 목록의 로딩·오류·빈·내용은 View 가 bodyStatus 로 나눈다 — 팀 계정 탭과 같은 방식).
// ----------------------------------------------------------------------
import { PageContainer } from '@/src/components/page-container';
import { PerformanceDetailStateCard } from '@/src/sections/performance-detail/components/performance-detail-state-card';
import { PerformanceMaterialsView } from '@/src/sections/performance-materials/view/performance-materials-view';
import { usePerformanceMaterialsViewModel } from '@/src/sections/performance-materials/view/use-performance-materials-view-model';

interface PerformanceMaterialsContainerProps {
  performanceId: string;
}

export function PerformanceMaterialsContainer({
  performanceId,
}: PerformanceMaterialsContainerProps) {
  const vm = usePerformanceMaterialsViewModel(performanceId);
  if (vm.status !== 'ready') {
    return (
      <PageContainer>
        <PerformanceDetailStateCard
          errorMessage={vm.status === 'error' ? vm.errorMessage : null}
          onRetry={vm.onRetry}
        />
      </PageContainer>
    );
  }
  return <PerformanceMaterialsView performanceId={performanceId} vm={vm} />;
}
