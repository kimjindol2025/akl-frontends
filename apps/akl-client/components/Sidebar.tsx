'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const menuItems = [
  { href: '/companies', label: '기업' },
  { href: '/orders', label: '주문' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  function logout() {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  }

  return (
    <div style={{
      width: '220px',
      minWidth: '220px',
      background: '#162035',
      borderRight: '1px solid #1e3050',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
    }}>
      <div style={{
        padding: '20px 16px',
        borderBottom: '1px solid #1e3050',
      }}>
        <span style={{ color: '#6366f1', fontWeight: 700, fontSize: '16px' }}>AKL Client</span>
      </div>
      <nav style={{ flex: 1, padding: '12px 0' }}>
        {menuItems.map(item => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'block',
                padding: '10px 20px',
                color: active ? '#e2e8f0' : '#94a3b8',
                background: active ? '#1e3050' : 'transparent',
                borderLeft: active ? '3px solid #6366f1' : '3px solid transparent',
                textDecoration: 'none',
                fontSize: '14px',
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div style={{ padding: '12px 16px', borderTop: '1px solid #1e3050' }}>
        <button
          onClick={logout}
          style={{
            background: 'transparent',
            border: '1px solid #1e3050',
            color: '#94a3b8',
            borderRadius: '4px',
            padding: '6px 10px',
            fontSize: '12px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}
