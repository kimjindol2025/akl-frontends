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

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  read: boolean;
  createdAt: string;
  timestamp?: string;
}

const TYPE_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  info:    { bg: 'rgba(99,102,241,0.15)',  color: '#6366f1', label: 'INFO' },
  warning: { bg: 'rgba(251,191,36,0.15)',  color: '#fbbf24', label: 'WARNING' },
  error:   { bg: 'rgba(239,68,68,0.15)',   color: '#ef4444', label: 'ERROR' },
  success: { bg: 'rgba(74,222,128,0.15)',  color: '#4ade80', label: 'SUCCESS' },
};

function Sidebar({ session, unreadCount, onLogout }: { session: Session; unreadCount: number; onLogout: () => void }) {
  const pathname = usePathname();
  const menuItems = [
    { href: '/notifications', label: '알림 목록', badge: unreadCount },
    { href: '/send', label: '알림 발송', badge: 0 },
    { href: '/webhooks', label: '웹훅', badge: 0 },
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
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#e2e8f0' }}>AKL Notify</div>
        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>{session.email}</div>
      </div>
      <nav style={{ padding: '16px 12px' }}>
        {menuItems.map((item) => (
          <a key={item.href} href={item.href} style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '9px 12px',
            borderRadius: '6px',
            fontSize: '14px',
            color: pathname === item.href ? '#6366f1' : '#94a3b8',
            background: pathname === item.href ? 'rgba(99,102,241,0.1)' : 'transparent',
            marginBottom: '4px',
            fontWeight: pathname === item.href ? 600 : 400,
          }}>
            <span>{item.label}</span>
            {item.badge > 0 && (
              <span style={{
                background: '#ef4444',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: '10px',
                minWidth: '18px',
                textAlign: 'center',
              }}>
                {item.badge}
              </span>
            )}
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

export default function NotificationsPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingId, setMarkingId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.push('/login'); return; }
    const s = JSON.parse(raw) as Session;
    setSession(s);

    fetch('/api/notify/notifications', {
      headers: { Authorization: `Bearer ${s.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data.notifications || data.data || [];
        setNotifications(list);
      })
      .catch(() => setError('알림을 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.push('/login');
  };

  const handleMarkRead = async (id: string) => {
    if (!session) return;
    setMarkingId(id);
    try {
      const res = await fetch(`/api/notify/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read: true } : n))
        );
      }
    } catch {
      // ignore
    } finally {
      setMarkingId(null);
    }
  };

  const formatTime = (ts: string) => {
    try { return new Date(ts).toLocaleString('ko-KR'); } catch { return ts; }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!session) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar session={session} unreadCount={unreadCount} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#e2e8f0' }}>알림 목록</h2>
          {unreadCount > 0 && (
            <span style={{
              background: '#ef4444',
              color: '#fff',
              fontSize: '12px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '12px',
            }}>
              {unreadCount}개 안 읽음
            </span>
          )}
        </div>

        {loading && <p style={{ color: '#94a3b8' }}>불러오는 중...</p>}
        {error && <p style={{ color: '#ef4444' }}>{error}</p>}

        {!loading && !error && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                알림이 없습니다.
              </div>
            ) : (
              notifications.map((n, idx) => {
                const tc = TYPE_COLORS[n.type] || TYPE_COLORS.info;
                return (
                  <div key={n.id} style={{
                    padding: '16px 20px',
                    borderBottom: idx < notifications.length - 1 ? '1px solid #1e3050' : 'none',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '16px',
                    opacity: n.read ? 0.6 : 1,
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: tc.bg,
                          color: tc.color,
                        }}>
                          {tc.label}
                        </span>
                        <span style={{ color: '#e2e8f0', fontSize: '14px', fontWeight: n.read ? 400 : 600 }}>
                          {n.title}
                        </span>
                        {!n.read && (
                          <span style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: '#6366f1',
                            display: 'inline-block',
                          }} />
                        )}
                      </div>
                      <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.5' }}>{n.message}</p>
                      <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '6px' }}>
                        {formatTime(n.createdAt || n.timestamp || '')}
                      </p>
                    </div>
                    {!n.read && (
                      <button
                        onClick={() => handleMarkRead(n.id)}
                        disabled={markingId === n.id}
                        style={{
                          padding: '5px 12px',
                          background: 'transparent',
                          border: '1px solid #1e3050',
                          borderRadius: '5px',
                          color: '#94a3b8',
                          fontSize: '12px',
                          cursor: 'pointer',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {markingId === n.id ? '...' : '읽음'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
