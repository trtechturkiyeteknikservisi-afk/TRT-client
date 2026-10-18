'use client';

import { useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { adminLandingPath } from '@/lib/admin-permissions';

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const landing = adminLandingPath(user);
      router.replace(landing || '/');
    } catch {
      router.replace('/trt-secure-panel-2026/login');
    }
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
    </div>
  );
}
