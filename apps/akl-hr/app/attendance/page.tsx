'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface AttendanceRecord {
  id?: string | number;
  employeeId?: string | number;
  employeeName?: string;
  date?: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;
}

export default function AttendancePage() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState<'checkin' | 'checkout' | null>(null);

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchRecords = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/hr/attendance', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.replace('/login'); return; }
      const data = await res.json();
      setRecords(Array.isArray(data) ? data : data.records || data.data || []);
    } catch {
      setError('근태 기록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAction = async (type: 'checkin' | 'checkout') => {
    if (!employeeId.trim()) {
      setActionError('직원 ID를 입력하세요');
      return;
    }
    setActionMsg('');
    setActionError('');
    setSubmitting(type);
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    try {
      const res = await fetch(`/api/hr/attendance/${type}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ employeeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message || '처리 실패');
        return;
      }
      setActionMsg(type === 'checkin' ? '체크인 완료' : '체크아웃 완료');
      fetchRecords();
    } catch {
      setActionError('네트워크 오류');
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ margin: '0 0 24px', fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>근태</h2>

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
          }}
        >
          <h3 style={{ margin: '0 0 16px', fontSize: '15px', fontWeight: '600', color: '#e2e8f0' }}>
            출퇴근 처리
          </h3>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                직원 ID
              </label>
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="직원 ID 입력"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  backgroundColor: '#0d1829',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>
            <button
              onClick={() => handleAction('checkin')}
              disabled={submitting !== null}
              style={{
                padding: '10px 20px',
                backgroundColor: submitting ? '#1e3050' : '#4ade80',
                border: 'none',
                borderRadius: '8px',
                color: submitting ? '#94a3b8' : '#0d1829',
                fontSize: '14px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting === 'checkin' ? '처리 중...' : '체크인'}
            </button>
            <button
              onClick={() => handleAction('checkout')}
              disabled={submitting !== null}
              style={{
                padding: '10px 20px',
                backgroundColor: submitting ? '#1e3050' : '#ef4444',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting === 'checkout' ? '처리 중...' : '체크아웃'}
            </button>
          </div>
          {actionMsg && (
            <p style={{ margin: '12px 0 0', fontSize: '13px', color: '#4ade80' }}>{actionMsg}</p>
          )}
          {actionError && (
            <p style={{ margin: '12px 0 0', fontSize: '13px', color: '#ef4444' }}>{actionError}</p>
          )}
        </div>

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
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e3050' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '600', color: '#e2e8f0' }}>근태 기록</h3>
          </div>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>로딩 중...</div>
          ) : records.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>근태 기록이 없습니다</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['직원 ID', '직원명', '날짜', '체크인', '체크아웃', '상태'].map((h) => (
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
                {records.map((rec, i) => (
                  <tr key={rec.id ?? i} style={{ borderBottom: '1px solid #1e3050' }}>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#94a3b8' }}>{rec.employeeId ?? '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>{rec.employeeName ?? '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>{rec.date ?? '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#4ade80' }}>{rec.checkIn ?? '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#ef4444' }}>{rec.checkOut ?? '-'}</td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#94a3b8' }}>{rec.status ?? '-'}</td>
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
