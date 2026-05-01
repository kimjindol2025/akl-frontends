'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) {
      router.replace('/login');
      return;
    }
    try {
      const session = JSON.parse(raw);
      if (!session?.token) {
        router.replace('/login');
        return;
      }
      router.replace('/dashboard');
    } catch {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        backgroundColor: '#0d1829',
        color: '#94a3b8',
      }}
    >
      로딩 중...
    </div>
  );
}
