'use client';

import { useEffect, useState, useCallback } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

// ── 타입 ──────────────────────────────────────────────────────
interface Account { id: string; name: string; industry?: string; website?: string; phone?: string; address?: string; memo?: string; clientCompanyId?: string; }
interface Estimate { estimateId?: string; id?: string; title?: string; total?: number; status?: string; createdAt?: string; companyId?: string; }
interface Contact  { id: string; name: string; email?: string; phone?: string; memo?: string; accountId?: string; }
interface Deal     { id: string; title: string; amount?: number; stage: string; accountId?: string; contactId?: string; createdAt?: string; }
interface Ticket   { id: string; title: string; stage: string; priority: string; description?: string; createdAt?: string; }
interface Activity { id: string; type: string; content: string; dealId?: string; scheduledAt?: string; createdAt?: string; }

function getSession() {
  if (typeof window === 'undefined') return { userId: '', token: '' };
  try { const s = JSON.parse(localStorage.getItem('akl_session') || '{}'); return { userId: s.userId ?? '', token: s.token ?? '' }; }
  catch { return { userId: '', token: '' }; }
}

function fmt(s?: string) {
  if (!s) return '-';
  try { return new Date(s).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  catch { return s; }
}

// ── 스타일 상수 ───────────────────────────────────────────────
const DEAL_STAGES = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
const DEAL_STAGE_KO: Record<string, string> = { lead: '리드', qualified: '적격', proposal: '제안', negotiation: '협상', won: '수주', lost: '실패' };
const DEAL_STAGE_COLOR: Record<string, string> = { lead: '#818cf8', qualified: '#60a5fa', proposal: '#facc15', negotiation: '#fb923c', won: '#4ade80', lost: '#f87171' };

const TICKET_STAGES_KO: Record<string, string> = { open: '접수', assigned: '배정', in_progress: '진행중', resolved: '해결됨', closed: '종료' };
const TICKET_STAGE_COLOR: Record<string, string> = { open: '#60a5fa', assigned: '#a78bfa', in_progress: '#facc15', resolved: '#4ade80', closed: '#64748b' };
const TICKET_PRIORITY_COLOR: Record<string, string> = { low: '#64748b', normal: '#94a3b8', high: '#facc15', urgent: '#f87171' };
const ACTIVITY_TYPE_KO: Record<string, string> = { call: '📞 통화', meeting: '🤝 미팅', email: '✉️ 이메일', note: '📝 메모' };

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: '20px', fontSize: '11px', fontWeight: '600',
      color, backgroundColor: color + '22', border: `1px solid ${color}55`,
    }}>{label}</span>
  );
}

const card: React.CSSProperties = { backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px' };
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '7px 11px', backgroundColor: '#0d1829', border: '1px solid #1e3050',
  borderRadius: '6px', color: '#e2e8f0', fontSize: '13px', outline: 'none',
};
const btnPrimary: React.CSSProperties = {
  padding: '7px 16px', backgroundColor: '#6366f1', border: 'none', borderRadius: '6px',
  color: '#fff', fontSize: '13px', fontWeight: '600', cursor: 'pointer',
};
const btnGhost: React.CSSProperties = {
  padding: '7px 12px', backgroundColor: 'transparent', border: '1px solid #1e3050',
  borderRadius: '6px', color: '#64748b', fontSize: '13px', cursor: 'pointer',
};

