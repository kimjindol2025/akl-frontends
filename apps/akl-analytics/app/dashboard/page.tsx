'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

/* ── 세션 헬퍼 ─────────────────────────────────── */
function getSession(): { token: string; role: string; name: string } {
  if (typeof window === 'undefined') return { token: '', role: '', name: '' };
  const raw = localStorage.getItem('akl_session');
  if (!raw) return { token: '', role: '', name: '' };
  try {
    const d = JSON.parse(raw);
    return { token: d.token ?? '', role: d.role ?? '', name: d.name ?? '' };
  } catch {
    return { token: '', role: '', name: '' };
  }
}

/* ── 타입 ──────────────────────────────────────── */
interface Summary {
  customers?: { total?: number };
  estimates?: { total?: number; value?: number };
  contracts?: { total?: number };
  crm?: { deals?: number; won?: number; openDeals?: number };
  inventory?: { items?: number };
  projects?: { total?: number };
  tasks?: { total?: number };
}
interface AdminStats {
  users?: number;
  estimates?: number;
  deals?: number;
  tickets?: number;
  auditLogs?: number;
}
interface CrmData {
  pipeline?: Record<string, number>;
  totalDeals?: number;
  totalValue?: number;
  wonDeals?: number;
  wonValue?: number;
  winRate?: number;
}

