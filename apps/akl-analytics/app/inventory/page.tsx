'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface InventoryStats {
  total?: number;
  totalValue?: number;
  lowStock?: number;
  outOfStock?: number;
  categories?: number;
  byCategory?: Record<string, number>;
  [key: string]: unknown;
}

function getAuthHeader(): string {
  if (typeof window === 'undefined') return '';
  const raw = localStorage.getItem('akl_session');
  if (!raw) return '';
  try {
    return JSON.parse(raw)?.token ?? '';
  } catch {
    return '';
  }
}

function MetricRow({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 0',
        borderBottom: '1px solid #1e3050',
      }}
    >
      <span style={{ fontSize: '14px', color: '#94a3b8' }}>{label}</span>
      <span style={{ fontSize: '14px', fontWeight: '600', color: color ?? '#e2e8f0' }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </span>
    </div>
  );
}

export default function InventoryPage() {
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthHeader();
    fetch('/api/analytics/inventory', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        setStats(d);
        setLoading(false);
      })
      .catch(() => {
        setError('재고 통계 로드 실패');
        setLoading(false);
      });
  }, []);

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px' }}>
          <h1
            style={{
              margin: '0 0 8px 0',
              fontSize: '22px',
              fontWeight: '700',
              color: '#e2e8f0',
            }}
          >
            재고 통계
          </h1>
          <p style={{ margin: '0 0 28px 0', fontSize: '14px', color: '#94a3b8' }}>
            재고 현황 분석
          </p>

          {loading && (
            <div style={{ color: '#94a3b8', fontSize: '14px' }}>로딩 중...</div>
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
              }}
            >
              {error}
            </div>
          )}

          {stats && !loading && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
              {/* 재고 현황 */}
              <div
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                  재고 현황
                </h2>
                <MetricRow label="전체 아이템" value={stats.total ?? 0} />
                <MetricRow label="카테고리 수" value={stats.categories ?? 0} color="#6366f1" />
                <MetricRow label="재고 부족" value={stats.lowStock ?? 0} color="#facc15" />
                <MetricRow label="재고 없음" value={stats.outOfStock ?? 0} color="#ef4444" />
              </div>

              {/* 재고 가치 */}
              <div
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                  재고 가치
                </h2>
                <MetricRow
                  label="총 재고 가치"
                  value={stats.totalValue != null ? `₩${stats.totalValue.toLocaleString()}` : '-'}
                  color="#4ade80"
                />
              </div>

              {/* 카테고리별 */}
              {stats.byCategory && Object.keys(stats.byCategory).length > 0 && (
                <div
                  style={{
                    backgroundColor: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '12px',
                    padding: '24px',
                  }}
                >
                  <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                    카테고리별
                  </h2>
                  {Object.entries(stats.byCategory).map(([cat, count]) => (
                    <MetricRow key={cat} label={cat} value={count as number} />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
