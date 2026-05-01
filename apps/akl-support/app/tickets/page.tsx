'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Ticket {
  id: string | number;
  title: string;
  category: string;
  status: string;
  createdAt: string;
}

const CATEGORIES = ['general', 'technical', 'billing', 'other'];
const STATUS_TABS = ['전체', 'open', 'in_progress', 'resolved'];

const statusColors: Record<string, string> = {
  open: '#4ade80',
  in_progress: '#fbbf24',
  resolved: '#6366f1',
  closed: '#94a3b8',
};

function getSession() {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem('akl_session');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function TicketsContent() {
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('전체');

  // 새 티켓 폼
  const [showForm, setShowForm] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCategory, setFormCategory] = useState('general');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchTickets();
  }, []);

  async function fetchTickets() {
    const s = getSession();
    if (!s) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/support/tickets', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const data = await res.json();
      setTickets(Array.isArray(data) ? data : data.tickets || []);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }

  const filtered = filter === '전체' ? tickets : tickets.filter(t => t.status === filter);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    setFormLoading(true);
    setFormError('');
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({ title: formTitle, content: formContent, category: formCategory }),
      });
      if (res.ok) {
        setShowForm(false);
        setFormTitle(''); setFormContent(''); setFormCategory('general');
        fetchTickets();
      } else {
        const d = await res.json();
        setFormError(d.message || '생성 실패');
      }
    } catch {
      setFormError('서버 오류');
    } finally {
      setFormLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: '#e2e8f0', fontSize: '24px', fontWeight: '700' }}>티켓 목록</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: '9px 18px',
              background: '#6366f1',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            {showForm ? '취소' : '+ 새 티켓'}
          </button>
        </div>

        {showForm && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
          }}>
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              새 티켓 생성
            </h2>
            <form onSubmit={handleCreate}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>제목 *</label>
                <input
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  required
                  style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}
                />
              </div>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>카테고리</label>
                <select
                  value={formCategory}
                  onChange={e => setFormCategory(e.target.value)}
                  style={{ padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', cursor: 'pointer' }}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>내용 *</label>
                <textarea
                  value={formContent}
                  onChange={e => setFormContent(e.target.value)}
                  required
                  rows={4}
                  style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none', resize: 'vertical' }}
                />
              </div>
              {formError && (
                <div style={{ color: '#ef4444', fontSize: '13px', marginBottom: '12px' }}>{formError}</div>
              )}
              <button
                type="submit"
                disabled={formLoading}
                style={{
                  padding: '9px 20px',
                  background: '#6366f1',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px',
                  cursor: formLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {formLoading ? '생성 중...' : '생성'}
              </button>
            </form>
          </div>
        )}

        {/* 필터 탭 */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {STATUS_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: '7px 16px',
                background: filter === tab ? '#6366f1' : '#162035',
                border: `1px solid ${filter === tab ? '#6366f1' : '#1e3050'}`,
                borderRadius: '999px',
                color: filter === tab ? '#fff' : '#94a3b8',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>로딩 중...</div>
        ) : filtered.length === 0 ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>티켓이 없습니다.</div>
        ) : (
          <div style={{ background: '#162035', border: '1px solid #1e3050', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['제목', '카테고리', '상태', '생성일'].map(h => (
                    <th key={h} style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px', fontWeight: '500', textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr
                    key={t.id}
                    onClick={() => router.push(`/tickets/${t.id}`)}
                    style={{ borderBottom: '1px solid #1e3050', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#1e3050')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>{t.title}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{
                        padding: '2px 8px',
                        background: '#1e3050',
                        borderRadius: '4px',
                        color: '#94a3b8',
                        fontSize: '12px',
                      }}>
                        {t.category}
                      </span>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: statusColors[t.status] || '#94a3b8',
                        background: `${statusColors[t.status] || '#94a3b8'}20`,
                      }}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px' }}>
                      {new Date(t.createdAt).toLocaleDateString('ko-KR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

export default function TicketsPage() {
  return (
    <AuthGuard>
      <TicketsContent />
    </AuthGuard>
  );
}
