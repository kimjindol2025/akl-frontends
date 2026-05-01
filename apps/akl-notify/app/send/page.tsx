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

function Sidebar({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const pathname = usePathname();
  const menuItems = [
    { href: '/notifications', label: '알림 목록' },
    { href: '/send', label: '알림 발송' },
    { href: '/webhooks', label: '웹훅' },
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

export default function SendPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'info' | 'warning' | 'error' | 'success'>('info');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.push('/login'); return; }
    setSession(JSON.parse(raw) as Session);
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.push('/login');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/notify/notifications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ title, message, type }),
      });

      if (res.ok) {
        setResult({ ok: true, msg: '알림이 발송되었습니다.' });
        setTitle('');
        setMessage('');
        setType('info');
      } else {
        const data = await res.json();
        setResult({ ok: false, msg: data.error || '발송 실패' });
      }
    } catch {
      setResult({ ok: false, msg: '서버 연결 오류' });
    } finally {
      setLoading(false);
    }
  };

  if (!session) return null;

  const inputStyle = {
    width: '100%',
    background: '#0d1829',
    border: '1px solid #1e3050',
    borderRadius: '6px',
    padding: '10px 12px',
    color: '#e2e8f0',
    fontSize: '14px',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar session={session} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#e2e8f0', marginBottom: '24px' }}>
          알림 발송
        </h2>

        <div style={{
          background: '#162035',
          border: '1px solid #1e3050',
          borderRadius: '10px',
          padding: '28px',
          maxWidth: '520px',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                유형
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
                style={{
                  ...inputStyle,
                  width: 'auto',
                  cursor: 'pointer',
                }}
              >
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                제목
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="알림 제목"
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                내용
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={5}
                placeholder="알림 내용을 입력하세요..."
                style={{
                  ...inputStyle,
                  resize: 'vertical',
                  lineHeight: '1.5',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {result && (
              <p style={{ color: result.ok ? '#4ade80' : '#ef4444', fontSize: '13px' }}>
                {result.msg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#6366f1',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '10px 24px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                alignSelf: 'flex-start',
              }}
            >
              {loading ? '발송 중...' : '발송'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
