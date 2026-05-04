'use client';

import { useRouter, usePathname, useEffect, useState } from 'next/navigation';

const NAV_ITEMS = [
  { label: '대시보드', href: '/dashboard' },
  { label: '유저 관리', href: '/users' },
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  };

  return (
    <aside
      style={{
        width: '220px',
        minHeight: '100vh',
        backgroundColor: '#162035',
        borderRight: '1px solid #1e3050',
        display: isMobile ? 'none' : 'flex',
        flexDirection: 'column',
        padding: '0',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '24px 20px 20px',
          borderBottom: '1px solid #1e3050',
        }}
      >
        <div
          style={{
            fontSize: '18px',
            fontWeight: '700',
            color: '#6366f1',
            letterSpacing: '-0.3px',
          }}
        >
          AKL Admin
        </div>
        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
          관리자 패널
        </div>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px' }}>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '10px 12px',
                marginBottom: '4px',
                backgroundColor: active ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                border: active ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent',
                borderRadius: '8px',
                color: active ? '#6366f1' : '#94a3b8',
                fontSize: '14px',
                fontWeight: active ? '600' : '400',
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '16px 12px', borderTop: '1px solid #1e3050' }}>
        <button
          onClick={handleLogout}
          style={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            padding: '10px 12px',
            backgroundColor: 'transparent',
            border: '1px solid transparent',
            borderRadius: '8px',
            color: '#94a3b8',
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          로그아웃
        </button>
      </div>
    </aside>
  );
}
