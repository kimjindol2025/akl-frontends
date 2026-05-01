'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const menuItems = [
  { label: '직원 관리', href: '/employees' },
  { label: '근태', href: '/attendance' },
  { label: '휴가', href: '/leaves' },
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) {
      router.replace('/login');
      return;
    }
    try {
      const session = JSON.parse(raw);
      setUserName(session.name || session.email || '');
    } catch {
      router.replace('/login');
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  };

  return (
    <div
      style={{
        width: '220px',
        minHeight: '100vh',
        backgroundColor: '#162035',
        borderRight: '1px solid #1e3050',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}
    >
      <div style={{ padding: '24px 20px 16px' }}>
        <h1 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#e2e8f0' }}>
          AKL HR
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94a3b8' }}>인사 관리 시스템</p>
      </div>

      <nav style={{ flex: 1, padding: '8px 12px' }}>
        {menuItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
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

      <div
        style={{
          padding: '16px 20px',
          borderTop: '1px solid #1e3050',
        }}
      >
        {userName && (
          <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#94a3b8' }}>{userName}</p>
        )}
        <button
          onClick={handleLogout}
          style={{
            padding: '8px 14px',
            backgroundColor: 'transparent',
            border: '1px solid #1e3050',
            borderRadius: '6px',
            color: '#94a3b8',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}
