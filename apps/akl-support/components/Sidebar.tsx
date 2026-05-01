'use client';
import { useRouter, usePathname } from 'next/navigation';

const menus = [
  { label: '티켓 목록', href: '/tickets' },
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  function handleLogout() {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  }

  return (
    <div style={{
      width: '220px',
      minHeight: '100vh',
      background: '#162035',
      borderRight: '1px solid #1e3050',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
    }}>
      <div style={{
        padding: '24px 20px',
        borderBottom: '1px solid #1e3050',
      }}>
        <div style={{ color: '#6366f1', fontSize: '20px', fontWeight: '700' }}>AKL Support</div>
      </div>
      <nav style={{ flex: 1, padding: '16px 0' }}>
        {menus.map(m => {
          const active = pathname === m.href || (m.href === '/tickets' && pathname.startsWith('/tickets'));
          return (
            <a
              key={m.href}
              href={m.href}
              style={{
                display: 'block',
                padding: '10px 20px',
                color: active ? '#6366f1' : '#94a3b8',
                background: active ? '#6366f110' : 'transparent',
                borderLeft: active ? '3px solid #6366f1' : '3px solid transparent',
                fontSize: '14px',
                fontWeight: active ? '600' : '400',
              }}
            >
              {m.label}
            </a>
          );
        })}
      </nav>
      <div style={{ padding: '16px 20px', borderTop: '1px solid #1e3050' }}>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '8px',
            background: 'transparent',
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
