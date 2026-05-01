'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Leave {
  id: string | number;
  employeeId?: string | number;
  employeeName?: string;
  startDate?: string;
  endDate?: string;
  type?: string;
  reason?: string;
  status?: string;
}

export default function LeavesPage() {
  const router = useRouter();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    employeeId: '',
    startDate: '',
    endDate: '',
    type: '',
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchLeaves = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/hr/leaves', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.replace('/login'); return; }
      const data = await res.json();
      setLeaves(Array.isArray(data) ? data : data.leaves || data.data || []);
    } catch {
      setError('휴가 목록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    try {
      const res = await fetch('/api/hr/leaves', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || '신청 실패');
        return;
      }
      setFormData({ employeeId: '', startDate: '', endDate: '', type: '', reason: '' });
      setShowForm(false);
      fetchLeaves();
    } catch {
      setFormError('네트워크 오류');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (id: string | number, action: 'approve' | 'reject') => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setActionLoading(`${id}-${action}`);
    try {
      const res = await fetch(`/api/hr/leaves/${id}/${action}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchLeaves();
      }
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  const statusColor = (status?: string) => {
    if (status === 'approved' || status === '승인') return '#4ade80';
    if (status === 'rejected' || status === '거부') return '#ef4444';
    return '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>휴가</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: '10px 18px',
              backgroundColor: '#6366f1',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            {showForm ? '취소' : '+ 휴가 신청'}
          </button>
        </div>

        {showForm && (
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
              휴가 신청
            </h3>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    직원 ID
                  </label>
                  <input
                    type="text"
                    value={formData.employeeId}
                    onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                    required
                    placeholder="직원 ID"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      backgroundColor: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    휴가 유형
                  </label>
                  <input
                    type="text"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    placeholder="연차, 반차, 병가 등"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      backgroundColor: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    시작일
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      backgroundColor: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    종료일
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      backgroundColor: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                    }}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    사유
                  </label>
                  <textarea
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="휴가 사유를 입력하세요"
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      backgroundColor: '#0d1829',
                      border: '1px solid #1e3050',
                      borderRadius: '8px',
                      color: '#e2e8f0',
                      fontSize: '14px',
                      outline: 'none',
                      resize: 'vertical',
                    }}
                  />
                </div>
              </div>

              {formError && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '10px 14px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '8px',
                    color: '#f87171',
                    fontSize: '14px',
                  }}
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  marginTop: '20px',
                  padding: '10px 24px',
                  backgroundColor: submitting ? '#4b4e85' : '#6366f1',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                {submitting ? '신청 중...' : '신청'}
              </button>
            </form>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              color: '#f87171',
              fontSize: '14px',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>로딩 중...</div>
          ) : leaves.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>휴가 신청 내역이 없습니다</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['직원', '유형', '기간', '사유', '상태', '처리'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave, i) => (
                  <tr key={leave.id ?? i} style={{ borderBottom: '1px solid #1e3050' }}>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>
                      {leave.employeeName || leave.employeeId || '-'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>
                      {leave.type || '-'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#94a3b8' }}>
                      {leave.startDate && leave.endDate
                        ? `${leave.startDate} ~ ${leave.endDate}`
                        : '-'}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#94a3b8', maxWidth: '200px' }}>
                      {leave.reason || '-'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: '600',
                          backgroundColor: `${statusColor(leave.status)}22`,
                          color: statusColor(leave.status),
                          border: `1px solid ${statusColor(leave.status)}44`,
                        }}
                      >
                        {leave.status || '대기'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {(!leave.status || leave.status === 'pending' || leave.status === '대기') && (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleAction(leave.id, 'approve')}
                            disabled={actionLoading !== null}
                            style={{
                              padding: '5px 12px',
                              backgroundColor: 'rgba(74, 222, 128, 0.15)',
                              border: '1px solid rgba(74, 222, 128, 0.4)',
                              borderRadius: '6px',
                              color: '#4ade80',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: actionLoading ? 'not-allowed' : 'pointer',
                            }}
                          >
                            승인
                          </button>
                          <button
                            onClick={() => handleAction(leave.id, 'reject')}
                            disabled={actionLoading !== null}
                            style={{
                              padding: '5px 12px',
                              backgroundColor: 'rgba(239, 68, 68, 0.15)',
                              border: '1px solid rgba(239, 68, 68, 0.4)',
                              borderRadius: '6px',
                              color: '#ef4444',
                              fontSize: '12px',
                              fontWeight: '600',
                              cursor: actionLoading ? 'not-allowed' : 'pointer',
                            }}
                          >
                            거부
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
