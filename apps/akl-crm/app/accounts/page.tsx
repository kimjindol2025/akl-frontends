'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Account {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  memo?: string;
  createdAt?: string;
}
interface Deal   { id: string; accountId?: string; stage: string; amount?: number; }
interface Ticket { id: string; accountId?: string; stage: string; }

function getUserId(): string {
  if (typeof window === 'undefined') return '';
  try { return JSON.parse(localStorage.getItem('akl_session') || '{}')?.userId ?? ''; }
  catch { return ''; }
}

const STAGE_COLOR: Record<string, string> = {
  lead: '#818cf8', qualified: '#60a5fa', proposal: '#facc15',
  negotiation: '#fb923c', won: '#4ade80', lost: '#f87171',
};
const STAGE_KO: Record<string, string> = {
  lead: '리드', qualified: '적격', proposal: '제안',
  negotiation: '협상', won: '수주', lost: '실패',
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px', backgroundColor: '#162035', border: '1px solid #1e3050',
  borderRadius: '7px', color: '#e2e8f0', fontSize: '13px', outline: 'none',
};

export default function AccountsPage() {
  const [accounts,  setAccounts]  = useState<Account[]>([]);
  const [deals,     setDeals]     = useState<Deal[]>([]);
  const [tickets,   setTickets]   = useState<Ticket[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [showForm,  setShowForm]  = useState(false);
  const [creating,  setCreating]  = useState(false);
  const [search,    setSearch]    = useState('');
  const [form, setForm] = useState({ name: '', industry: '', website: '', phone: '', memo: '', clientCompanyId: '' });

  const load = () => {
    const userId = getUserId();
    Promise.all([
      fetch(`/api/crm/accounts?userId=${userId}`).then(r => r.json()),
      fetch(`/api/crm/deals?userId=${userId}`).then(r => r.json()),
      fetch(`/api/crm/tickets?userId=${userId}`).then(r => r.json()),
    ]).then(([ad, dd, td]) => {
      setAccounts(Array.isArray(ad.data) ? ad.data : (Array.isArray(ad) ? ad : []));
      setDeals(Array.isArray(dd.data) ? dd.data : []);
      setTickets(Array.isArray(td.data) ? td.data : []);
      setLoading(false);
    }).catch(() => { setError('로드 실패'); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const userId = getUserId();
    try {
      const res = await fetch('/api/crm/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, userId }),
      });
      const d = await res.json();
      if (d.ok || res.ok) {
        setForm({ name: '', industry: '', website: '', phone: '', memo: '', clientCompanyId: '' });
        setShowForm(false);
        load();
      } else {
        alert(d.error || d.message || '생성 실패');
      }
    } catch { alert('네트워크 오류'); }
    finally { setCreating(false); }
  };

  // 계정별 집계
  const dealsByAccount  = deals.reduce<Record<string, Deal[]>>((acc, d) => {
    const key = d.accountId ?? ''; if (key) (acc[key] = acc[key] ?? []).push(d); return acc;
  }, {});
  const ticketsByAccount = tickets.reduce<Record<string, Ticket[]>>((acc, t) => {
    const key = t.accountId ?? ''; if (key) (acc[key] = acc[key] ?? []).push(t); return acc;
  }, {});

  // 필터
  const filtered = accounts.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (a.name ?? '').toLowerCase().includes(q) ||
           (a.industry ?? '').toLowerCase().includes(q) ||
           (a.phone ?? '').toLowerCase().includes(q);
  });

  // 총 수주액 계산
  const totalWon = deals.filter(d => d.stage === 'won').reduce((s, d) => s + (d.amount ?? 0), 0);
  const activeDeals = deals.filter(d => d.stage !== 'won' && d.stage !== 'lost').length;
  const openTickets = tickets.filter(t => t.stage !== 'closed').length;

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '28px 32px', overflow: 'auto' }}>

          {/* 헤더 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h1 style={{ margin: '0 0 2px 0', fontSize: '20px', fontWeight: '700', color: '#e2e8f0' }}>고객사</h1>
              <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>전체 {accounts.length}개 · 클릭하면 상세 보기</p>
            </div>
            <button
              onClick={() => setShowForm(v => !v)}
              style={{ padding: '8px 16px', backgroundColor: '#6366f1', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              + 고객사 추가
            </button>
          </div>

          {/* 요약 카드 */}
          {!loading && (
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {[
                { label: '고객사', value: accounts.length, color: '#818cf8' },
                { label: '진행중 딜', value: activeDeals, color: '#facc15' },
                { label: '수주 총액', value: totalWon > 0 ? `₩${(totalWon/10000).toFixed(0)}만` : '0', color: '#4ade80' },
                { label: '미해결 티켓', value: openTickets, color: '#fb923c' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{
                  backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px',
                  padding: '14px 20px', minWidth: '110px',
                }}>
                  <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                  <div style={{ fontSize: '24px', fontWeight: '700', color }}>{value}</div>
                </div>
              ))}
            </div>
          )}

          {/* 고객사 추가 폼 */}
          {showForm && (
            <div style={{ backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px', padding: '20px', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#e2e8f0' }}>새 고객사</h3>
              <form onSubmit={handleCreate}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                  {([
                    ['name',            '회사명 *',        true],
                    ['industry',        '업종',            false],
                    ['website',         '웹사이트',         false],
                    ['phone',           '전화번호',         false],
                    ['clientCompanyId', '고객사 ID (akl-client)', false],
                    ['memo',            '메모',            false],
                  ] as [keyof typeof form, string, boolean][]).map(([k, l, req]) => (
                    <div key={k} style={k === 'memo' ? { gridColumn: '1 / -1' } : {}}>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#64748b' }}>{l}</label>
                      <input
                        type="text" required={req}
                        value={form[k]}
                        onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                        style={{ ...inputStyle, width: '100%' }}
                      />
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" disabled={creating} style={{
                    padding: '7px 18px', backgroundColor: creating ? '#4b4e85' : '#6366f1',
                    border: 'none', borderRadius: '6px', color: '#fff', fontSize: '13px', cursor: creating ? 'not-allowed' : 'pointer',
                  }}>{creating ? '생성 중...' : '생성'}</button>
                  <button type="button" onClick={() => setShowForm(false)} style={{
                    padding: '7px 14px', backgroundColor: 'transparent', border: '1px solid #1e3050',
                    borderRadius: '6px', color: '#64748b', fontSize: '13px', cursor: 'pointer',
                  }}>취소</button>
                </div>
              </form>
            </div>
          )}

          {/* 검색 */}
          <div style={{ marginBottom: '14px' }}>
            <input
              placeholder="회사명 / 업종 / 전화번호 검색..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ ...inputStyle, width: '280px' }}
            />
            {search && (
              <span style={{ marginLeft: '10px', fontSize: '12px', color: '#475569' }}>
                {filtered.length}개 결과
              </span>
            )}
          </div>

          {/* 에러 */}
          {error && <div style={{ color: '#f87171', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}

          {/* 테이블 */}
          {loading ? (
            <div style={{ color: '#475569', fontSize: '13px' }}>로딩 중...</div>
          ) : (
            <div style={{ backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e3050' }}>
                    {['회사명', '업종', '딜 현황', 'A/S 티켓', '전화번호'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                        {accounts.length === 0 ? '고객사가 없습니다' : '검색 결과 없음'}
                      </td>
                    </tr>
                  ) : filtered.map((acc, i) => {
                    const accDeals   = dealsByAccount[acc.id]  ?? [];
                    const accTickets = ticketsByAccount[acc.id] ?? [];
                    const wonDeals   = accDeals.filter(d => d.stage === 'won');
                    const activeD    = accDeals.filter(d => d.stage !== 'won' && d.stage !== 'lost');
                    const openT      = accTickets.filter(t => t.stage !== 'closed');
                    const latestStage = activeD[0]?.stage ?? wonDeals[0]?.stage ?? null;

                    return (
                      <tr
                        key={acc.id}
                        onClick={() => { window.location.href = `/accounts/${acc.id}`; }}
                        style={{ borderBottom: i < filtered.length - 1 ? '1px solid #0d1829' : 'none', cursor: 'pointer' }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1a2840')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = '')}
                      >
                        {/* 회사명 */}
                        <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0' }}>{acc.name}</div>
                          {acc.memo && <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{acc.memo}</div>}
                        </td>
                        {/* 업종 */}
                        <td style={{ padding: '13px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                          {acc.industry || '-'}
                        </td>
                        {/* 딜 현황 */}
                        <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                          {accDeals.length === 0 ? (
                            <span style={{ color: '#334155', fontSize: '12px' }}>없음</span>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              {latestStage && (
                                <span style={{
                                  display: 'inline-block', padding: '2px 7px', borderRadius: '20px',
                                  fontSize: '11px', fontWeight: '600',
                                  color: STAGE_COLOR[latestStage] ?? '#94a3b8',
                                  backgroundColor: (STAGE_COLOR[latestStage] ?? '#94a3b8') + '22',
                                  border: `1px solid ${(STAGE_COLOR[latestStage] ?? '#94a3b8')}55`,
                                }}>{STAGE_KO[latestStage] ?? latestStage}</span>
                              )}
                              <span style={{ fontSize: '12px', color: '#475569' }}>
                                {activeD.length > 0 && `진행 ${activeD.length}`}
                                {wonDeals.length > 0 && (activeD.length > 0 ? ` · ` : '') + `수주 ${wonDeals.length}`}
                              </span>
                            </div>
                          )}
                        </td>
                        {/* 티켓 */}
                        <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                          {accTickets.length === 0 ? (
                            <span style={{ color: '#334155', fontSize: '12px' }}>없음</span>
                          ) : (
                            <span style={{
                              fontSize: '12px',
                              color: openT.length > 0 ? '#fb923c' : '#475569',
                              fontWeight: openT.length > 0 ? '600' : '400',
                            }}>
                              {openT.length > 0 ? `미해결 ${openT.length}` : `전체 ${accTickets.length}`}
                            </span>
                          )}
                        </td>
                        {/* 전화번호 */}
                        <td style={{ padding: '13px 16px', color: '#64748b', fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {acc.phone || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ padding: '10px 16px', borderTop: '1px solid #1e3050', fontSize: '12px', color: '#475569' }}>
                {filtered.length !== accounts.length
                  ? `${filtered.length}개 표시 / 전체 ${accounts.length}개`
                  : `전체 ${accounts.length}개`}
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
