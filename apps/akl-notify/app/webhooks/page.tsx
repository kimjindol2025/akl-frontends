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

interface Webhook {
  id: string;
  url: string;
  events: string[];
  active?: boolean;
  createdAt?: string;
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

const ALL_EVENTS = ['notification.created', 'notification.read', 'notification.deleted'];

export default function WebhooksPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState('');

  // Form state
  const [url, setUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [registering, setRegistering] = useState(false);
  const [regResult, setRegResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.push('/login'); return; }
    const s = JSON.parse(raw) as Session;
    setSession(s);

    fetch('/api/notify/webhooks', {
      headers: { Authorization: `Bearer ${s.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data.webhooks || data.data || [];
        setWebhooks(list);
      })
      .catch(() => setListError('웹훅 목록을 불러오지 못했습니다.'))
      .finally(() => setLoadingList(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.push('/login');
  };

  const toggleEvent = (ev: string) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    );
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (selectedEvents.length === 0) {
      setRegResult({ ok: false, msg: '이벤트를 하나 이상 선택하세요.' });
      return;
    }
    setRegistering(true);
    setRegResult(null);

    try {
      const res = await fetch('/api/notify/webhooks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({ url, events: selectedEvents }),
      });

      const data = await res.json();

      if (res.ok) {
        setRegResult({ ok: true, msg: '웹훅이 등록되었습니다.' });
        setUrl('');
        setSelectedEvents([]);
        // 목록에 추가
        const newHook: Webhook = data.webhook || data || { id: Date.now().toString(), url, events: selectedEvents };
        setWebhooks((prev) => [newHook, ...prev]);
      } else {
        setRegResult({ ok: false, msg: data.error || '등록 실패' });
      }
    } catch {
      setRegResult({ ok: false, msg: '서버 연결 오류' });
    } finally {
      setRegistering(false);
    }
  };

  const formatTime = (ts?: string) => {
    if (!ts) return '-';
    try { return new Date(ts).toLocaleString('ko-KR'); } catch { return ts; }
  };

  if (!session) return null;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar session={session} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#e2e8f0', marginBottom: '24px' }}>
          웹훅
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '680px' }}>
          {/* 웹훅 등록 폼 */}
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            padding: '24px',
          }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0', marginBottom: '20px' }}>
              웹훅 등록
            </h3>
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                  URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  required
                  placeholder="https://example.com/webhook"
                  style={{
                    width: '100%',
                    background: '#0d1829',
                    border: '1px solid #1e3050',
                    borderRadius: '6px',
                    padding: '10px 12px',
                    color: '#e2e8f0',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '10px' }}>
                  이벤트
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {ALL_EVENTS.map((ev) => (
                    <label key={ev} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(ev)}
                        onChange={() => toggleEvent(ev)}
                        style={{ accentColor: '#6366f1', width: '15px', height: '15px' }}
                      />
                      <span style={{ color: '#e2e8f0', fontSize: '13px', fontFamily: 'monospace' }}>{ev}</span>
                    </label>
                  ))}
                </div>
              </div>

              {regResult && (
                <p style={{ color: regResult.ok ? '#4ade80' : '#ef4444', fontSize: '13px' }}>
                  {regResult.msg}
                </p>
              )}

              <button
                type="submit"
                disabled={registering}
                style={{
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '9px 20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: registering ? 'not-allowed' : 'pointer',
                  opacity: registering ? 0.7 : 1,
                  alignSelf: 'flex-start',
                }}
              >
                {registering ? '등록 중...' : '등록'}
              </button>
            </form>
          </div>

          {/* 웹훅 목록 */}
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid #1e3050' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0' }}>
                등록된 웹훅 ({webhooks.length})
              </h3>
            </div>

            {loadingList && (
              <div style={{ padding: '24px 20px', color: '#94a3b8' }}>불러오는 중...</div>
            )}
            {listError && (
              <div style={{ padding: '24px 20px', color: '#ef4444' }}>{listError}</div>
            )}

            {!loadingList && !listError && webhooks.length === 0 && (
              <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
                등록된 웹훅이 없습니다.
              </div>
            )}

            {!loadingList && webhooks.map((hook, idx) => (
              <div key={hook.id} style={{
                padding: '16px 20px',
                borderBottom: idx < webhooks.length - 1 ? '1px solid #1e3050' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <span style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: hook.active === false ? '#ef4444' : '#4ade80',
                    flexShrink: 0,
                  }} />
                  <span style={{
                    color: '#6366f1',
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    wordBreak: 'break-all',
                  }}>
                    {hook.url}
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                  {(hook.events || []).map((ev) => (
                    <span key={ev} style={{
                      padding: '2px 8px',
                      background: 'rgba(99,102,241,0.1)',
                      border: '1px solid rgba(99,102,241,0.3)',
                      borderRadius: '4px',
                      fontSize: '11px',
                      color: '#94a3b8',
                      fontFamily: 'monospace',
                    }}>
                      {ev}
                    </span>
                  ))}
                </div>
                {hook.createdAt && (
                  <div style={{ color: '#94a3b8', fontSize: '12px' }}>
                    등록: {formatTime(hook.createdAt)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
