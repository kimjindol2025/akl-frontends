'use client';
/**
 * AKL 공통 사이드바
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logout } from './auth';

interface NavItem {
  href: string;
  label: string;
  icon?: string;
}

interface Props {
  serviceName: string;
  accentColor?: string;
  navItems: NavItem[];
  user: { name: string; email: string; role: string };
}

export default function Sidebar({ serviceName, accentColor = '#6366f1', navItems, user }: Props) {
  const pathname = usePathname();

  return (
    <div style={{
      width: '220px', minHeight: '100vh', flexShrink: 0,
      background: '#0a1120', borderRight: '1px solid #1e3050',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* 서비스명 */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid #1e3050',
      }}>
        <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '3px', color: accentColor, marginBottom: '4px' }}>
          AKL SUITE
        </div>
        <div style={{ fontSize: '15px', fontWeight: 800, color: '#e2e8f0' }}>
          {serviceName}
        </div>
      </div>

      {/* 네비게이션 */}
      <nav style={{ flex: 1, padding: '12px 8px' }}>
        {navItems.map(item => {
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '9px 12px', borderRadius: '8px', marginBottom: '2px',
                background: active ? `${accentColor}20` : 'transparent',
                color: active ? accentColor : '#64748b',
                fontSize: '13px', fontWeight: active ? 600 : 400,
                cursor: 'pointer',
              }}>
                {item.icon && <span style={{ fontSize: '14px' }}>{item.icon}</span>}
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* 유저 정보 + 로그아웃 */}
      <div style={{
        padding: '16px 20px',
        borderTop: '1px solid #1e3050',
      }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', marginBottom: '2px' }}>
          {user.name}
        </div>
        <div style={{ fontSize: '11px', color: '#334155', marginBottom: '10px' }}>
          {user.email}
        </div>
        <button
          onClick={logout}
          style={{
            width: '100%', padding: '7px',
            background: 'transparent', border: '1px solid #1e3050',
            borderRadius: '6px', color: '#475569',
            fontSize: '12px', cursor: 'pointer',
          }}
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}
