'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  account_name?: string;
  title?: string;
}

function getUserId(): string {
  const raw = localStorage.getItem('akl_session');
  return raw ? JSON.parse(raw)?.userId ?? '' : '';
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', title: '', account_id: '' });
  const [creating, setCreating] = useState(false);

  const loadContacts = () => {
    const userId = getUserId();
    fetch(`/api/crm/contacts?userId=${userId}`)
      .then((r) => r.json())
      .then((d) => setContacts(Array.isArray(d) ? d : d.contacts ?? []))
      .catch(() => setError('담당자 목록 로드 실패'));
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const userId = getUserId();
    try {
      const res = await fetch('/api/crm/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, userId }),
      });
      if (res.ok) {
        setForm({ name: '', email: '', phone: '', title: '', account_id: '' });
        setShowForm(false);
        loadContacts();
      } else {
        const d = await res.json();
        alert(d.message || '생성 실패');
      }
    } catch {
      alert('네트워크 오류');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}
          >
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>
              담당자
            </h1>
            <button
              onClick={() => setShowForm((v) => !v)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              + 담당자 추가
            </button>
          </div>

          {showForm && (
            <div
              style={{
                backgroundColor: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                padding: '20px',
                marginBottom: '24px',
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#e2e8f0' }}>
                새 담당자
              </h3>
              <form onSubmit={handleCreate}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  {[
                    { key: 'name', label: '이름', required: true },
                    { key: 'email', label: '이메일' },
                    { key: 'phone', label: '전화번호' },
                    { key: 'title', label: '직함' },
                    { key: 'account_id', label: '고객사 ID' },
                  ].map(({ key, label, required }) => (
                    <div key={key}>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#94a3b8' }}>
                        {label}
                      </label>
                      <input
                        type="text"
                        value={form[key as keyof typeof form]}
                        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                        required={required}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          backgroundColor: '#0d1829',
                          border: '1px solid #1e3050',
                          borderRadius: '6px',
                          color: '#e2e8f0',
                          fontSize: '14px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="submit"
                    disabled={creating}
                    style={{
                      padding: '8px 20px',
                      backgroundColor: creating ? '#4b4e85' : '#6366f1',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#fff',
                      fontSize: '14px',
                      cursor: creating ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {creating ? '생성 중...' : '생성'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    style={{
                      padding: '8px 16px',
                      backgroundColor: 'transparent',
                      border: '1px solid #1e3050',
                      borderRadius: '6px',
                      color: '#94a3b8',
                      fontSize: '14px',
                      cursor: 'pointer',
                    }}
                  >
                    취소
                  </button>
                </div>
              </form>
            </div>
          )}

          {error ? (
            <div style={{ color: '#f87171', fontSize: '14px' }}>{error}</div>
          ) : (
            <div
              style={{
                backgroundColor: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                overflow: 'hidden',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e3050' }}>
                    {['이름', '직함', '이메일', '전화번호', '고객사'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '12px 20px',
                          textAlign: 'left',
                          fontSize: '12px',
                          color: '#94a3b8',
                          fontWeight: '600',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {contacts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          padding: '20px',
                          color: '#94a3b8',
                          fontSize: '14px',
                          textAlign: 'center',
                        }}
                      >
                        데이터 없음
                      </td>
                    </tr>
                  ) : (
                    contacts.map((c, i) => (
                      <tr
                        key={c.id}
                        style={{
                          borderBottom: i < contacts.length - 1 ? '1px solid #1e3050' : 'none',
                        }}
                      >
                        <td style={{ padding: '14px 20px', fontSize: '14px', color: '#e2e8f0' }}>
                          {c.name}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: '#94a3b8' }}>
                          {c.title ?? '-'}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: '#94a3b8' }}>
                          {c.email ?? '-'}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: '#94a3b8' }}>
                          {c.phone ?? '-'}
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '13px', color: '#94a3b8' }}>
                          {c.account_name ?? '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
