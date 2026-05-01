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

export default function PasswordPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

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
    setError('');
    setSuccess('');

    if (newPassword !== confirmPassword) {
      setError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    if (newPassword.length < 6) {
      setError('새 비밀번호는 6자 이상이어야 합니다.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/account/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session!.token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (res.ok) {
        setSuccess('비밀번호가 변경되었습니다.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const data = await res.json();
        setError(data.error || '비밀번호 변경 실패');
      }
    } catch {
      setError('서버 연결 오류');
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
          비밀번호 변경
        </h2>

        <div style={{
          background: '#162035',
          border: '1px solid #1e3050',
          borderRadius: '10px',
          padding: '28px',
          maxWidth: '480px',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                현재 비밀번호
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                새 비밀번호
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '7px' }}>
                새 비밀번호 확인
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            {error && (
              <p style={{ color: '#ef4444', fontSize: '13px' }}>{error}</p>
            )}
            {success && (
              <p style={{ color: '#4ade80', fontSize: '13px' }}>{success}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#6366f1',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                alignSelf: 'flex-start',
              }}
            >
              {loading ? '변경 중...' : '비밀번호 변경'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
