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

interface Earning {
  id: string;
  amount: number;
  description?: string;
  date?: string;
  createdAt?: string;
}

export default function EarningsPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [earnings, setEarnings] = useState<Earning[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session) => {
    try {
      const res = await fetch('/api/partner/api/partner/earnings', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setEarnings(Array.isArray(data) ? data : (data.earnings || data.data || []));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  const total = earnings.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700, marginBottom: '24px' }}>
          수익 내역
        </h1>

        {/* 총 수익 카드 */}
        <div style={{
          background: '#162035',
          border: '1px solid #1e3050',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '24px',
          display: 'inline-block',
          minWidth: '240px',
        }}>
          <div style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '8px' }}>총 수익</div>
          <div style={{ color: '#4ade80', fontSize: '28px', fontWeight: 700 }}>
            {total.toLocaleString()}원
          </div>
          <div style={{ color: '#94a3b8', fontSize: '12px', marginTop: '4px' }}>
            총 {earnings.length}건
          </div>
        </div>

        {/* 수익 목록 */}
        {earnings.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>수익 내역이 없습니다.</p>
        ) : (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['날짜', '설명', '금액'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                      textTransform: 'uppercase',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {earnings.map((e, i) => {
                  const dateStr = e.date || e.createdAt;
                  return (
                    <tr key={e.id} style={{ borderBottom: i < earnings.length - 1 ? '1px solid #1e3050' : 'none' }}>
                      <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '13px' }}>
                        {dateStr ? new Date(dateStr).toLocaleDateString('ko-KR') : '-'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>
                        {e.description || '-'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#4ade80', fontSize: '14px', fontWeight: 600 }}>
                        {(e.amount || 0).toLocaleString()}원
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
