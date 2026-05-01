'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Summary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
}

function formatAmount(n: number) {
  return n?.toLocaleString('ko-KR') ?? '0';
}

export default function DashboardPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) {
      router.replace('/login');
      return;
    }

    const fetchSummary = async () => {
      try {
        const session = JSON.parse(raw);
        const res = await fetch('/api/accounting/report/summary', {
          headers: { Authorization: `Bearer ${session.token}` },
        });
        if (!res.ok) throw new Error('요약 데이터 로드 실패');
        const data = await res.json();
        setSummary(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : '오류 발생');
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
  }, [router]);

  const cards = [
    { label: '총 수입', value: summary?.totalIncome ?? 0, color: '#4ade80' },
    { label: '총 지출', value: summary?.totalExpense ?? 0, color: '#ef4444' },
    { label: '순 이익', value: summary?.netProfit ?? 0, color: '#6366f1' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0', marginBottom: '24px' }}>
          대시보드
        </h2>

        {loading && (
          <p style={{ color: '#94a3b8' }}>불러오는 중...</p>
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
              marginBottom: '20px',
            }}
          >
            {error}
          </div>
        )}

        {!loading && !error && summary && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {cards.map((card) => (
              <div
                key={card.label}
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <p style={{ fontSize: '13px', color: '#94a3b8', marginBottom: '10px' }}>
                  {card.label}
                </p>
                <p style={{ fontSize: '28px', fontWeight: '700', color: card.color }}>
                  ₩{formatAmount(card.value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
