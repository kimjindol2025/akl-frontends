'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Session { token: string; userId: string; name: string; }
interface Company { id: string; name: string; type?: string; status?: string; industry?: string; website?: string; phone?: string; email?: string; address?: string; bizNo?: string; memo?: string; }
interface Contact  { id: string; name: string; email?: string; phone?: string; position?: string; }
interface Estimate { estimateId: string; title?: string; total?: number; status?: string; createdAt?: string; companyId?: string; }
interface Contract { id: string; title: string; type?: string; status?: string; amount?: number; startDate?: string; endDate?: string; memo?: string; createdAt?: string; }
interface Activity { id: string; type: string; content: string; createdBy?: string; createdAt?: string; }

type Tab = 'contacts' | 'estimates' | 'contracts' | 'activities';

const ESTIMATE_STATUS_KO: Record<string,string> = { draft:'초안', sent:'발송', accepted:'수락', rejected:'거절' };
const ESTIMATE_STATUS_COLOR: Record<string,string> = { draft:'#94a3b8', sent:'#60a5fa', accepted:'#4ade80', rejected:'#f87171' };
const CONTRACT_STATUS_KO: Record<string,string> = { draft:'초안', active:'활성', expired:'만료', cancelled:'취소' };
const CONTRACT_STATUS_COLOR: Record<string,string> = { draft:'#94a3b8', active:'#4ade80', expired:'#facc15', cancelled:'#f87171' };
const CONTRACT_TYPE_KO: Record<string,string> = { service:'서비스', sales:'판매', maintenance:'유지보수', other:'기타' };
const ACTIVITY_TYPE: Record<string,{icon:string;label:string;color:string}> = {
  call:    { icon:'📞', label:'통화',    color:'#60a5fa' },
  meeting: { icon:'🤝', label:'미팅',    color:'#a78bfa' },
  email:   { icon:'✉️',  label:'이메일',  color:'#facc15' },
  note:    { icon:'📝', label:'메모',    color:'#94a3b8' },
};

const inp: React.CSSProperties = { padding:'7px 11px', backgroundColor:'#0d1829', border:'1px solid #1e3050', borderRadius:'7px', color:'#e2e8f0', fontSize:'13px', outline:'none', width:'100%' };
const card: React.CSSProperties = { backgroundColor:'#162035', border:'1px solid #1e3050', borderRadius:'10px' };

function Badge({ label, color }: { label: string; color: string }) {
  return <span style={{ display:'inline-block', padding:'2px 7px', borderRadius:'20px', fontSize:'11px', fontWeight:600, color, backgroundColor:color+'22', border:`1px solid ${color}44` }}>{label}</span>;
}
function fmt(s?: string) {
  if (!s) return '-';
  try { return new Date(s).toLocaleDateString('ko-KR', { year:'2-digit', month:'2-digit', day:'2-digit' }); }
  catch { return s; }
}
function fmtMoney(n?: number) {
  if (!n) return '-';
  return '₩' + Number(n).toLocaleString();
}

