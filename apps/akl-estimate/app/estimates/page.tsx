'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Estimate {
  id: string;
  title: string;
  total: number;
  status: string;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  draft: '초안',
  sent: '발송됨',
  accepted: '수락됨',
  rejected: '거절됨',
};

const STATUS_COLORS: Record<string, string> = {
  draft: '#94a3b8',
  sent: '#6366f1',
  accepted: '#4ade80',
  rejected: '#ef4444',
};

export default function EstimatesPage() {
  const router = useRouter();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }

    const fetchEstimates = async () => {
      try {
        const session = JSON.parse(raw);
        const res = await fetch('/api/estimate/estimates', {
          headers: { Authorization: `Bearer ${session.token}` },
        });
        if (!res.ok) throw new Error('견적 목록 로드 실패');
        const data = await res.json();
        setEstimates(Array.isArray(data) ? data : (data.estimates ?? []));
      } catch (e) {
        setError(e instanceof Error ? e.message : '오류 발생');
      } finally {
        setLoading(false);
      }
    };

    fetchEstimates();
  }, [router]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>견적 목록</h2>
          <a
            href="/estimates/new"
            style={{
              padding: '10px 20px',
              backgroundColor: '#6366f1',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              textDecoration: 'none',
              cursor: 'pointer',
            }}
          >
            새 견적
          </a>
        </div>

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>불러오는 중...</p>
          ) : error ? (
            <p style={{ padding: '20px', color: '#ef4444' }}>{error}</p>
          ) : estimates.length === 0 ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>견적이 없습니다.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0d1829' }}>
                  {['제목', '총액', '상태', '생성일'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        color: '#94a3b8',
                        fontWeight: '600',
                        borderBottom: '1px solid #1e3050',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {estimates.map((est) => (
                  <tr
                    key={est.id}
                    style={{ borderBottom: '1px solid #1e3050', cursor: 'pointer' }}
                    onClick={() => router.push(`/estimates/${est.id}`)}
                  >
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>
                      {est.title}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontWeight: '600', fontSize: '14px' }}>
                      ₩{est.total?.toLocaleString('ko-KR') ?? 0}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: (STATUS_COLORS as any)[est.status] ?? '#94a3b8',
                          backgroundColor: `${STATUS_COLORS[est.status]}20`,
                        }}
                      >
                        {STATUS_LABELS[est.status] ?? est.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '13px' }}>
                      {est.createdAt ? new Date(est.createdAt).toLocaleDateString('ko-KR') : '-'}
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
