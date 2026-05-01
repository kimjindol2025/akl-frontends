'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Deal {
  id: string;
  title: string;
  account_name?: string;
  account_id?: string;
  amount?: number;
  stage: string;
  description?: string;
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

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    account_id: '',
    amount: '',
    stage: 'lead',
    description: '',
  });
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadDeals = () => {
    const userId = getUserId();
    fetch(`/api/crm/deals?userId=${userId}`)
      .then((r) => r.json())
      .then((d) => setDeals(Array.isArray(d) ? d : d.deals ?? []))
      .catch(() => setError('딜 목록 로드 실패'));
  };

  useEffect(() => {
    loadDeals();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const userId = getUserId();
    try {
      const res = await fetch('/api/crm/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: form.amount ? Number(form.amount) : undefined,
          userId,
        }),
      });
      if (res.ok) {
        setForm({ title: '', account_id: '', amount: '', stage: 'lead', description: '' });
        setShowForm(false);
        loadDeals();
      } else {
        const d = await res.json();
        alert(d.message || '생성 실패');
      }
    } catch {
      alert('네트워크 오류');
    } finally {
      setCreating(false);
    }
  };

  const handleStageChange = async (dealId: string, newStage: string) => {
    setUpdatingId(dealId);
    const userId = getUserId();
    try {
      const res = await fetch(`/api/crm/deals/${dealId}/state`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: newStage, userId }),
      });
      if (res.ok) {
        setDeals((prev) =>
          prev.map((d) => (d.id === dealId ? { ...d, stage: newStage } : d))
        );
      } else {
        const d = await res.json();
        alert(d.message || '단계 변경 실패');
      }
    } catch {
      alert('네트워크 오류');
    } finally {
      setUpdatingId(null);
    }
  };

  const byStage = STAGES.reduce<Record<string, Deal[]>>((acc, s) => {
    acc[s] = deals.filter((d) => d.stage === s);
    return acc;
  }, {});

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px', overflowX: 'auto' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}
          >
            <div>
              <h1 style={{ margin: '0 0 4px 0', fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>
                딜
              </h1>
              <p style={{ margin: 0, fontSize: '14px', color: '#94a3b8' }}>
                전체 {deals.length}건
              </p>
            </div>
            <button
              onClick={() => setShowForm((v) => !v)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              + 딜 추가
            </button>
          </div>

          {showForm && (
            <div
              style={{
                backgroundColor: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                padding: '20px',
                marginBottom: '24px',
              }}
            >
              <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#e2e8f0' }}>
                새 딜
              </h3>
              <form onSubmit={handleCreate}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#94a3b8' }}>
                      딜 제목 *
                    </label>
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      required
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        backgroundColor: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        color: '#e2e8f0',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#94a3b8' }}>
                      고객사 ID
                    </label>
                    <input
                      type="text"
                      value={form.account_id}
                      onChange={(e) => setForm((f) => ({ ...f, account_id: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        backgroundColor: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        color: '#e2e8f0',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#94a3b8' }}>
                      금액 (원)
                    </label>
                    <input
                      type="number"
                      value={form.amount}
                      onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        backgroundColor: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        color: '#e2e8f0',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#94a3b8' }}>
                      단계
                    </label>
                    <select
                      value={form.stage}
                      onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        backgroundColor: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        color: '#e2e8f0',
                        fontSize: '14px',
                        outline: 'none',
                      }}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {STAGE_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="submit"
                    disabled={creating}
                    style={{
                      padding: '8px 20px',
                      backgroundColor: creating ? '#4b4e85' : '#6366f1',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#fff',
                      fontSize: '14px',
                      cursor: creating ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {creating ? '생성 중...' : '생성'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    style={{
                      padding: '8px 16px',
                      backgroundColor: 'transparent',
                      border: '1px solid #1e3050',
                      borderRadius: '6px',
                      color: '#94a3b8',
                      fontSize: '14px',
                      cursor: 'pointer',
                    }}
                  >
                    취소
                  </button>
                </div>
              </form>
            </div>
          )}

          {error ? (
            <div style={{ color: '#f87171', fontSize: '14px' }}>{error}</div>
          ) : (
            /* 칸반 뷰 */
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
                            <div
                              style={{
                                fontSize: '12px',
                                color: '#6366f1',
                                fontWeight: '600',
                                marginBottom: '8px',
                              }}
                            >
                              ₩{deal.amount.toLocaleString()}
                            </div>
                          )}
                          <select
                            value={deal.stage}
                            disabled={updatingId === deal.id}
                            onChange={(e) => handleStageChange(deal.id, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '5px 8px',
                              backgroundColor: '#162035',
                              border: '1px solid #1e3050',
                              borderRadius: '5px',
                              color: '#94a3b8',
                              fontSize: '12px',
                              cursor: updatingId === deal.id ? 'not-allowed' : 'pointer',
                            }}
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s}>
                                {STAGE_LABELS[s]}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                      {stageDeals.length === 0 && (
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#94a3b8',
                            textAlign: 'center',
                            padding: '8px 0',
                          }}
                        >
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
