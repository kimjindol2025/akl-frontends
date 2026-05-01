'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const sessionStr = localStorage.getItem('akl_session');
    if (!sessionStr) {
      router.replace('/login');
    } else {
      router.replace('/dashboard');
    }
  }, [router]);

  return null;
}
