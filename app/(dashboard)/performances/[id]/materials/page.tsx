// team-materials SCR-TM2 공연 상세 '자료실' 탭 — Container 만 조립한다(Next 16: params 는 Promise).
import { PerformanceMaterialsContainer } from '@/src/sections/performance-materials/view/performance-materials-container';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <PerformanceMaterialsContainer key={id} performanceId={id} />;
}
