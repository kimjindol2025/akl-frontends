'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const ACCENT = '#6366f1';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  backgroundColor: '#0d1829',
  border: '1px solid #1e3050',
  borderRadius: '8px',
  color: '#e2e8f0',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '6px',
  fontSize: '13px',
  color: '#94a3b8',
};

export default function LoginPage() {
  const router = useRouter();
  const [isMobile, setIsMobile] = useState(false);
  const [tab, setTab] = useState<'login' | 'register'>('login');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPassword2, setRegPassword2] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setLoginError(data.error || data.message || '로그인 실패'); return; }
      localStorage.setItem('akl_session', JSON.stringify(data.data || data));
      router.replace('/estimates');
    } catch {
      setLoginError('네트워크 오류');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');
    if (regPassword !== regPassword2) { setRegError('비밀번호가 일치하지 않습니다'); return; }
    if (regPassword.length < 4) { setRegError('비밀번호는 4자 이상이어야 합니다'); return; }
    setRegLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName, email: regEmail, password: regPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setRegError(data.error || data.message || '가입 실패'); return; }
      setRegSuccess('가입 완료! 로그인해주세요.');
      const savedEmail = regEmail;
      setRegName(''); setRegEmail(''); setRegPassword(''); setRegPassword2('');
      setTimeout(() => { setTab('login'); setEmail(savedEmail); }, 1500);
    } catch {
      setRegError('네트워크 오류');
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <div style={{ backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '12px', padding: isMobile ? '24px 16px' : '40px', width: '100%', maxWidth: isMobile ? '90vw' : '400px' }}>
        <h1 style={{ margin: '0 0 4px 0', fontSize: isMobile ? '18px' : '22px', fontWeight: 700, color: '#e2e8f0' }}>AKL Estimate</h1>
        <p style={{ margin: '0 0 24px 0', color: '#64748b', fontSize: '13px' }}>견적 관리 시스템</p>

        <div style={{ display: 'flex', marginBottom: '28px', borderBottom: '1px solid #1e3050' }}>
          {(['login', 'register'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: '10px', background: 'none', border: 'none',
              borderBottom: tab === t ? `2px solid ${ACCENT}` : '2px solid transparent',
              color: tab === t ? ACCENT : '#64748b',
              fontSize: isMobile ? '12px' : '14px', fontWeight: tab === t ? 600 : 400,
              cursor: 'pointer', marginBottom: '-1px',
            }}>
              {t === 'login' ? '로그인' : '회원가입'}
            </button>
          ))}
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>이메일</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required style={inputStyle} placeholder="user@example.com" autoFocus />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>비밀번호</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={inputStyle} placeholder="••••••••" />
            </div>
            {loginError && (
              <div style={{ marginBottom: '16px', padding: '10px 14px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', color: '#f87171', fontSize: '13px' }}>
                {loginError}
              </div>
            )}
            <button type="submit" disabled={loginLoading} style={{ width: '100%', padding: '12px', backgroundColor: loginLoading ? '#4b4e85' : ACCENT, border: 'none', borderRadius: '8px', color: '#fff', fontSize: '15px', fontWeight: 600, cursor: loginLoading ? 'not-allowed' : 'pointer' }}>
              {loginLoading ? '로그인 중...' : '로그인'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>이름</label>
              <input type="text" value={regName} onChange={e => setRegName(e.target.value)} required style={inputStyle} placeholder="홍길동" autoFocus />
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>이메일</label>
              <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} required style={inputStyle} placeholder="user@example.com" />
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>비밀번호</label>
              <input type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} required style={inputStyle} placeholder="4자 이상" />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>비밀번호 확인</label>
              <input type="password" value={regPassword2} onChange={e => setRegPassword2(e.target.value)} required style={inputStyle} placeholder="••••••••" />
            </div>
            {regError && (
              <div style={{ marginBottom: '16px', padding: '10px 14px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', color: '#f87171', fontSize: '13px' }}>
                {regError}
              </div>
            )}
            {regSuccess && (
              <div style={{ marginBottom: '16px', padding: '10px 14px', backgroundColor: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: '8px', color: '#4ade80', fontSize: '13px' }}>
                {regSuccess}
              </div>
            )}
            <button type="submit" disabled={regLoading} style={{ width: '100%', padding: '12px', backgroundColor: regLoading ? '#4b4e85' : ACCENT, border: 'none', borderRadius: '8px', color: '#fff', fontSize: '15px', fontWeight: 600, cursor: regLoading ? 'not-allowed' : 'pointer' }}>
              {regLoading ? '처리 중...' : '회원가입'}
            </button>
          </form>
        )}

        <div style={{ marginTop: '20px', padding: '12px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '8px', fontSize: isMobile ? '11px' : '12px', color: '#94a3b8', textAlign: 'center' }}>
          <div style={{ fontWeight: 600, color: ACCENT, marginBottom: '6px' }}>테스트 계정</div>
          <div>admin@akl.kr / admin1234 (관리자)</div>
          <div>user@akl.kr / user1234 (일반)</div>
        </div>
      </div>
    </div>
  );
}
