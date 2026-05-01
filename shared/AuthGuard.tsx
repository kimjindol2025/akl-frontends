'use client';
/**
 * AKL 공통 AuthGuard — 쿠키 SSO 기반
 *
 * - 마운트 시 GET /api/auth/me (credentials: include) 호출
 * - 인증되면 children 렌더
 * - 미인증이면 /login redirect
 * - 로그인 페이지에서는 이미 인증된 경우 /로 redirect
 */

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { getMe, type AklUser } from './auth';

interface Props {
  children: (user: AklUser) => React.ReactNode;
}

export default function AuthGuard({ children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AklUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMe().then(u => {
      if (!u) {
        if (pathname !== '/login') router.replace('/login');
      } else {
        if (pathname === '/login') router.replace('/');
        setUser(u);
      }
      setLoading(false);
    });
  }, [pathname]);

  if (loading) return (
    <div style={{
      minHeight: '100vh', background: '#0d1829',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#334155', fontSize: '13px',
    }}>
      loading...
    </div>
  );

  if (!user) return null;
  return <>{children(user)}</>;
}
