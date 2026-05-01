'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Profile {
  name?: string;
  skills?: string[];
  region?: string;
  phone?: string;
  registered?: boolean;
  email?: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', skills: '', region: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session) => {
    try {
      const res = await fetch('/api/partner/api/partner/profile', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setForm({
          name: data.name || '',
          skills: Array.isArray(data.skills) ? data.skills.join(', ') : '',
          region: data.region || '',
          phone: data.phone || '',
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setLoading(true);
    try {
      const skills = form.skills.split(',').map(s => s.trim()).filter(Boolean);
      const res = await fetch('/api/partner/api/partner/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify({ name: form.name, skills, region: form.region, phone: form.phone }),
      });
      if (res.ok) {
        await load(session);
        setEditing(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700 }}>파트너 프로필</h1>
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              style={{
                background: '#6366f1',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 18px',
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              수정
            </button>
          )}
        </div>

        {saved && (
          <div style={{
            background: '#4ade8022',
            border: '1px solid #4ade8044',
            borderRadius: '8px',
            padding: '12px 16px',
            color: '#4ade80',
            fontSize: '13px',
            marginBottom: '16px',
          }}>
            저장되었습니다.
          </div>
        )}

        {profile && !editing && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '28px',
            maxWidth: '560px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div>
                <h2 style={{ color: '#e2e8f0', fontSize: '20px', fontWeight: 700, marginBottom: '4px' }}>
                  {profile.name || '-'}
                </h2>
                {profile.email && <p style={{ color: '#94a3b8', fontSize: '13px' }}>{profile.email}</p>}
              </div>
              <span style={{
                background: profile.registered ? '#4ade8022' : '#f8717122',
                color: profile.registered ? '#4ade80' : '#f87171',
                border: `1px solid ${profile.registered ? '#4ade8044' : '#f8717144'}`,
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '12px',
              }}>
                {profile.registered ? '등록 완료' : '미등록'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>스킬</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {(profile.skills || []).length === 0 ? (
                    <span style={{ color: '#94a3b8', fontSize: '13px' }}>-</span>
                  ) : (
                    profile.skills!.map(skill => (
                      <span key={skill} style={{
                        background: '#6366f122',
                        color: '#6366f1',
                        border: '1px solid #6366f144',
                        borderRadius: '4px',
                        padding: '3px 10px',
                        fontSize: '12px',
                      }}>
                        {skill}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div>
                <div style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>지역</div>
                <div style={{ color: '#e2e8f0', fontSize: '14px' }}>{profile.region || '-'}</div>
              </div>
              <div>
                <div style={{ color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>전화번호</div>
                <div style={{ color: '#e2e8f0', fontSize: '14px' }}>{profile.phone || '-'}</div>
              </div>
            </div>
          </div>
        )}

        {editing && (
          <form onSubmit={handleSave} style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '28px',
            maxWidth: '560px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}>
            {[
              { key: 'name', label: '이름', placeholder: '이름을 입력하세요' },
              { key: 'skills', label: '스킬 (쉼표로 구분)', placeholder: 'React, TypeScript, Node.js' },
              { key: 'region', label: '지역', placeholder: '서울, 경기 등' },
              { key: 'phone', label: '전화번호', placeholder: '010-0000-0000' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '13px', marginBottom: '6px' }}>
                  {f.label}
                </label>
                <input
                  value={form[f.key as keyof typeof form]}
                  onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  style={{
                    width: '100%',
                    background: '#0d1829',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    color: '#e2e8f0',
                    fontSize: '14px',
                    outline: 'none',
                  }}
                />
              </div>
            ))}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                {loading ? '저장 중...' : '저장'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                style={{
                  background: 'transparent',
                  color: '#94a3b8',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                취소
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
