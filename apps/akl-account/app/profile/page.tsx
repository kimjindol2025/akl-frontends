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

interface Profile {
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Preferences {
  theme: string;
  language: string;
  notifications: boolean;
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
    }}>
      <div style={{ padding: '0 20px 24px', borderBottom: '1px solid #1e3050' }}>
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#e2e8f0' }}>내 계정</div>
        <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>{session.email}</div>
      </div>

      <nav style={{ padding: '16px 12px' }}>
        {menuItems.map((item) => (
          <a
            key={item.href}
            href={item.href}
            style={{
              display: 'block',
              padding: '9px 12px',
              borderRadius: '6px',
              fontSize: '14px',
              color: pathname === item.href ? '#6366f1' : '#94a3b8',
              background: pathname === item.href ? 'rgba(99,102,241,0.1)' : 'transparent',
              marginBottom: '4px',
              fontWeight: pathname === item.href ? 600 : 400,
            }}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div style={{ position: 'absolute', bottom: '24px', padding: '0 12px', width: '220px' }}>
        <button
          onClick={onLogout}
          style={{
            width: '100%',
            padding: '9px 12px',
            background: 'transparent',
            border: '1px solid #1e3050',
            borderRadius: '6px',
            color: '#94a3b8',
            fontSize: '14px',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences>({
    theme: 'dark',
    language: 'ko',
    notifications: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.push('/login'); return; }
    const s = JSON.parse(raw) as Session;
    setSession(s);

    fetch('/api/account/me', {
      headers: { Authorization: `Bearer ${s.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.profile) setProfile(data.profile);
        if (data.preferences) setPreferences(data.preferences);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem('akl_session');
    router.push('/login');
  };

  const handleSavePreferences = async () => {
    if (!session) return;
    setSaving(true);
    setSaveMsg('');
    try {
      const res = await fetch('/api/account/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(preferences),
      });
      if (res.ok) {
        setSaveMsg('저장됨');
      } else {
        setSaveMsg('저장 실패');
      }
    } catch {
      setSaveMsg('오류');
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(''), 3000);
    }
  };

  if (!session) return null;

  const roleColor = (role: string) => {
    if (role === 'admin') return '#6366f1';
    if (role === 'manager') return '#4ade80';
    return '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar session={session} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#e2e8f0', marginBottom: '24px' }}>
          프로필
        </h2>

        {loading ? (
          <p style={{ color: '#94a3b8' }}>불러오는 중...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '600px' }}>
            {/* 프로필 카드 */}
            <div style={{
              background: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '10px',
              padding: '24px',
            }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0', marginBottom: '16px' }}>
                계정 정보
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Row label="이름" value={profile?.name || session.name} />
                <Row label="이메일" value={profile?.email || session.email} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ color: '#94a3b8', fontSize: '13px', width: '80px', flexShrink: 0 }}>역할</span>
                  <span style={{
                    padding: '2px 10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600,
                    background: `${roleColor(profile?.role || session.role)}22`,
                    color: roleColor(profile?.role || session.role),
                    border: `1px solid ${roleColor(profile?.role || session.role)}44`,
                  }}>
                    {profile?.role || session.role}
                  </span>
                </div>
              </div>
            </div>

            {/* 환경설정 폼 */}
            <div style={{
              background: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '10px',
              padding: '24px',
            }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0', marginBottom: '20px' }}>
                환경설정
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Theme */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '10px' }}>
                    테마
                  </label>
                  <div style={{ display: 'flex', gap: '16px' }}>
                    {['dark', 'light'].map((t) => (
                      <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="theme"
                          value={t}
                          checked={preferences.theme === t}
                          onChange={() => setPreferences((p) => ({ ...p, theme: t }))}
                          style={{ accentColor: '#6366f1' }}
                        />
                        <span style={{ color: '#e2e8f0', fontSize: '14px' }}>
                          {t === 'dark' ? '다크' : '라이트'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Language */}
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '8px' }}>
                    언어
                  </label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences((p) => ({ ...p, language: e.target.value }))}
                    style={{
                      background: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '6px',
                      padding: '9px 12px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <option value="ko">한국어</option>
                    <option value="en">English</option>
                    <option value="ja">日本語</option>
                  </select>
                </div>

                {/* Notifications */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ color: '#e2e8f0', fontSize: '14px' }}>알림</div>
                    <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '2px' }}>이메일 및 앱 알림 수신</div>
                  </div>
                  <button
                    onClick={() => setPreferences((p) => ({ ...p, notifications: !p.notifications }))}
                    style={{
                      width: '44px',
                      height: '24px',
                      borderRadius: '12px',
                      background: preferences.notifications ? '#6366f1' : '#1e3050',
                      border: 'none',
                      cursor: 'pointer',
                      position: 'relative',
                      transition: 'background 0.2s',
                    }}
                  >
                    <span style={{
                      position: 'absolute',
                      top: '3px',
                      left: preferences.notifications ? '22px' : '3px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#fff',
                      transition: 'left 0.2s',
                    }} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    onClick={handleSavePreferences}
                    disabled={saving}
                    style={{
                      background: '#6366f1',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '9px 20px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.7 : 1,
                    }}
                  >
                    {saving ? '저장 중...' : '저장'}
                  </button>
                  {saveMsg && (
                    <span style={{ color: saveMsg === '저장됨' ? '#4ade80' : '#ef4444', fontSize: '13px' }}>
                      {saveMsg}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <span style={{ color: '#94a3b8', fontSize: '13px', width: '80px', flexShrink: 0 }}>{label}</span>
      <span style={{ color: '#e2e8f0', fontSize: '14px' }}>{value}</span>
    </div>
  );
}
