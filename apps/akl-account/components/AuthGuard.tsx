'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data?.data?.userId || data?.userId) {
          const user = data.data || data;
          localStorage.setItem('akl_session', JSON.stringify({ token: user.token || '', userId: user.userId, name: user.name, email: user.email, role: user.role }));
          setChecked(true);
        } else {
          router.replace('/login');
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!checked) {
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', backgroundColor:'#0d1829', color:'#94a3b8' }}>
        로딩 중...
      </div>
    );
  }

  return <>{children}</>;
}