// ── 메인 컴포넌트 ─────────────────────────────────────────────
export default function AccountDetailPage() {
  const [accountId, setAccountId] = useState('');
  const [account,  setAccount]  = useState<Account | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals,    setDeals]    = useState<Deal[]>([]);
  const [tickets,  setTickets]  = useState<Ticket[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [contracts, setContracts] = useState<{id?: string; title?: string; type?: string; status?: string; amount?: number; startDate?: string; endDate?: string; memo?: string; createdAt?: string}[]>([]);
  const [assignees, setAssignees] = useState<{id: string; employeeId: string; employeeName: string; employeeEmail: string; createdAt?: string}[]>([]);
  const [allEmployees, setAllEmployees] = useState<{id: string; name: string; email?: string; department?: string; position?: string}[]>([]);
  const [empSearch, setEmpSearch] = useState('');
  const [showEmpPicker, setShowEmpPicker] = useState(false);
  const [tab, setTab] = useState<'activities' | 'assignees' | 'contacts' | 'deals' | 'tickets' | 'estimates' | 'contracts'>('activities');

  // 폼 상태
  const [showDealForm,     setShowDealForm]     = useState(false);
  const [showContactForm,  setShowContactForm]  = useState(false);
  const [showTicketForm,   setShowTicketForm]   = useState(false);
  const [showActivityForm, setShowActivityForm] = useState(false);

  const [dealForm,     setDealForm]     = useState({ title: '', amount: '', stage: 'lead' });
  const [contactForm,  setContactForm]  = useState({ name: '', email: '', phone: '', memo: '' });
  const [ticketForm,   setTicketForm]   = useState({ title: '', description: '', priority: 'normal' });
  const [activityForm, setActivityForm] = useState({ type: 'note', content: '', dealId: '', scheduledAt: '' });

  const [saving, setSaving] = useState(false);
  const [showEditAccount, setShowEditAccount] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', industry: '', website: '', phone: '', address: '', memo: '', clientCompanyId: '' });

  // URL에서 id 추출
  useEffect(() => {
    const parts = window.location.pathname.split('/');
    setAccountId(parts[parts.length - 1]);
  }, []);

  const load = useCallback(() => {
    if (!accountId) return;
    const { userId } = getSession();
    if (!userId) return;

    Promise.all([
      fetch(`/api/crm/accounts/${accountId}/timeline?userId=${userId}`).then(r => r.json()),
      fetch(`/api/crm/tickets?accountId=${accountId}&userId=${userId}`).then(r => r.json()),
      fetch(`/api/crm/activities?userId=${userId}`).then(r => r.json()),
      fetch(`/api/crm/accounts/${accountId}/assignees?userId=${userId}`).then(r => r.json()),
    ]).then(([td, tkd, ad, asd]) => {
      if (td.ok) {
        const acc = td.account ?? null;
        setAccount(acc);
        if (acc) setEditForm({ name: acc.name ?? '', industry: acc.industry ?? '', website: acc.website ?? '', phone: acc.phone ?? '', address: acc.address ?? '', memo: acc.memo ?? '', clientCompanyId: acc.clientCompanyId ?? '' });
        setContacts(Array.isArray(td.contacts) ? td.contacts : []);
        setDeals(Array.isArray(td.deals) ? td.deals : []);
      } else {
        setError(td.error ?? '로드 실패');
      }
      setTickets(Array.isArray(tkd.data) ? tkd.data : []);
      setAssignees(Array.isArray(asd.data) ? asd.data.filter((a: {deleted?: boolean}) => !a.deleted) : []);
      // 활동: 이 account의 딜에 속한 것만 필터
      const dealIds = new Set(Array.isArray(td.deals) ? td.deals.map((d: Deal) => d.id) : []);
      const allActs: Activity[] = Array.isArray(ad.data) ? ad.data : [];
      setActivities(allActs.filter(a => !a.dealId || dealIds.has(a.dealId)));
      // 견적: clientCompanyId 있으면 로드
      const clientCid = td.account?.clientCompanyId;
      const { token } = getSession();
      if (clientCid && token) {
        fetch(`/api/estimate/estimates?companyId=${clientCid}`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then(r => r.json()).then(ed => {
          setEstimates(Array.isArray(ed.data) ? ed.data : (Array.isArray(ed) ? ed : []));
        }).catch(() => {});
        fetch(`/api/client-svc/api/companies/${clientCid}/contracts`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then(r => r.json()).then(cd => {
          setContracts(Array.isArray(cd) ? cd : (Array.isArray(cd?.data) ? cd.data : []));
        }).catch(() => {});
      }
      setLoading(false);
    }).catch(() => { setError('데이터 로드 실패'); setLoading(false); });
  }, [accountId]);

  useEffect(() => { load(); }, [load]);

  // ── 생성 핸들러 ──────────────────────────────────────────────
  async function createDeal(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { userId } = getSession();
    const res = await fetch('/api/crm/deals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: dealForm.title, amount: dealForm.amount ? Number(dealForm.amount) : 0, stage: dealForm.stage, accountId, contactId: '', userId }),
    });
    const d = await res.json();
    if (d.ok) { setDealForm({ title: '', amount: '', stage: 'lead' }); setShowDealForm(false); load(); }
    else alert(d.error || '생성 실패');
    setSaving(false);
  }

  async function createContact(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { userId } = getSession();
    const res = await fetch('/api/crm/contacts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...contactForm, accountId, userId }),
    });
    const d = await res.json();
    if (d.ok) { setContactForm({ name: '', email: '', phone: '', memo: '' }); setShowContactForm(false); load(); }
    else alert(d.error || '생성 실패');
    setSaving(false);
  }

  async function createTicket(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { userId } = getSession();
    const res = await fetch('/api/crm/tickets', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...ticketForm, accountId, assetId: '', userId }),
    });
    const d = await res.json();
    if (d.ok) { setTicketForm({ title: '', description: '', priority: 'normal' }); setShowTicketForm(false); load(); }
    else alert(d.error || '생성 실패');
    setSaving(false);
  }

  async function loadEmployees() {
    const { token } = getSession();
    if (!token) return;
    fetch('/api/hr/employees', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => {
        const list = Array.isArray(d.data) ? d.data : (Array.isArray(d) ? d : []);
        setAllEmployees(list.filter((e: {status?: string}) => e.status !== 'inactive'));
      }).catch(() => {});
  }

  async function assignEmployee(emp: {id: string; name: string; email?: string}) {
    const { userId } = getSession();
    const res = await fetch(`/api/crm/accounts/${accountId}/assignees`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, employeeId: emp.id, employeeName: emp.name, employeeEmail: emp.email ?? '' }),
    });
    const d = await res.json();
    if (d.ok) { setShowEmpPicker(false); setEmpSearch(''); load(); }
    else alert(d.error || '배정 실패');
  }

  async function removeAssignee(assignId: string) {
    const { userId } = getSession();
    await fetch(`/api/crm/accounts/${accountId}/assignees/${assignId}`, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    load();
  }

  async function saveAccount(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { userId } = getSession();
    const res = await fetch(`/api/crm/accounts/${accountId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...editForm, userId }),
    });
    const d = await res.json();
    if (d.ok) { setShowEditAccount(false); load(); }
    else alert(d.error || '저장 실패');
    setSaving(false);
  }

  async function createActivity(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const { userId } = getSession();
    const res = await fetch('/api/crm/activities', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...activityForm, userId }),
    });
    const d = await res.json();
    if (d.ok) { setActivityForm({ type: 'note', content: '', dealId: '', scheduledAt: '' }); setShowActivityForm(false); load(); }
    else alert(d.error || '생성 실패');
    setSaving(false);
  }

  async function changeDealStage(dealId: string, stage: string) {
    const { userId } = getSession();
    const res = await fetch(`/api/crm/deals/${dealId}/state`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: stage, userId }),
    });
    const d = await res.json();
    if (d.ok) setDeals(prev => prev.map(dl => dl.id === dealId ? { ...dl, stage } : dl));
    else alert(d.error || '변경 실패');
  }

  // ── 탭 헤더 ──────────────────────────────────────────────────
  const tabs: { key: typeof tab; label: string; count: number }[] = [
    { key: 'activities', label: '상담',       count: activities.length },
    { key: 'assignees',  label: '담당자',     count: assignees.length },
    { key: 'contacts',   label: '고객 연락처', count: contacts.length },
    { key: 'deals',      label: '딜',        count: deals.length },
    { key: 'tickets',    label: 'A/S 티켓',   count: tickets.length },
    { key: 'estimates',  label: '견적서',     count: estimates.length },
    { key: 'contracts',  label: '계약서',     count: contracts.length },
  ];

  // ── 인라인 폼 ────────────────────────────────────────────────
  function DealForm() {
    return (
      <form onSubmit={createDeal} style={{ ...card, padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>딜 제목 *</label>
            <input style={inputStyle} required value={dealForm.title} onChange={e => setDealForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>금액 (원)</label>
            <input style={inputStyle} type="number" value={dealForm.amount} onChange={e => setDealForm(f => ({ ...f, amount: e.target.value }))} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>단계</label>
            <select style={inputStyle} value={dealForm.stage} onChange={e => setDealForm(f => ({ ...f, stage: e.target.value }))}>
              {DEAL_STAGES.map(s => <option key={s} value={s}>{DEAL_STAGE_KO[s]}</option>)}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" style={btnPrimary} disabled={saving}>{saving ? '...' : '딜 추가'}</button>
          <button type="button" style={btnGhost} onClick={() => setShowDealForm(false)}>취소</button>
        </div>
      </form>
    );
  }

  function ContactForm() {
    return (
      <form onSubmit={createContact} style={{ ...card, padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          {([['name','이름 *',true],['email','이메일',false],['phone','전화번호',false],['memo','메모',false]] as [keyof typeof contactForm, string, boolean][]).map(([k, l, req]) => (
            <div key={k}>
              <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{l}</label>
              <input style={inputStyle} required={req} value={contactForm[k]} onChange={e => setContactForm(f => ({ ...f, [k]: e.target.value }))} />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" style={btnPrimary} disabled={saving}>{saving ? '...' : '담당자 추가'}</button>
          <button type="button" style={btnGhost} onClick={() => setShowContactForm(false)}>취소</button>
        </div>
      </form>
    );
  }

  function TicketForm() {
    return (
      <form onSubmit={createTicket} style={{ ...card, padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>제목 *</label>
            <input style={inputStyle} required value={ticketForm.title} onChange={e => setTicketForm(f => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>우선순위</label>
            <select style={inputStyle} value={ticketForm.priority} onChange={e => setTicketForm(f => ({ ...f, priority: e.target.value }))}>
              {['low','normal','high','urgent'].map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>설명</label>
            <input style={inputStyle} value={ticketForm.description} onChange={e => setTicketForm(f => ({ ...f, description: e.target.value }))} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" style={btnPrimary} disabled={saving}>{saving ? '...' : '티켓 생성'}</button>
          <button type="button" style={btnGhost} onClick={() => setShowTicketForm(false)}>취소</button>
        </div>
      </form>
    );
  }

  function ActivityForm() {
    return (
      <form onSubmit={createActivity} style={{ ...card, padding: '16px', marginBottom: '12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>유형</label>
            <select style={inputStyle} value={activityForm.type} onChange={e => setActivityForm(f => ({ ...f, type: e.target.value }))}>
              {['call','meeting','email','note'].map(t => <option key={t} value={t}>{ACTIVITY_TYPE_KO[t]}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>날짜/시간</label>
            <input
              type="datetime-local"
              style={{ ...inputStyle, colorScheme: 'dark' }}
              value={activityForm.scheduledAt}
              onChange={e => setActivityForm(f => ({ ...f, scheduledAt: e.target.value }))}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>연결 딜 (선택)</label>
            <select style={inputStyle} value={activityForm.dealId} onChange={e => setActivityForm(f => ({ ...f, dealId: e.target.value }))}>
              <option value="">없음</option>
              {deals.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>내용 *</label>
            <textarea
              required value={activityForm.content}
              onChange={e => setActivityForm(f => ({ ...f, content: e.target.value }))}
              rows={3}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" style={btnPrimary} disabled={saving}>{saving ? '...' : '기록 추가'}</button>
          <button type="button" style={btnGhost} onClick={() => setShowActivityForm(false)}>취소</button>
        </div>
      </form>
    );
  }

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '28px 32px', overflow: 'auto' }}>

          <button onClick={() => { window.location.href = '/accounts'; }} style={{ ...btnGhost, marginBottom: '20px' }}>
            ← 고객사 목록
          </button>

          {loading ? (
            <div style={{ color: '#475569', fontSize: '13px' }}>로딩 중...</div>
          ) : error ? (
            <div style={{ color: '#f87171', fontSize: '13px' }}>{error}</div>
          ) : account ? (
            <>
              {/* ── 계정 헤더 ─────────────────────────────── */}
              <div style={{ ...card, padding: '20px 24px', marginBottom: '24px' }}>
                {showEditAccount ? (
                  <form onSubmit={saveAccount}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                      {([
                        ['name',            '회사명 *',         true],
                        ['industry',        '업종',             false],
                        ['phone',           '전화번호',          false],
                        ['website',         '웹사이트',          false],
                        ['address',         '주소',             false],
                        ['clientCompanyId', '고객사 ID (akl-client)', false],
                      ] as [keyof typeof editForm, string, boolean][]).map(([k, l, req]) => (
                        <div key={k}>
                          <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{l}</label>
                          <input style={inputStyle} required={req} value={editForm[k]} onChange={e => setEditForm(f => ({ ...f, [k]: e.target.value }))} />
                        </div>
                      ))}
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>메모</label>
                        <textarea rows={2} style={{ ...inputStyle, resize: 'vertical' }} value={editForm.memo} onChange={e => setEditForm(f => ({ ...f, memo: e.target.value }))} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="submit" style={btnPrimary} disabled={saving}>{saving ? '...' : '저장'}</button>
                      <button type="button" style={btnGhost} onClick={() => setShowEditAccount(false)}>취소</button>
                    </div>
                  </form>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                        <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>{account.name}</h1>
                        <button style={btnGhost} onClick={() => setShowEditAccount(true)}>수정</button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
                        {[
                          { label: '업종',   value: account.industry },
                          { label: '전화번호', value: account.phone },
                          { label: '웹사이트', value: account.website, link: true },
                          { label: '주소',   value: account.address },
                        ].map(({ label, value, link }) => (
                          <div key={label}>
                            <div style={{ fontSize: '11px', color: '#475569', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                            {link && value
                              ? <a href={value} target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: '#6366f1', textDecoration: 'none' }}>{value}</a>
                              : <div style={{ fontSize: '13px', color: value ? '#e2e8f0' : '#334155' }}>{value || '-'}</div>}
                          </div>
                        ))}
                        {account.clientCompanyId && (
                          <div>
                            <div style={{ fontSize: '11px', color: '#475569', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>고객사 ID</div>
                            <div style={{ fontSize: '12px', color: '#6366f1', fontFamily: 'monospace' }}>{account.clientCompanyId}</div>
                          </div>
                        )}
                      </div>
                      {account.memo && <p style={{ margin: '12px 0 0 0', fontSize: '13px', color: '#64748b' }}>{account.memo}</p>}
                    </div>
                    {/* 요약 수치 */}
                    <div style={{ display: 'flex', gap: '20px', flexShrink: 0 }}>
                      {[
                        { label: '딜', value: deals.length, color: '#6366f1' },
                        { label: '수주',  value: deals.filter(d => d.stage === 'won').length, color: '#4ade80' },
                        { label: '티켓',  value: tickets.length, color: '#facc15' },
                        { label: '담당자', value: assignees.length, color: '#94a3b8' },
                      ].map(({ label, value, color }) => (
                        <div key={label} style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '22px', fontWeight: '700', color }}>{value}</div>
                          <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>{label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* ── 탭 ───────────────────────────────────── */}
              <div style={{ display: 'flex', gap: '0', marginBottom: '16px', borderBottom: '1px solid #1e3050', overflowX: 'auto', overflowY: 'hidden' }}>
                {tabs.map(t => (
                  <button key={t.key} onClick={() => setTab(t.key)} style={{
                    padding: '8px 14px', border: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: '600',
                    borderBottom: tab === t.key ? '2px solid #6366f1' : '2px solid transparent',
                    color: tab === t.key ? '#818cf8' : '#64748b',
                    backgroundColor: 'transparent',
                    marginBottom: '-1px', whiteSpace: 'nowrap', flexShrink: 0,
                  }}>
                    {t.label}
                    <span style={{ marginLeft: '5px', fontSize: '11px', color: tab === t.key ? '#6366f1' : '#475569' }}>
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* ── 딜 탭 ────────────────────────────────── */}
              {tab === 'deals' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button style={btnPrimary} onClick={() => { setShowDealForm(v => !v); }}>+ 딜 추가</button>
                  </div>
                  {showDealForm && <DealForm />}
                  {deals.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>딜 없음</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {deals.map(deal => (
                        <div key={deal.id} style={{ ...card, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', marginBottom: '4px' }}>{deal.title}</div>
                            {deal.amount != null && deal.amount > 0 && (
                              <div style={{ fontSize: '13px', color: '#4ade80' }}>₩{Number(deal.amount).toLocaleString()}</div>
                            )}
                            <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>{fmt(deal.createdAt)}</div>
                          </div>
                          <select
                            value={deal.stage}
                            onChange={e => changeDealStage(deal.id, e.target.value)}
                            style={{ ...inputStyle, width: 'auto', minWidth: '100px' }}
                          >
                            {DEAL_STAGES.map(s => <option key={s} value={s}>{DEAL_STAGE_KO[s]}</option>)}
                          </select>
                          <Badge label={DEAL_STAGE_KO[deal.stage] ?? deal.stage} color={DEAL_STAGE_COLOR[deal.stage] ?? '#94a3b8'} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── 고객 연락처 탭 ────────────────────────── */}
              {tab === 'contacts' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button style={btnPrimary} onClick={() => setShowContactForm(v => !v)}>+ 연락처 추가</button>
                  </div>
                  {showContactForm && <ContactForm />}
                  {contacts.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>고객 연락처 없음</div>
                  ) : (
                    <div style={{ ...card, overflow: 'hidden' }}>
                      {contacts.map((c, i) => (
                        <div key={c.id} style={{
                          padding: '14px 18px',
                          borderBottom: i < contacts.length - 1 ? '1px solid #1e3050' : 'none',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}>
                          <div>
                            <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500' }}>{c.name}</div>
                            {c.memo && <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>{c.memo}</div>}
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '13px' }}>
                            {c.email && <div style={{ color: '#6366f1' }}>{c.email}</div>}
                            {c.phone && <div style={{ color: '#64748b' }}>{c.phone}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── 티켓 탭 ──────────────────────────────── */}
              {tab === 'tickets' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button style={btnPrimary} onClick={() => setShowTicketForm(v => !v)}>+ 티켓 생성</button>
                  </div>
                  {showTicketForm && <TicketForm />}
                  {tickets.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>티켓 없음</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {tickets.map(ticket => (
                        <div key={ticket.id} style={{ ...card, padding: '14px 18px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                            <span style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', flex: 1 }}>{ticket.title}</span>
                            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                              <Badge label={TICKET_STAGES_KO[ticket.stage] ?? ticket.stage} color={TICKET_STAGE_COLOR[ticket.stage] ?? '#94a3b8'} />
                              <Badge label={ticket.priority.toUpperCase()} color={TICKET_PRIORITY_COLOR[ticket.priority] ?? '#94a3b8'} />
                            </div>
                          </div>
                          {ticket.description && <div style={{ fontSize: '13px', color: '#64748b' }}>{ticket.description}</div>}
                          <div style={{ fontSize: '11px', color: '#475569', marginTop: '4px' }}>{fmt(ticket.createdAt)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── 담당자(직원) 탭 ───────────────────────── */}
              {tab === 'assignees' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button style={btnPrimary} onClick={() => { setShowEmpPicker(v => !v); if (!showEmpPicker) loadEmployees(); }}>
                      + 담당자 배정
                    </button>
                  </div>
                  {showEmpPicker && (
                    <div style={{ ...card, padding: '16px', marginBottom: '12px' }}>
                      <input
                        placeholder="이름/이메일 검색..."
                        value={empSearch}
                        onChange={e => setEmpSearch(e.target.value)}
                        style={{ ...inputStyle, marginBottom: '10px' }}
                        autoFocus
                      />
                      <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        {allEmployees
                          .filter(e => !assignees.find(a => a.employeeId === e.id))
                          .filter(e => !empSearch || e.name.includes(empSearch) || (e.email ?? '').includes(empSearch))
                          .map(emp => (
                            <div key={emp.id}
                              onClick={() => assignEmployee(emp)}
                              style={{ padding: '10px 12px', cursor: 'pointer', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}
                              onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1a2840')}
                              onMouseLeave={e => (e.currentTarget.style.backgroundColor = '')}
                            >
                              <div style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: '500' }}>{emp.name}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>{emp.department ?? ''} {emp.position ?? ''}</div>
                            </div>
                          ))}
                        {allEmployees.length === 0 && (
                          <div style={{ padding: '20px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>직원 없음 (akl-hr에 등록 필요)</div>
                        )}
                      </div>
                    </div>
                  )}
                  {assignees.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>배정된 담당자 없음</div>
                  ) : (
                    <div style={{ ...card, overflow: 'hidden' }}>
                      {assignees.map((a, i) => (
                        <div key={a.id} style={{
                          padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                          borderBottom: i < assignees.length - 1 ? '1px solid #1e3050' : 'none',
                        }}>
                          <div>
                            <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500' }}>{a.employeeName}</div>
                            {a.employeeEmail && <div style={{ fontSize: '12px', color: '#6366f1', marginTop: '2px' }}>{a.employeeEmail}</div>}
                          </div>
                          <button
                            onClick={() => removeAssignee(a.id)}
                            style={{ ...btnGhost, fontSize: '12px', color: '#f87171', borderColor: '#f8717144' }}
                          >제거</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── 상담 탭 ──────────────────────────────── */}
              {tab === 'activities' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
                    <button style={btnPrimary} onClick={() => setShowActivityForm(v => !v)}>+ 상담 기록</button>
                  </div>
                  {showActivityForm && <ActivityForm />}
                  {activities.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>상담 기록 없음</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[...activities].sort((a, b) => (b.createdAt ?? '') > (a.createdAt ?? '') ? 1 : -1).map(act => {
                        const deal = deals.find(d => d.id === act.dealId);
                        return (
                          <div key={act.id} style={{ ...card, padding: '14px 18px', display: 'flex', gap: '12px' }}>
                            <div style={{ fontSize: '20px', lineHeight: 1 }}>{ACTIVITY_TYPE_KO[act.type]?.split(' ')[0] ?? '📌'}</div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                <span style={{ fontSize: '12px', color: '#818cf8', fontWeight: '600' }}>{ACTIVITY_TYPE_KO[act.type] ?? act.type}</span>
                                <span style={{ fontSize: '11px', color: '#475569' }}>{fmt(act.scheduledAt || act.createdAt)}</span>
                              </div>
                              {act.scheduledAt && (
                                <div style={{ fontSize: '11px', color: '#facc15', marginBottom: '4px' }}>
                                  {new Date(act.scheduledAt).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })}
                                </div>
                              )}
                              <div style={{ fontSize: '13px', color: '#e2e8f0' }}>{act.content}</div>
                              {deal && <div style={{ fontSize: '12px', color: '#6366f1', marginTop: '4px' }}>↳ {deal.title}</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {/* ── 견적서 탭 ─────────────────────────────── */}
              {tab === 'estimates' && (
                <div>
                  {!account.clientCompanyId ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center' }}>
                      <div style={{ color: '#475569', fontSize: '13px', marginBottom: '12px' }}>고객사 ID가 연결되지 않았습니다</div>
                      <div style={{ fontSize: '12px', color: '#334155' }}>
                        고객사 수정에서 <code style={{ color: '#6366f1' }}>clientCompanyId</code>(akl-client ID)를 입력하면 견적서가 표시됩니다.
                      </div>
                    </div>
                  ) : estimates.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>견적서 없음</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[...estimates].sort((a, b) => (b.createdAt ?? '') > (a.createdAt ?? '') ? 1 : -1).map(est => {
                        const statusColor: Record<string, string> = { draft: '#64748b', sent: '#60a5fa', accepted: '#4ade80', rejected: '#f87171', cancelled: '#475569' };
                        const statusKo: Record<string, string> = { draft: '초안', sent: '발송', accepted: '수락', rejected: '거절', cancelled: '취소' };
                        const st = est.status ?? 'draft';
                        return (
                          <div key={est.estimateId ?? est.id} style={{ ...card, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', marginBottom: '4px' }}>
                                {est.title || '(제목 없음)'}
                              </div>
                              <div style={{ fontSize: '11px', color: '#475569' }}>{fmt(est.createdAt)}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              {est.total != null && (
                                <div style={{ fontSize: '14px', color: '#4ade80', fontWeight: '600', marginBottom: '4px' }}>
                                  ₩{Number(est.total).toLocaleString()}
                                </div>
                              )}
                              <Badge label={statusKo[st] ?? st} color={statusColor[st] ?? '#94a3b8'} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {/* ── 계약서 탭 ─────────────────────────────── */}
              {tab === 'contracts' && (
                <div>
                  {!account.clientCompanyId ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center' }}>
                      <div style={{ color: '#475569', fontSize: '13px', marginBottom: '8px' }}>고객사 ID가 연결되지 않았습니다</div>
                      <div style={{ fontSize: '12px', color: '#334155' }}>수정 버튼에서 고객사 ID (akl-client) 입력 후 이용 가능</div>
                    </div>
                  ) : contracts.length === 0 ? (
                    <div style={{ ...card, padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>계약서 없음</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[...contracts].sort((a, b) => (b.createdAt ?? '') > (a.createdAt ?? '') ? 1 : -1).map((c, i) => {
                        const statusColor: Record<string, string> = { draft: '#64748b', active: '#4ade80', expired: '#f87171', terminated: '#475569' };
                        const statusKo: Record<string, string> = { draft: '초안', active: '계약중', expired: '만료', terminated: '해지' };
                        const st = c.status ?? 'draft';
                        return (
                          <div key={c.id ?? i} style={{ ...card, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '14px', color: '#e2e8f0', fontWeight: '500', marginBottom: '4px' }}>{c.title || '(제목 없음)'}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>
                                {c.startDate && `${c.startDate} ~ ${c.endDate || '미정'}`}
                              </div>
                              <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px' }}>{fmt(c.createdAt)}</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              {c.amount != null && c.amount > 0 && (
                                <div style={{ fontSize: '14px', color: '#4ade80', fontWeight: '600', marginBottom: '4px' }}>
                                  ₩{Number(c.amount).toLocaleString()}
                                </div>
                              )}
                              <Badge label={statusKo[st] ?? st} color={statusColor[st] ?? '#94a3b8'} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </main>
      </div>
    </AuthGuard>
  );
}
