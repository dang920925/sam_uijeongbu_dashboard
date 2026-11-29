// ----------------------------------------------------------------------
// (U69) 예매가 시작된 작품 없음 — 공연은 있지만 오늘 이후 회차 중 예매가 열린 것이 없을 때.
// 안내 + [예매가 닫힌 작품도 보기](지난·닫힌 공연의 예매로 가는 길) + [공연 관리로 이동](회차·예매 탭은 공연 상세 안).
// ----------------------------------------------------------------------
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Link from 'next/link';

import { EmptyContent } from '@/src/components/empty-content';
import { paths } from '@/app/paths';
import { MSG_D12 } from '@/src/shared/messages/d12';

interface NoStartedPerformanceProps {
  onShowClosed: () => void;
}

export function NoStartedPerformance({
  onShowClosed,
}: NoStartedPerformanceProps) {
  return (
    <Card>
      <div className='flex flex-col items-center gap-3 px-4 pb-8'>
        <EmptyContent message={MSG_D12.NO_STARTED} icon='solar:ticket-linear' />
        <div className='flex flex-wrap justify-center gap-2'>
          <Button variant='contained' onClick={onShowClosed}>
            {MSG_D12.PERF_SHOW_CLOSED}
          </Button>
          <Button
            component={Link}
            href={paths.performances.root}
            variant='outlined'
            color='inherit'
          >
            {MSG_D12.NO_PERF_GO}
          </Button>
        </div>
      </div>
    </Card>
  );
}
