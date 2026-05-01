'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { label: '대시보드', href: '/dashboard', icon: '◫' },
  { label: '고객사',   href: '/accounts',  icon: '🏢' },
  { label: '담당자',   href: '/contacts',  icon: '👤' },
  { label: '딜',       href: '/deals',     icon: '💼' },
];

export default function Sidebar() {
  const router   = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('crm_sidebar');
      if (saved !== null) setCollapsed(saved === '1');
    } catch {}
  }, []);

  const toggle = () => {
    setCollapsed(v => {
      const next = !v;
      try { localStorage.setItem('crm_sidebar', next ? '1' : '0'); } catch {}
      return next;
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  };

  const w = collapsed ? '56px' : '220px';

  return (
    <aside style={{
      width: w, minWidth: w, minHeight: '100vh',
      backgroundColor: '#162035', borderRight: '1px solid #1e3050',
      display: 'flex', flexDirection: 'column', flexShrink: 0,
      transition: 'width 0.2s ease, min-width 0.2s ease',
      overflow: 'hidden',
    }}>
      {/* 헤더 */}
      <div style={{
        padding: collapsed ? '20px 0' : '20px 16px',
        borderBottom: '1px solid #1e3050',
        display: 'flex', alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: '8px',
      }}>
        {!collapsed && (
          <div>
            <div style={{ fontSize: '17px', fontWeight: '700', color: '#6366f1', letterSpacing: '-0.3px', whiteSpace: 'nowrap' }}>AKL CRM</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px', whiteSpace: 'nowrap' }}>고객 관계 관리</div>
          </div>
        )}
        <button
          onClick={toggle}
          title={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
          style={{
            width: '28px', height: '28px', flexShrink: 0,
            background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)',
            borderRadius: '6px', color: '#6366f1', fontSize: '14px',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            lineHeight: 1,
          }}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* 네비게이션 */}
      <nav style={{ flex: 1, padding: collapsed ? '12px 8px' : '12px 10px' }}>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              title={collapsed ? item.label : undefined}
              style={{
                display: 'flex', alignItems: 'center',
                gap: collapsed ? '0' : '10px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                width: '100%', textAlign: 'left',
                padding: collapsed ? '10px 0' : '10px 12px',
                marginBottom: '2px',
                backgroundColor: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                border: active ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                borderRadius: '8px',
                color: active ? '#818cf8' : '#94a3b8',
                fontSize: '14px', fontWeight: active ? '600' : '400',
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              <span style={{ fontSize: '16px', lineHeight: 1 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* 로그아웃 */}
      <div style={{ padding: collapsed ? '12px 8px' : '12px 10px', borderTop: '1px solid #1e3050' }}>
        <button
          onClick={handleLogout}
          title={collapsed ? '로그아웃' : undefined}
          style={{
            display: 'flex', alignItems: 'center',
            gap: collapsed ? '0' : '10px',
            justifyContent: collapsed ? 'center' : 'flex-start',
            width: '100%', textAlign: 'left',
            padding: collapsed ? '10px 0' : '10px 12px',
            backgroundColor: 'transparent', border: '1px solid transparent',
            borderRadius: '8px', color: '#64748b', fontSize: '14px',
            cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: '16px' }}>↩</span>
          {!collapsed && <span>로그아웃</span>}
        </button>
      </div>
    </aside>
  );
}
