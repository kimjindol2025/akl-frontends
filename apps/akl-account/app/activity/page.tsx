'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Activity {
  id: string;
  action: string;
  description?: string;
  ip?: string;
  createdAt: string;
  timestamp?: string;
}

function Sidebar({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const pathname = usePathname();
  const menuItems = [
    { href: '/profile', label: '프로필' },
    { href: '/password', label: '비밀번호 변경' },
    { href: '/activity', label: '활동 로그' },
  ];

  return (
    <div style={{
      width: '220px',
      minHeight: '100vh',
      background: '#162035',
      borderRight: '1px solid #1e3050',
      padding: '24px 0',
      flexShrink: 0,
      position: 'relative',
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #1e3050' }}>
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#e2e8f0' }}>내 계정</div>
        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>{session.email}</div>
      </div>
      <nav style={{ padding: '16px 12px' }}>
        {menuItems.map((item) => (
          <a key={item.href} href={item.href} style={{
            display: 'block',
            padding: '9px 12px',
            borderRadius: '6px',
            fontSize: '14px',
            color: pathname === item.href ? '#6366f1' : '#94a3b8',
            background: pathname === item.href ? 'rgba(99,102,241,0.1)' : 'transparent',
            marginBottom: '4px',
            fontWeight: pathname === item.href ? 600 : 400,
          }}>
            {item.label}
          </a>
        ))}
      </nav>
      <div style={{ position: 'absolute', bottom: '24px', padding: '0 12px', width: '220px' }}>
        <button onClick={onLogout} style={{
          width: '100%',
          padding: '9px 12px',
          background: 'transparent',
          border: '1px solid #1e3050',
          borderRadius: '6px',
          color: '#94a3b8',
          fontSize: '14px',
          cursor: 'pointer',
          textAlign: 'left',
        }}>
          로그아웃
        </button>
      </div>
    </div>
  );
}

export default function ActivityPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.push('/login'); return; }
    const s = JSON.parse(raw) as Session;
    setSession(s);

    fetch('/api/account/activity?limit=50', {
      headers: { Authorization: `Bearer ${s.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data.activities || data.data || [];
        setActivities(list.slice(0, 50));
      })
      .catch(() => setError('활동 로그를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.push('/login');
  };

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleString('ko-KR');
    } catch {
      return ts;
    }
  };

  if (!session) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar session={session} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#e2e8f0', marginBottom: '24px' }}>
          활동 로그
        </h2>

        {loading && <p style={{ color: '#94a3b8' }}>불러오는 중...</p>}
        {error && <p style={{ color: '#ef4444' }}>{error}</p>}

        {!loading && !error && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            {activities.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                활동 로그가 없습니다.
              </div>
            ) : (
              <div>
                {activities.map((act, idx) => (
                  <div
                    key={act.id || idx}
                    style={{
                      padding: '14px 20px',
                      borderBottom: idx < activities.length - 1 ? '1px solid #1e3050' : 'none',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '16px',
                    }}
                  >
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: '#6366f1',
                      marginTop: '6px',
                      flexShrink: 0,
                    }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ color: '#e2e8f0', fontSize: '14px', fontWeight: 500 }}>
                        {act.action}
                      </div>
                      {act.description && (
                        <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '3px' }}>
                          {act.description}
                        </div>
                      )}
                      {act.ip && (
                        <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '2px' }}>
                          IP: {act.ip}
                        </div>
                      )}
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: '12px', flexShrink: 0 }}>
                      {formatTime(act.createdAt || act.timestamp || '')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
