'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface CrmStats {
  total?: number;
  openDeals?: number;
  wonDeals?: number;
  lostDeals?: number;
  totalAmount?: number;
  wonAmount?: number;
  byStage?: Record<string, number>;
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

export default function CrmPage() {
  const [stats, setStats] = useState<CrmStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthHeader();
    fetch('/api/analytics/crm', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        setStats(d);
        setLoading(false);
      })
      .catch(() => {
        setError('CRM 통계 로드 실패');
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
            CRM 통계
          </h1>
          <p style={{ margin: '0 0 28px 0', fontSize: '14px', color: '#94a3b8' }}>
            CRM 파이프라인 분석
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
              {/* 딜 현황 */}
              <div
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                  딜 현황
                </h2>
                <MetricRow label="전체 딜" value={stats.total ?? 0} />
                <MetricRow label="오픈 딜" value={stats.openDeals ?? 0} color="#6366f1" />
                <MetricRow label="수주 딜" value={stats.wonDeals ?? 0} color="#4ade80" />
                <MetricRow label="실패 딜" value={stats.lostDeals ?? 0} color="#ef4444" />
              </div>

              {/* 금액 통계 */}
              <div
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '24px',
                }}
              >
                <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                  금액 통계
                </h2>
                <MetricRow
                  label="총 파이프라인 금액"
                  value={stats.totalAmount != null ? `₩${stats.totalAmount.toLocaleString()}` : '-'}
                  color="#60a5fa"
                />
                <MetricRow
                  label="수주 금액"
                  value={stats.wonAmount != null ? `₩${stats.wonAmount.toLocaleString()}` : '-'}
                  color="#4ade80"
                />
              </div>

              {/* 스테이지별 */}
              {stats.byStage && Object.keys(stats.byStage).length > 0 && (
                <div
                  style={{
                    backgroundColor: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '12px',
                    padding: '24px',
                  }}
                >
                  <h2 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                    스테이지별
                  </h2>
                  {Object.entries(stats.byStage).map(([stage, count]) => (
                    <MetricRow key={stage} label={stage} value={count as number} />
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
