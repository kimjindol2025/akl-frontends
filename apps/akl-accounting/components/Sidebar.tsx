'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const menuItems = [
  { href: '/dashboard', label: '대시보드' },
  { href: '/transactions', label: '거래' },
  { href: '/journal', label: '분개' },
  { href: '/accounts', label: '계정' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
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
    <aside
      style={{
        width: '220px',
        minHeight: '100vh',
        backgroundColor: '#162035',
        borderRight: '1px solid #1e3050',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 0',
        flexShrink: 0,
      }}
    >
      <div style={{ padding: '0 20px 24px 20px', borderBottom: '1px solid #1e3050' }}>
        <h1 style={{ fontSize: '16px', fontWeight: '700', color: '#e2e8f0', margin: 0 }}>
          AKL Accounting
        </h1>
        {userName && (
          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>{userName}</p>
        )}
      </div>

      <nav style={{ flex: 1, padding: '16px 0' }}>
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <a
              key={item.href}
              href={item.href}
              style={{
                display: 'block',
                padding: '10px 20px',
                fontSize: '14px',
                color: isActive ? '#6366f1' : '#94a3b8',
                backgroundColor: isActive ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                borderLeft: isActive ? '3px solid #6366f1' : '3px solid transparent',
                textDecoration: 'none',
                fontWeight: isActive ? '600' : '400',
                transition: 'all 0.15s',
              }}
            >
              {item.label}
            </a>
          );
        })}
      </nav>

      <div style={{ padding: '16px 20px', borderTop: '1px solid #1e3050' }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '8px 12px',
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
    </aside>
  );
}