export default function CompanyDetailPage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };
  const [session,    setSession]    = useState<Session | null>(null);
  const [company,    setCompany]    = useState<Company | null>(null);
  const [contacts,   setContacts]   = useState<Contact[]>([]);
  const [estimates,  setEstimates]  = useState<Estimate[]>([]);
  const [contracts,  setContracts]  = useState<Contract[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tab, setTab] = useState<Tab>('activities');
  const [loading, setLoading] = useState(true);

  // 폼 표시
  const [showContact,  setShowContact]  = useState(false);
  const [showEstimate, setShowEstimate] = useState(false);
  const [showContract, setShowContract] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const [saving, setSaving] = useState(false);

  // 폼 상태
  const [contactForm,  setContactForm]  = useState({ name:'', email:'', phone:'', position:'' });
  const [estimateForm, setEstimateForm] = useState({ title:'', items:'[]', taxRate:'10' });
  const [contractForm, setContractForm] = useState({ title:'', type:'service', status:'draft', amount:'', startDate:'', endDate:'', memo:'' });
  const [activityForm, setActivityForm] = useState({ type:'call', content:'' });

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const h = useCallback((s: Session) => ({ Authorization:`Bearer ${s.token}`, 'Content-Type':'application/json' }), []);

  const load = useCallback(async (s: Session) => {
    try {
      const [coRes, ctRes, estRes, conRes, actRes] = await Promise.all([
        fetch(`/api/client/api/companies/${id}`, { headers: h(s) }),
        fetch(`/api/client/api/companies/${id}/contacts`, { headers: h(s) }),
        fetch(`/api/estimate/estimates?companyId=${id}`, { headers: h(s) }),
        fetch(`/api/client/api/companies/${id}/contracts`, { headers: h(s) }),
        fetch(`/api/client/api/companies/${id}/activities`, { headers: h(s) }),
      ]);
      if (coRes.ok) {
        const d = await coRes.json();
        setCompany(d.data?.company ?? d.data ?? d);
      }
      if (ctRes.ok) { const d = await ctRes.json(); setContacts(Array.isArray(d.data) ? d.data : []); }
      if (estRes.ok) { const d = await estRes.json(); setEstimates(Array.isArray(d.data) ? d.data : []); }
      if (conRes.ok) { const d = await conRes.json(); setContracts(Array.isArray(d.data) ? d.data : []); }
      if (actRes.ok) { const d = await actRes.json(); setActivities(Array.isArray(d.data) ? d.data : []); }
    } catch {}
    setLoading(false);
  }, [id, h]);

  useEffect(() => { if (session) load(session); }, [session, load]);

  async function post(url: string, body: object) {
    if (!session) return null;
    setSaving(true);
    try {
      const res = await fetch(url, { method:'POST', headers:h(session), body:JSON.stringify(body) });
      return await res.json();
    } catch { return null; }
    finally { setSaving(false); }
  }

  async function addContact(e: React.FormEvent) {
    e.preventDefault();
    const d = await post(`/api/client/api/companies/${id}/contacts`, contactForm);
    if (d?.success) { setContactForm({ name:'', email:'', phone:'', position:'' }); setShowContact(false); load(session!); }
    else alert(d?.error || '실패');
  }
  async function addEstimate(e: React.FormEvent) {
    e.preventDefault();
    const items = [{ name: estimateForm.title, qty: 1, unitPrice: 0 }];
    const d = await post('/api/estimate/estimates', { title: estimateForm.title, companyId: id, items, taxRate: Number(estimateForm.taxRate) });
    if (d?.success) { setEstimateForm({ title:'', items:'[]', taxRate:'10' }); setShowEstimate(false); load(session!); }
    else alert(d?.error || '실패');
  }
  async function addContract(e: React.FormEvent) {
    e.preventDefault();
    const d = await post(`/api/client/api/companies/${id}/contracts`, { ...contractForm, amount: contractForm.amount ? Number(contractForm.amount) : 0 });
    if (d?.success) { setContractForm({ title:'', type:'service', status:'draft', amount:'', startDate:'', endDate:'', memo:'' }); setShowContract(false); load(session!); }
    else alert(d?.error || '실패');
  }
  async function addActivity(e: React.FormEvent) {
    e.preventDefault();
    const d = await post(`/api/client/api/companies/${id}/activities`, activityForm);
    if (d?.success) { setActivityForm({ type:'call', content:'' }); setShowActivity(false); load(session!); }
    else alert(d?.error || '실패');
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key:'activities', label:'상담기록',  count: activities.length },
    { key:'estimates',  label:'견적서',    count: estimates.length },
    { key:'contracts',  label:'계약서',    count: contracts.length },
    { key:'contacts',   label:'담당자',    count: contacts.length },
  ];

  if (loading) return <div style={{ display:'flex', minHeight:'100vh', backgroundColor:'#0d1829' }}><Sidebar /><div style={{ padding:'40px', color:'#475569' }}>로딩 중...</div></div>;

  return (
    <div style={{ display:'flex', minHeight:'100vh', backgroundColor:'#0d1829' }}>
      <Sidebar />
      <main style={{ flex:1, padding:'28px 32px', overflow:'auto' }}>
        <button onClick={() => router.push('/companies')} style={{ padding:'5px 12px', backgroundColor:'transparent', border:'1px solid #1e3050', borderRadius:'6px', color:'#64748b', fontSize:'13px', cursor:'pointer', marginBottom:'20px' }}>
          ← 고객사 목록
        </button>

        {/* 헤더 */}
        {company && (
          <div style={{ ...card, padding:'20px 24px', marginBottom:'24px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'12px' }}>
              <div>
                <h1 style={{ margin:'0 0 6px 0', fontSize:'22px', fontWeight:700, color:'#e2e8f0' }}>{company.name}</h1>
                <div style={{ display:'flex', gap:'14px', flexWrap:'wrap', fontSize:'13px', color:'#64748b' }}>
                  {company.industry && <span>{company.industry}</span>}
                  {company.phone && <span>{company.phone}</span>}
                  {company.email && <span style={{ color:'#6366f1' }}>{company.email}</span>}
                  {company.website && <a href={company.website} target="_blank" rel="noreferrer" style={{ color:'#6366f1', textDecoration:'none' }}>{company.website}</a>}
                  {company.bizNo && <span>사업자 {company.bizNo}</span>}
                  {company.address && <span>{company.address}</span>}
                </div>
                {company.memo && <p style={{ margin:'8px 0 0 0', fontSize:'13px', color:'#475569' }}>{company.memo}</p>}
              </div>
              <div style={{ display:'flex', gap:'20px' }}>
                {[
                  { label:'상담', value:activities.length, color:'#818cf8' },
                  { label:'견적', value:estimates.length, color:'#facc15' },
                  { label:'계약', value:contracts.filter(c=>c.status==='active').length, color:'#4ade80' },
                  { label:'담당자', value:contacts.length, color:'#64748b' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ textAlign:'center' }}>
                    <div style={{ fontSize:'22px', fontWeight:700, color }}>{value}</div>
                    <div style={{ fontSize:'11px', color:'#475569', marginTop:'2px' }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 탭 */}
        <div style={{ display:'flex', gap:'0', marginBottom:'16px', borderBottom:'1px solid #1e3050' }}>
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} style={{
              padding:'8px 18px', border:'none', cursor:'pointer', fontSize:'13px', fontWeight:600,
              borderBottom: tab===t.key ? '2px solid #6366f1' : '2px solid transparent',
              color: tab===t.key ? '#818cf8' : '#64748b',
              backgroundColor:'transparent', marginBottom:'-1px',
            }}>
              {t.label}
              <span style={{ marginLeft:'5px', fontSize:'11px', color: tab===t.key ? '#6366f1' : '#475569' }}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* ── 상담기록 탭 ── */}
        {tab === 'activities' && (
          <div>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'12px' }}>
              <button onClick={() => setShowActivity(v=>!v)} style={{ padding:'7px 14px', backgroundColor:'#6366f1', border:'none', borderRadius:'7px', color:'#fff', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                + 기록 추가
              </button>
            </div>
            {showActivity && (
              <form onSubmit={addActivity} style={{ ...card, padding:'16px', marginBottom:'12px' }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 3fr', gap:'10px', marginBottom:'12px' }}>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>유형</label>
                    <select style={inp} value={activityForm.type} onChange={e => setActivityForm(f=>({...f, type:e.target.value}))}>
                      {Object.entries(ACTIVITY_TYPE).map(([k,v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>내용 *</label>
                    <input style={inp} required value={activityForm.content} onChange={e => setActivityForm(f=>({...f, content:e.target.value}))} placeholder="통화 내용, 미팅 결과, 메모..." />
                  </div>
                </div>
                <div style={{ display:'flex', gap:'8px' }}>
                  <button type="submit" disabled={saving} style={{ padding:'7px 16px', backgroundColor:'#6366f1', border:'none', borderRadius:'6px', color:'#fff', fontSize:'13px', cursor:'pointer' }}>{saving?'...':'저장'}</button>
                  <button type="button" onClick={() => setShowActivity(false)} style={{ padding:'7px 12px', backgroundColor:'transparent', border:'1px solid #1e3050', borderRadius:'6px', color:'#64748b', fontSize:'13px', cursor:'pointer' }}>취소</button>
                </div>
              </form>
            )}
            {activities.length === 0 ? (
              <div style={{ ...card, padding:'32px', textAlign:'center', color:'#475569', fontSize:'13px' }}>상담기록 없음</div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                {[...activities].sort((a,b) => (b.createdAt??'') > (a.createdAt??'') ? 1 : -1).map(act => {
                  const t = ACTIVITY_TYPE[act.type] ?? { icon:'📌', label:act.type, color:'#94a3b8' };
                  return (
                    <div key={act.id} style={{ ...card, padding:'14px 18px', display:'flex', gap:'12px' }}>
                      <div style={{ fontSize:'22px', lineHeight:1, flexShrink:0 }}>{t.icon}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px' }}>
                          <Badge label={t.label} color={t.color} />
                          <span style={{ fontSize:'11px', color:'#475569' }}>{fmt(act.createdAt)}</span>
                        </div>
                        <div style={{ fontSize:'13px', color:'#e2e8f0', lineHeight:1.5 }}>{act.content}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── 견적서 탭 ── */}
        {tab === 'estimates' && (
          <div>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'12px' }}>
              <button onClick={() => setShowEstimate(v=>!v)} style={{ padding:'7px 14px', backgroundColor:'#6366f1', border:'none', borderRadius:'7px', color:'#fff', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                + 견적 생성
              </button>
            </div>
            {showEstimate && (
              <form onSubmit={addEstimate} style={{ ...card, padding:'16px', marginBottom:'12px' }}>
                <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:'10px', marginBottom:'12px' }}>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>견적 제목 *</label>
                    <input style={inp} required value={estimateForm.title} onChange={e => setEstimateForm(f=>({...f, title:e.target.value}))} placeholder="견적서 제목" />
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>부가세율 (%)</label>
                    <input style={inp} type="number" value={estimateForm.taxRate} onChange={e => setEstimateForm(f=>({...f, taxRate:e.target.value}))} />
                  </div>
                </div>
                <div style={{ fontSize:'12px', color:'#475569', marginBottom:'12px' }}>
                  * 생성 후 akl-estimate에서 항목 추가 가능
                </div>
                <div style={{ display:'flex', gap:'8px' }}>
                  <button type="submit" disabled={saving} style={{ padding:'7px 16px', backgroundColor:'#6366f1', border:'none', borderRadius:'6px', color:'#fff', fontSize:'13px', cursor:'pointer' }}>{saving?'...':'생성'}</button>
                  <button type="button" onClick={() => setShowEstimate(false)} style={{ padding:'7px 12px', backgroundColor:'transparent', border:'1px solid #1e3050', borderRadius:'6px', color:'#64748b', fontSize:'13px', cursor:'pointer' }}>취소</button>
                </div>
              </form>
            )}
            {estimates.length === 0 ? (
              <div style={{ ...card, padding:'32px', textAlign:'center', color:'#475569', fontSize:'13px' }}>견적서 없음</div>
            ) : (
              <div style={{ ...card, overflow:'hidden' }}>
                <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'13px' }}>
                  <thead>
                    <tr style={{ borderBottom:'1px solid #1e3050' }}>
                      {['제목','합계','상태','생성일'].map(h => <th key={h} style={{ padding:'10px 16px', textAlign:'left', fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.05em' }}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {estimates.map((est, i) => (
                      <tr key={est.estimateId} style={{ borderBottom: i<estimates.length-1 ? '1px solid #0d1829' : 'none' }}>
                        <td style={{ padding:'12px 16px', color:'#e2e8f0', fontWeight:500 }}>{est.title || est.estimateId}</td>
                        <td style={{ padding:'12px 16px', color:'#4ade80' }}>{fmtMoney(est.total)}</td>
                        <td style={{ padding:'12px 16px' }}><Badge label={ESTIMATE_STATUS_KO[est.status??'']??est.status??'초안'} color={ESTIMATE_STATUS_COLOR[est.status??'draft']} /></td>
                        <td style={{ padding:'12px 16px', color:'#475569', fontSize:'12px' }}>{fmt(est.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── 계약서 탭 ── */}
        {tab === 'contracts' && (
          <div>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'12px' }}>
              <button onClick={() => setShowContract(v=>!v)} style={{ padding:'7px 14px', backgroundColor:'#6366f1', border:'none', borderRadius:'7px', color:'#fff', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                + 계약 등록
              </button>
            </div>
            {showContract && (
              <form onSubmit={addContract} style={{ ...card, padding:'16px', marginBottom:'12px' }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px', marginBottom:'12px' }}>
                  <div style={{ gridColumn:'1/-1' }}>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>계약명 *</label>
                    <input style={inp} required value={contractForm.title} onChange={e => setContractForm(f=>({...f, title:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>유형</label>
                    <select style={inp} value={contractForm.type} onChange={e => setContractForm(f=>({...f, type:e.target.value}))}>
                      {Object.entries(CONTRACT_TYPE_KO).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>상태</label>
                    <select style={inp} value={contractForm.status} onChange={e => setContractForm(f=>({...f, status:e.target.value}))}>
                      {Object.entries(CONTRACT_STATUS_KO).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>금액 (원)</label>
                    <input style={inp} type="number" value={contractForm.amount} onChange={e => setContractForm(f=>({...f, amount:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>시작일</label>
                    <input style={inp} type="date" value={contractForm.startDate} onChange={e => setContractForm(f=>({...f, startDate:e.target.value}))} />
                  </div>
                  <div>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>종료일</label>
                    <input style={inp} type="date" value={contractForm.endDate} onChange={e => setContractForm(f=>({...f, endDate:e.target.value}))} />
                  </div>
                  <div style={{ gridColumn:'1/-1' }}>
                    <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>메모</label>
                    <input style={inp} value={contractForm.memo} onChange={e => setContractForm(f=>({...f, memo:e.target.value}))} />
                  </div>
                </div>
                <div style={{ display:'flex', gap:'8px' }}>
                  <button type="submit" disabled={saving} style={{ padding:'7px 16px', backgroundColor:'#6366f1', border:'none', borderRadius:'6px', color:'#fff', fontSize:'13px', cursor:'pointer' }}>{saving?'...':'등록'}</button>
                  <button type="button" onClick={() => setShowContract(false)} style={{ padding:'7px 12px', backgroundColor:'transparent', border:'1px solid #1e3050', borderRadius:'6px', color:'#64748b', fontSize:'13px', cursor:'pointer' }}>취소</button>
                </div>
              </form>
            )}
            {contracts.length === 0 ? (
              <div style={{ ...card, padding:'32px', textAlign:'center', color:'#475569', fontSize:'13px' }}>계약서 없음</div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                {contracts.map(con => (
                  <div key={con.id} style={{ ...card, padding:'14px 18px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'6px' }}>
                      <span style={{ fontSize:'14px', color:'#e2e8f0', fontWeight:600 }}>{con.title}</span>
                      <div style={{ display:'flex', gap:'6px' }}>
                        <Badge label={CONTRACT_TYPE_KO[con.type??'']??con.type??'-'} color='#818cf8' />
                        <Badge label={CONTRACT_STATUS_KO[con.status??'']??con.status??'-'} color={CONTRACT_STATUS_COLOR[con.status??'draft']} />
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:'16px', fontSize:'12px', color:'#64748b' }}>
                      {con.amount ? <span style={{ color:'#4ade80' }}>{fmtMoney(con.amount)}</span> : null}
                      {con.startDate && <span>{fmt(con.startDate)} ~ {fmt(con.endDate)}</span>}
                      {con.memo && <span>{con.memo}</span>}
                      <span style={{ marginLeft:'auto' }}>{fmt(con.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── 담당자 탭 ── */}
        {tab === 'contacts' && (
          <div>
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'12px' }}>
              <button onClick={() => setShowContact(v=>!v)} style={{ padding:'7px 14px', backgroundColor:'#6366f1', border:'none', borderRadius:'7px', color:'#fff', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                + 담당자 추가
              </button>
            </div>
            {showContact && (
              <form onSubmit={addContact} style={{ ...card, padding:'16px', marginBottom:'12px' }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px', marginBottom:'12px' }}>
                  {([['name','이름 *',true],['position','직책',false],['email','이메일',false],['phone','전화번호',false]] as [keyof typeof contactForm, string, boolean][]).map(([k,l,req]) => (
                    <div key={k}>
                      <label style={{ display:'block', fontSize:'12px', color:'#64748b', marginBottom:'4px' }}>{l}</label>
                      <input style={inp} required={req} value={contactForm[k]} onChange={e => setContactForm(f=>({...f,[k]:e.target.value}))} />
                    </div>
                  ))}
                </div>
                <div style={{ display:'flex', gap:'8px' }}>
                  <button type="submit" disabled={saving} style={{ padding:'7px 16px', backgroundColor:'#6366f1', border:'none', borderRadius:'6px', color:'#fff', fontSize:'13px', cursor:'pointer' }}>{saving?'...':'추가'}</button>
                  <button type="button" onClick={() => setShowContact(false)} style={{ padding:'7px 12px', backgroundColor:'transparent', border:'1px solid #1e3050', borderRadius:'6px', color:'#64748b', fontSize:'13px', cursor:'pointer' }}>취소</button>
                </div>
              </form>
            )}
            {contacts.length === 0 ? (
              <div style={{ ...card, padding:'32px', textAlign:'center', color:'#475569', fontSize:'13px' }}>담당자 없음</div>
            ) : (
              <div style={{ ...card, overflow:'hidden' }}>
                {contacts.map((c,i) => (
                  <div key={c.id} style={{ padding:'13px 18px', borderBottom: i<contacts.length-1 ? '1px solid #1e3050' : 'none', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div>
                      <span style={{ fontSize:'14px', color:'#e2e8f0', fontWeight:600 }}>{c.name}</span>
                      {c.position && <span style={{ marginLeft:'8px', fontSize:'12px', color:'#64748b' }}>{c.position}</span>}
                    </div>
                    <div style={{ textAlign:'right', fontSize:'13px' }}>
                      {c.email && <div style={{ color:'#6366f1' }}>{c.email}</div>}
                      {c.phone && <div style={{ color:'#64748b' }}>{c.phone}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
