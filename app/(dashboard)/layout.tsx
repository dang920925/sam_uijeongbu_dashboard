// 관리 화면 공통 틀(SCR-D00) — 사이드바·헤더는 라우트 이동에도 다시 그리지 않는다.
// (apk-push J-AP4) 관리자 앱 안이면 로그인 뒤 한 번 앱 기기 등록을 다시 올린다(그리는 것 없음).
import type { ReactNode } from 'react';

import { AdminLayout } from '@/src/layouts/admin/admin-layout';
import { AppPushReregister } from '@/src/layouts/admin/app-push-reregister';

export default function DashboardGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AdminLayout>
      <AppPushReregister />
      {children}
    </AdminLayout>
  );
}
