'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Deal {
  id: string;
  title: string;
  account_name?: string;
  amount?: number;
  stage: string;
}

const STAGES = ['lead', 'contacted', 'proposal', 'won', 'lost'];

const STAGE_LABELS: Record<string, string> = {
  lead: '리드',
  contacted: '연락됨',
  proposal: '제안',
  won: '수주',
  lost: '실패',
};

const STAGE_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  lead: { bg: 'rgba(99, 102, 241, 0.15)', color: '#818cf8', border: 'rgba(99, 102, 241, 0.3)' },
  contacted: { bg: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.3)' },
  proposal: { bg: 'rgba(234, 179, 8, 0.15)', color: '#facc15', border: 'rgba(234, 179, 8, 0.3)' },
  won: { bg: 'rgba(34, 197, 94, 0.15)', color: '#4ade80', border: 'rgba(34, 197, 94, 0.3)' },
  lost: { bg: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: 'rgba(239, 68, 68, 0.3)' },
};

function getUserId(): string {
  const raw = localStorage.getItem('akl_session');
  return raw ? JSON.parse(raw)?.userId ?? '' : '';
}

export default function DashboardPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const userId = getUserId();
    fetch(`/api/crm/deals?userId=${userId}`)
      .then((r) => r.json())
      .then((d) => setDeals(Array.isArray(d) ? d : d.deals ?? []))
      .catch(() => setError('딜 목록 로드 실패'));
  }, []);

  const byStage = STAGES.reduce<Record<string, Deal[]>>((acc, s) => {
    acc[s] = deals.filter((d) => d.stage === s);
    return acc;
  }, {});

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px', overflowX: 'auto' }}>
          <h1
            style={{
              margin: '0 0 8px 0',
              fontSize: '22px',
              fontWeight: '700',
              color: '#e2e8f0',
            }}
          >
            딜 파이프라인
          </h1>
          <p style={{ margin: '0 0 28px 0', fontSize: '14px', color: '#94a3b8' }}>
            전체 {deals.length}건
          </p>

          {error ? (
            <div style={{ color: '#f87171', fontSize: '14px' }}>{error}</div>
          ) : (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
              {STAGES.map((stage) => {
                const c = STAGE_COLORS[stage];
                const stageDeals = byStage[stage];
                return (
                  <div
                    key={stage}
                    style={{
                      flex: '1',
                      minWidth: '180px',
                      backgroundColor: '#162035',
                      border: '1px solid #1e3050',
                      borderRadius: '10px',
                      padding: '16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '12px',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '20px',
                          fontSize: '11px',
                          fontWeight: '600',
                          backgroundColor: c.bg,
                          color: c.color,
                          border: `1px solid ${c.border}`,
                        }}
                      >
                        {STAGE_LABELS[stage]}
                      </span>
                      <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                        {stageDeals.length}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {stageDeals.map((deal) => (
                        <div
                          key={deal.id}
                          style={{
                            backgroundColor: '#0d1829',
                            border: '1px solid #1e3050',
                            borderRadius: '8px',
                            padding: '12px',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: '600',
                              color: '#e2e8f0',
                              marginBottom: '4px',
                            }}
                          >
                            {deal.title}
                          </div>
                          {deal.account_name && (
                            <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                              {deal.account_name}
                            </div>
                          )}
                          {deal.amount != null && (
                            <div style={{ fontSize: '12px', color: '#6366f1', fontWeight: '600' }}>
                              ₩{deal.amount.toLocaleString()}
                            </div>
                          )}
                        </div>
                      ))}
                      {stageDeals.length === 0 && (
                        <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'center', padding: '8px 0' }}>
                          없음
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
