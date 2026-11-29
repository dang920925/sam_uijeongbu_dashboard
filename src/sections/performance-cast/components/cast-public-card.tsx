// ----------------------------------------------------------------------
// SCR-D14 맨 위 '홈페이지 공개'(design §12) — (U68 · 사용자 결정 2026-11-30) 공개 스위치(castPublic)를 없애고
// 읽기 전용 안내로 바꿨다: 출연진은 예매가 열리면 자동 공개(배우 비공개여도). 지금 상태 라벨 + 아직이면 이유 한 줄.
// 배우 비공개는 배우 상세 링크에만 영향 — 단원 관리(D05)·연출진 관리(D09) 링크.
// castPublic 필드·API 는 호환을 위해 남아 있지만 화면은 보내지 않는다.
// ----------------------------------------------------------------------
import Link from '@mui/material/Link';
import NextLink from 'next/link';

import { paths } from '@/app/paths';
import { Label } from '@/src/components/label';
import { Typo } from '@/src/components/typo';
import { PerformanceDetailSectionCard } from '@/src/sections/performance-detail/components/performance-detail-section-card';
import { MSG_D14 } from '@/src/shared/messages/d14';

interface CastPublicCardProps {
  /** 작품 노출 ∧ 한 회차라도 예매 열림 */
  isPublic: boolean;
  /** 공개 전일 때 이유 한 줄(작품 비노출 / 예매 전) — 공개 중이면 null */
  waitReason: string | null;
}

export function CastPublicCard({ isPublic, waitReason }: CastPublicCardProps) {
  return (
    <PerformanceDetailSectionCard title={MSG_D14.PUBLIC_TITLE}>
      <div className='flex flex-col gap-2' data-testid='cast-public-card'>
        <div className='flex flex-wrap items-center gap-2'>
          <Label tone={isPublic ? 'success' : 'neutral'}>
            {isPublic ? MSG_D14.PUBLIC_NOW_LABEL : MSG_D14.PUBLIC_NOT_YET_LABEL}
          </Label>
          {waitReason ? (
            <Typo.Caption.Regular color='text.secondary'>
              {waitReason}
            </Typo.Caption.Regular>
          ) : null}
        </div>
        <Typo.Badge.Regular color='text.secondary'>
          {MSG_D14.PUBLIC_AUTO}
        </Typo.Badge.Regular>
        <Typo.Caption.Regular color='text.secondary'>
          {MSG_D14.PUBLIC_PROFILE_HELP}{' '}
          <Link component={NextLink} href={paths.members.root}>
            {MSG_D14.LINK_MEMBERS}
          </Link>
          {' · '}
          <Link component={NextLink} href={paths.staff}>
            {MSG_D14.LINK_STAFF}
          </Link>
        </Typo.Caption.Regular>
      </div>
    </PerformanceDetailSectionCard>
  );
}
