'use client';
/**
 * AKL 공통 로그인 페이지 — 서비스명/색상만 커스텀
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { login, getMe } from './auth';

interface Props {
  serviceName: string;
  accentColor?: string;
}

export default function LoginPage({ serviceName, accentColor = '#6366f1' }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 이미 로그인된 경우 redirect
  useEffect(() => {
    getMe().then(u => { if (u) router.replace('/'); });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await login(email, password);
    if (result.ok) {
      router.replace('/');
    } else {
      setError(result.error || '로그인 실패');
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#0d1829',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: '380px', padding: '0 24px' }}>
        {/* 로고 */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '4px',
            color: accentColor, textTransform: 'uppercase', marginBottom: '8px',
          }}>
            AKL Suite
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, color: '#e2e8f0' }}>
            {serviceName}
          </div>
        </div>

        {/* 폼 */}
        <form onSubmit={handleSubmit} style={{
          background: '#162035', border: '1px solid #1e3050',
          borderRadius: '12px', padding: '32px',
        }}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
              이메일
            </label>
            <input
              type="email" value={email} onChange={e => setEmail(e.target.value)}
              required autoFocus
              style={{
                width: '100%', padding: '10px 14px', borderRadius: '8px',
                background: '#0d1829', border: '1px solid #1e3050',
                color: '#e2e8f0', fontSize: '14px', outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
              비밀번호
            </label>
            <input
              type="password" value={password} onChange={e => setPassword(e.target.value)}
              required
              style={{
                width: '100%', padding: '10px 14px', borderRadius: '8px',
                background: '#0d1829', border: '1px solid #1e3050',
                color: '#e2e8f0', fontSize: '14px', outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: '8px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#fca5a5', fontSize: '13px', marginBottom: '16px',
            }}>
              {error}
            </div>
          )}
          <button
            type="submit" disabled={loading}
            style={{
              width: '100%', padding: '12px',
              background: loading ? '#1e3050' : accentColor,
              border: 'none', borderRadius: '8px',
              color: '#fff', fontSize: '14px', fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 테스트 계정 안내 */}
        <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '8px', fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
          <div style={{ fontWeight: 600, color: '#6366f1', marginBottom: '6px' }}>테스트 계정</div>
          <div>admin@akl.kr / admin1234 (관리자)</div>
          <div>user@akl.kr / user1234 (일반)</div>
        </div>

        {/* SSO 안내 */}
        <p style={{ textAlign: 'center', fontSize: '11px', color: '#334155', marginTop: '12px' }}>
          AKL 계정으로 모든 서비스에 접속할 수 있습니다
        </p>
      </div>
    </div>
  );
}
