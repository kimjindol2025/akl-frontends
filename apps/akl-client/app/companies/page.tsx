'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Sidebar from '@/components/Sidebar';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Company {
  id: string;
  name: string;
  bizNo?: string;
  status?: string;
  email?: string;
  phone?: string;
}

export default function CompaniesPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', bizNo: '', email: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session) => {
    try {
      const res = await fetch('/api/client/api/companies', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCompanies(Array.isArray(data) ? data : (data.companies || data.data || []));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/client/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm({ name: '', bizNo: '', email: '', phone: '' });
        setShowForm(false);
        await load(session);
      } else {
        const d = await res.json();
        setError(d.message || '등록 실패');
      }
    } catch {
      setError('서버 오류');
    } finally {
      setLoading(false);
    }
  }

  const statusColor = (status?: string) => {
    if (status === 'active') return '#4ade80';
    if (status === 'inactive') return '#f87171';
    return '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700 }}>기업 목록</h1>
          <button
            onClick={() => setShowForm(!showForm)}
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
            + 기업 등록
          </button>
        </div>

        {showForm && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            padding: '24px',
            marginBottom: '24px',
          }}>
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', marginBottom: '16px' }}>기업 등록</h2>
            <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {[
                { key: 'name', label: '기업명', required: true },
                { key: 'bizNo', label: '사업자번호', required: false },
                { key: 'email', label: '이메일', required: false },
                { key: 'phone', label: '전화번호', required: false },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>
                    {f.label}{f.required && ' *'}
                  </label>
                  <input
                    value={form[f.key as keyof typeof form]}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    required={f.required}
                    style={{
                      width: '100%',
                      background: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '6px',
                      padding: '8px 12px',
                      color: '#e2e8f0',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                </div>
              ))}
              {error && (
                <div style={{ gridColumn: '1/-1', color: '#f87171', fontSize: '13px' }}>{error}</div>
              )}
              <div style={{ gridColumn: '1/-1', display: 'flex', gap: '8px' }}>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    background: '#6366f1',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '10px 20px',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  {loading ? '등록 중...' : '등록'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  style={{
                    background: 'transparent',
                    color: '#94a3b8',
                    border: '1px solid #1e3050',
                    borderRadius: '6px',
                    padding: '10px 20px',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  취소
                </button>
              </div>
            </form>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {companies.map(c => (
            <Link
              key={c.id}
              href={`/companies/${c.id}`}
              style={{ textDecoration: 'none' }}
            >
              <div style={{
                background: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                padding: '20px',
                cursor: 'pointer',
                transition: 'border-color 0.15s',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h3 style={{ color: '#e2e8f0', fontSize: '15px', fontWeight: 600 }}>{c.name}</h3>
                  {c.status && (
                    <span style={{
                      background: statusColor(c.status) + '22',
                      color: statusColor(c.status),
                      border: `1px solid ${statusColor(c.status)}44`,
                      borderRadius: '4px',
                      padding: '2px 8px',
                      fontSize: '11px',
                    }}>
                      {c.status}
                    </span>
                  )}
                </div>
                {c.bizNo && <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '4px' }}>사업자: {c.bizNo}</p>}
                {c.email && <p style={{ color: '#94a3b8', fontSize: '13px' }}>{c.email}</p>}
              </div>
            </Link>
          ))}
          {companies.length === 0 && (
            <div style={{ color: '#94a3b8', fontSize: '14px', gridColumn: '1/-1', textAlign: 'center', paddingTop: '40px' }}>
              등록된 기업이 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
