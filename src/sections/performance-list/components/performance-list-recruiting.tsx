// ----------------------------------------------------------------------
// 단원 모집 중 표시 — 사람 추가 아이콘 + "모집 중". 상태 배지와 색이 겹치지 않게 노출 표시처럼
// Label 대신 아이콘 + 글자(recruiting-switch SCR-RS3, S-code-rs-09). 끔이면 아무것도 그리지 않는다.
// ----------------------------------------------------------------------
import { Iconify } from '@/src/components/iconify';
import { Typo } from '@/src/components/typo';

interface PerformanceListRecruitingProps {
  /** 켬 = "모집 중", 끔 = null(빈칸) */
  label: string | null;
}

export function PerformanceListRecruiting({
  label,
}: PerformanceListRecruitingProps) {
  if (label === null) return null;
  return (
    <span className='inline-flex items-center gap-1'>
      <Iconify icon='solar:user-plus-linear' sx={{ color: 'text.primary' }} />
      <Typo.Badge.Regular color='text.primary'>{label}</Typo.Badge.Regular>
    </span>
  );
}
