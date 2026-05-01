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

interface Assignment {
  id: string;
  title?: string;
  status?: string;
  createdAt?: string;
  description?: string;
}

const STATUS_OPTIONS = ['pending', 'accepted', 'in_progress', 'completed', 'rejected'];

export default function AssignmentsPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session) => {
    try {
      const res = await fetch('/api/partner/api/partner/assignments', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAssignments(Array.isArray(data) ? data : (data.assignments || data.data || []));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  async function updateStatus(id: string, status: string) {
    if (!session) return;
    setUpdatingId(id);
    try {
      await fetch(`/api/partner/api/partner/assignments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify({ status }),
      });
      await load(session);
    } catch {} finally {
      setUpdatingId(null);
    }
  }

  const statusColor = (status?: string) => {
    const map: Record<string, string> = {
      pending: '#f59e0b',
      accepted: '#6366f1',
      in_progress: '#3b82f6',
      completed: '#4ade80',
      rejected: '#f87171',
    };
    return map[status || ''] || '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700, marginBottom: '24px' }}>
          배정 작업
        </h1>

        {assignments.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>배정된 작업이 없습니다.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {assignments.map(a => (
              <div key={a.id} style={{
                background: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                padding: '18px 20px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <h3 style={{ color: '#e2e8f0', fontSize: '15px', fontWeight: 600 }}>
                    {a.title || `작업 #${a.id.slice(0, 8)}`}
                  </h3>
                  <span style={{
                    background: statusColor(a.status) + '22',
                    color: statusColor(a.status),
                    border: `1px solid ${statusColor(a.status)}44`,
                    borderRadius: '4px',
                    padding: '3px 10px',
                    fontSize: '11px',
                  }}>
                    {a.status || '-'}
                  </span>
                </div>
                {a.description && (
                  <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '12px' }}>{a.description}</p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {a.createdAt && (
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                      {new Date(a.createdAt).toLocaleDateString('ko-KR')}
                    </span>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>상태 변경:</span>
                    <select
                      value={a.status || ''}
                      onChange={e => updateStatus(a.id, e.target.value)}
                      disabled={updatingId === a.id}
                      style={{
                        background: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '4px',
                        padding: '4px 8px',
                        color: '#e2e8f0',
                        fontSize: '12px',
                        cursor: 'pointer',
                        outline: 'none',
                      }}
                    >
                      <option value="">선택</option>
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