/* ── 컴포넌트 ──────────────────────────────────── */
function StatCard({
  label, value, sub, subLabel, color, icon,
}: {
  label: string; value: number | string; sub?: number | string; subLabel?: string; color: string; icon: string;
}) {
  return (
    <div style={{
      backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '12px',
      padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '6px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '500', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
        <span style={{ fontSize: '20px' }}>{icon}</span>
      </div>
      <div style={{ fontSize: '30px', fontWeight: '700', color, lineHeight: 1 }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      {sub != null && subLabel && (
        <div style={{ fontSize: '12px', color: '#64748b' }}>
          {subLabel}: <span style={{ color: '#94a3b8', fontWeight: '500' }}>
            {typeof sub === 'number' ? sub.toLocaleString() : sub}
          </span>
        </div>
      )}
    </div>
  );
}

function AdminCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <div style={{
      backgroundColor: '#0f1a2e', border: `1px solid ${color}33`, borderRadius: '10px',
      padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px',
    }}>
      <div style={{
        width: '42px', height: '42px', borderRadius: '10px',
        backgroundColor: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '20px', flexShrink: 0,
      }}>{icon}</div>
      <div>
        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{label}</div>
        <div style={{ fontSize: '24px', fontWeight: '700', color }}>{value.toLocaleString()}</div>
      </div>
    </div>
  );
}

function CrmPipelineChart({ pipeline, total }: { pipeline: Record<string, number>; total: number }) {
  const STATUS_META: Record<string, { label: string; color: string }> = {
    lead:       { label: '리드',     color: '#94a3b8' },
    contacted:  { label: '접촉',     color: '#60a5fa' },
    proposal:   { label: '제안',     color: '#a78bfa' },
    negotiation:{ label: '협상',     color: '#facc15' },
    won:        { label: '성사',     color: '#4ade80' },
    lost:       { label: '실패',     color: '#f87171' },
  };

  const entries = Object.entries(pipeline);
  if (entries.length === 0) {
    return (
      <div style={{ color: '#475569', fontSize: '13px', textAlign: 'center', padding: '24px 0' }}>
        딜 데이터 없음
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {entries.map(([status, count]) => {
        const meta = STATUS_META[status] ?? { label: status, color: '#94a3b8' };
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={status}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>{meta.label}</span>
              <span style={{ fontSize: '12px', color: '#64748b' }}>{count}건 ({pct}%)</span>
            </div>
            <div style={{ height: '6px', backgroundColor: '#1e3050', borderRadius: '3px' }}>
              <div style={{
                height: '100%', borderRadius: '3px', backgroundColor: meta.color,
                width: `${pct}%`, transition: 'width 0.6s ease',
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WinRateGauge({ rate }: { rate: number }) {
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dash = (rate / 100) * circ;
  const color = rate >= 70 ? '#4ade80' : rate >= 40 ? '#facc15' : '#f87171';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#1e3050" strokeWidth="10" />
        <circle
          cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
        <text x="50" y="55" textAnchor="middle" fill={color} fontSize="18" fontWeight="700">{rate}%</text>
      </svg>
      <span style={{ fontSize: '12px', color: '#64748b' }}>승률</span>
    </div>
  );
}

/* ── 메인 페이지 ────────────────────────────────── */
export default function DashboardPage() {
  const [summary, setSummary]     = useState<Summary | null>(null);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [crmData, setCrmData]     = useState<CrmData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [isAdmin, setIsAdmin]     = useState(false);

  useEffect(() => {
    const { token, role } = getSession();
    const admin = role === 'admin';
    setIsAdmin(admin);

    const headers = { Authorization: `Bearer ${token}` };

    const reqs: Promise<void>[] = [
      fetch('/api/analytics/summary', { headers })
        .then(r => r.json())
        .then(d => { if (d.success) setSummary(d.data); }),
      fetch('/api/analytics/crm', { headers })
        .then(r => r.json())
        .then(d => { if (d.success) setCrmData(d.data); }),
    ];

    if (admin) {
      reqs.push(
        fetch('/api/analytics/admin', { headers })
          .then(r => r.json())
          .then(d => { if (d.success) setAdminStats(d.data); })
      );
    }

    Promise.all(reqs)
      .catch(() => setError('데이터 로드 실패'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px', overflowX: 'auto', maxWidth: '1200px' }}>

          {/* 헤더 */}
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ margin: '0 0 4px 0', fontSize: '20px', fontWeight: '700', color: '#e2e8f0' }}>
              대시보드
            </h1>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              AKL 서비스 통합 현황
            </p>
          </div>

          {loading && (
            <div style={{ color: '#475569', fontSize: '13px' }}>로딩 중...</div>
          )}
          {error && (
            <div style={{
              padding: '10px 14px', backgroundColor: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px',
              color: '#f87171', fontSize: '13px', marginBottom: '20px',
            }}>{error}</div>
          )}

          {!loading && (
            <>
              {/* ── 어드민 시스템 현황 ── */}
              {isAdmin && adminStats && (
                <section style={{ marginBottom: '32px' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    marginBottom: '14px',
                  }}>
                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#f59e0b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                      시스템 현황
                    </span>
                    <span style={{
                      fontSize: '10px', padding: '2px 7px', borderRadius: '4px',
                      backgroundColor: 'rgba(245,158,11,0.15)', color: '#f59e0b',
                    }}>ADMIN</span>
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                    gap: '12px',
                  }}>
                    <AdminCard label="전체 회원" value={adminStats.users ?? 0} icon="👤" color="#60a5fa" />
                    <AdminCard label="견적서" value={adminStats.estimates ?? 0} icon="📋" color="#a78bfa" />
                    <AdminCard label="CRM 딜" value={adminStats.deals ?? 0} icon="🤝" color="#4ade80" />
                    <AdminCard label="지원 티켓" value={adminStats.tickets ?? 0} icon="🎫" color="#fb923c" />
                    <AdminCard label="감사 로그" value={adminStats.auditLogs ?? 0} icon="📝" color="#94a3b8" />
                  </div>
                </section>
              )}

              {/* ── 내 데이터 요약 ── */}
              {summary && (
                <section style={{ marginBottom: '32px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '600', color: '#475569', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '14px' }}>
                    내 현황
                  </div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '12px',
                  }}>
                    <StatCard label="고객" value={summary.customers?.total ?? 0} color="#6366f1" icon="👥" />
                    <StatCard label="견적" value={summary.estimates?.total ?? 0}
                      sub={summary.estimates?.value} subLabel="총액" color="#60a5fa" icon="📋" />
                    <StatCard label="계약" value={summary.contracts?.total ?? 0} color="#4ade80" icon="📝" />
                    <StatCard label="CRM 딜" value={summary.crm?.deals ?? 0}
                      sub={summary.crm?.openDeals} subLabel="진행 중" color="#facc15" icon="🤝" />
                    <StatCard label="재고 품목" value={summary.inventory?.items ?? 0} color="#fb923c" icon="📦" />
                    <StatCard label="프로젝트" value={summary.projects?.total ?? 0} color="#a78bfa" icon="🗂️" />
                    <StatCard label="태스크" value={summary.tasks?.total ?? 0} color="#f472b6" icon="✅" />
                  </div>
                </section>
              )}

              {/* ── CRM 파이프라인 ── */}
              {crmData && (
                <section>
                  <div style={{ fontSize: '11px', fontWeight: '600', color: '#475569', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '14px' }}>
                    CRM 파이프라인
                  </div>
                  <div style={{
                    display: 'grid', gridTemplateColumns: '1fr auto',
                    gap: '32px', alignItems: 'center',
                    backgroundColor: '#162035', border: '1px solid #1e3050',
                    borderRadius: '12px', padding: '24px',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: '24px', marginBottom: '20px' }}>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>전체 딜</div>
                          <div style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>{crmData.totalDeals ?? 0}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>성사 금액</div>
                          <div style={{ fontSize: '22px', fontWeight: '700', color: '#4ade80' }}>
                            {(crmData.wonValue ?? 0).toLocaleString()}원
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>총 파이프라인</div>
                          <div style={{ fontSize: '22px', fontWeight: '700', color: '#60a5fa' }}>
                            {(crmData.totalValue ?? 0).toLocaleString()}원
                          </div>
                        </div>
                      </div>
                      <CrmPipelineChart
                        pipeline={crmData.pipeline ?? {}}
                        total={crmData.totalDeals ?? 0}
                      />
                    </div>
                    <WinRateGauge rate={crmData.winRate ?? 0} />
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
