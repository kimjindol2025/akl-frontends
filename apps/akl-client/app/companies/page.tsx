'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Session { token: string; userId: string; name: string; }

interface Company {
  id: string;
  name: string;
  type?: string;
  status?: string;
  industry?: string;
  website?: string;
  phone?: string;
  email?: string;
  address?: string;
  memo?: string;
  bizNo?: string;
  createdAt?: string;
}

const TYPE_LABEL: Record<string, string> = {
  enterprise: '대기업', sme: '중소기업', startup: '스타트업', individual: '개인',
};
const TYPE_COLOR: Record<string, string> = {
  enterprise: '#818cf8', sme: '#60a5fa', startup: '#4ade80', individual: '#94a3b8',
};
const STATUS_LABEL: Record<string, string> = {
  active: '거래중', inactive: '비활성', prospect: '잠재고객',
};
const STATUS_COLOR: Record<string, string> = {
  active: '#4ade80', inactive: '#f87171', prospect: '#facc15',
};

const inp: React.CSSProperties = {
  padding: '7px 11px', backgroundColor: '#0d1829', border: '1px solid #1e3050',
  borderRadius: '7px', color: '#e2e8f0', fontSize: '13px', outline: 'none',
};
const card: React.CSSProperties = {
  backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px',
};

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{
      display: 'inline-block', padding: '2px 7px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
      color, backgroundColor: color + '22', border: `1px solid ${color}44`,
    }}>{label}</span>
  );
}

export default function CompaniesPage() {
  const router = useRouter();
  const [session,   setSession]   = useState<Session | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [showForm,  setShowForm]  = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState('');

  // 필터 상태
  const [search,   setSearch]   = useState('');
  const [fType,    setFType]    = useState('');
  const [fStatus,  setFStatus]  = useState('');
  const [fIndustry, setFIndustry] = useState('');

  // 폼
  const [form, setForm] = useState({
    name: '', type: 'sme', status: 'active',
    industry: '', website: '', phone: '', email: '',
    address: '', bizNo: '', memo: '',
  });

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session, opts?: { search?: string; type?: string; status?: string; industry?: string }) => {
    const params = new URLSearchParams();
    if (opts?.search)   params.set('search',   opts.search);
    if (opts?.type)     params.set('type',     opts.type);
    if (opts?.status)   params.set('status',   opts.status);
    if (opts?.industry) params.set('industry', opts.industry);
    const qs = params.toString();
    try {
      const res = await fetch(`/api/client/api/companies${qs ? '?' + qs : ''}`, {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const d = await res.json();
      setCompanies(Array.isArray(d.data) ? d.data : (Array.isArray(d) ? d : []));
    } catch { setError('로드 실패'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  // 필터 변경 시 서버 재조회
  useEffect(() => {
    if (!session) return;
    const t = setTimeout(() => {
      load(session, { search, type: fType, status: fStatus, industry: fIndustry });
    }, 300);
    return () => clearTimeout(t);
  }, [search, fType, fStatus, fIndustry, session, load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSaving(true); setError('');
    try {
      const res = await fetch('/api/client/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (d.success || res.ok) {
        setForm({ name: '', type: 'sme', status: 'active', industry: '', website: '', phone: '', email: '', address: '', bizNo: '', memo: '' });
        setShowForm(false);
        load(session, { search, type: fType, status: fStatus, industry: fIndustry });
      } else {
        setError(d.error || d.message || '등록 실패');
      }
    } catch { setError('서버 오류'); }
    finally { setSaving(false); }
  }

  // 업종 목록 (현재 데이터에서 추출)
  const industries = Array.from(new Set(companies.map(c => c.industry).filter(Boolean))).sort() as string[];

  const hasFilter = search || fType || fStatus || fIndustry;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '28px 32px', overflow: 'auto' }}>

        {/* 헤더 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h1 style={{ margin: '0 0 2px 0', fontSize: '20px', fontWeight: 700, color: '#e2e8f0' }}>고객 관리</h1>
            <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>전체 {companies.length}개 고객사</p>
          </div>
          <button
            onClick={() => setShowForm(v => !v)}
            style={{ padding: '8px 16px', backgroundColor: '#6366f1', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
          >
            + 고객사 등록
          </button>
        </div>

        {/* 요약 카드 */}
        {!loading && (
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            {[
              { label: '전체', value: companies.length, color: '#818cf8' },
              { label: '거래중', value: companies.filter(c => c.status === 'active').length, color: '#4ade80' },
              { label: '잠재고객', value: companies.filter(c => c.status === 'prospect').length, color: '#facc15' },
              { label: '비활성', value: companies.filter(c => c.status === 'inactive').length, color: '#f87171' },
            ].map(({ label, value, color }) => (
              <div
                key={label}
                onClick={() => setFStatus(prev => prev === (label === '전체' ? '' : label === '거래중' ? 'active' : label === '잠재고객' ? 'prospect' : 'inactive') ? '' : (label === '전체' ? '' : label === '거래중' ? 'active' : label === '잠재고객' ? 'prospect' : 'inactive'))}
                style={{ ...card, padding: '14px 20px', minWidth: '100px', cursor: label !== '전체' ? 'pointer' : 'default' }}
              >
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
                <div style={{ fontSize: '24px', fontWeight: 700, color }}>{value}</div>
              </div>
            ))}
          </div>
        )}

        {/* 고객사 등록 폼 */}
        {showForm && (
          <div style={{ ...card, padding: '20px', marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#e2e8f0' }}>새 고객사</h3>
            <form onSubmit={handleCreate}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>회사명 *</label>
                  <input style={{ ...inp, width: '100%' }} required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>고객유형</label>
                  <select style={{ ...inp, width: '100%' }} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>상태</label>
                  <select style={{ ...inp, width: '100%' }} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>업종</label>
                  <input style={{ ...inp, width: '100%' }} value={form.industry} onChange={e => setForm(f => ({ ...f, industry: e.target.value }))} placeholder="예: IT, 제조, 유통" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>전화번호</label>
                  <input style={{ ...inp, width: '100%' }} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>이메일</label>
                  <input style={{ ...inp, width: '100%' }} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>웹사이트</label>
                  <input style={{ ...inp, width: '100%' }} value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>사업자번호</label>
                  <input style={{ ...inp, width: '100%' }} value={form.bizNo} onChange={e => setForm(f => ({ ...f, bizNo: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>주소</label>
                  <input style={{ ...inp, width: '100%' }} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>메모</label>
                  <input style={{ ...inp, width: '100%' }} value={form.memo} onChange={e => setForm(f => ({ ...f, memo: e.target.value }))} />
                </div>
              </div>
              {error && <div style={{ color: '#f87171', fontSize: '13px', marginBottom: '10px' }}>{error}</div>}
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" disabled={saving} style={{ padding: '7px 18px', backgroundColor: saving ? '#4b4e85' : '#6366f1', border: 'none', borderRadius: '6px', color: '#fff', fontSize: '13px', cursor: 'pointer' }}>
                  {saving ? '등록 중...' : '등록'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} style={{ padding: '7px 14px', backgroundColor: 'transparent', border: '1px solid #1e3050', borderRadius: '6px', color: '#64748b', fontSize: '13px', cursor: 'pointer' }}>
                  취소
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 필터 바 */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            placeholder="회사명 / 업종 / 이메일 / 전화 검색..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ ...inp, flex: 1, minWidth: '220px' }}
          />
          <select value={fType} onChange={e => setFType(e.target.value)} style={{ ...inp }}>
            <option value="">전체 유형</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={fStatus} onChange={e => setFStatus(e.target.value)} style={{ ...inp }}>
            <option value="">전체 상태</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {industries.length > 0 && (
            <select value={fIndustry} onChange={e => setFIndustry(e.target.value)} style={{ ...inp }}>
              <option value="">전체 업종</option>
              {industries.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
          )}
          {hasFilter && (
            <button
              onClick={() => { setSearch(''); setFType(''); setFStatus(''); setFIndustry(''); }}
              style={{ padding: '7px 12px', backgroundColor: 'transparent', border: '1px solid #1e3050', borderRadius: '7px', color: '#475569', fontSize: '12px', cursor: 'pointer' }}
            >초기화</button>
          )}
        </div>

        {/* 목록 */}
        {loading ? (
          <div style={{ color: '#475569', fontSize: '13px' }}>로딩 중...</div>
        ) : (
          <div style={{ ...card, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['회사명', '유형', '업종', '상태', '연락처', '등록일'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {companies.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                      {hasFilter ? '검색 결과 없음' : '등록된 고객사가 없습니다'}
                    </td>
                  </tr>
                ) : companies.map((c, i) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/companies/${c.id}`)}
                    style={{ borderBottom: i < companies.length - 1 ? '1px solid #0d1829' : 'none', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1a2840')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = '')}
                  >
                    <td style={{ padding: '13px 16px' }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: '#e2e8f0' }}>{c.name}</div>
                      {c.memo && <div style={{ fontSize: '11px', color: '#475569', marginTop: '2px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.memo}</div>}
                    </td>
                    <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                      {c.type ? <Badge label={TYPE_LABEL[c.type] ?? c.type} color={TYPE_COLOR[c.type] ?? '#94a3b8'} /> : <span style={{ color: '#334155' }}>-</span>}
                    </td>
                    <td style={{ padding: '13px 16px', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {c.industry || '-'}
                    </td>
                    <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                      {c.status ? <Badge label={STATUS_LABEL[c.status] ?? c.status} color={STATUS_COLOR[c.status] ?? '#94a3b8'} /> : <span style={{ color: '#334155' }}>-</span>}
                    </td>
                    <td style={{ padding: '13px 16px', whiteSpace: 'nowrap' }}>
                      {c.phone && <div style={{ color: '#64748b', fontSize: '12px' }}>{c.phone}</div>}
                      {c.email && <div style={{ color: '#6366f1', fontSize: '12px' }}>{c.email}</div>}
                    </td>
                    <td style={{ padding: '13px 16px', color: '#475569', fontSize: '12px', whiteSpace: 'nowrap' }}>
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' }) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding: '10px 16px', borderTop: '1px solid #1e3050', fontSize: '12px', color: '#475569' }}>
              {companies.length}개 표시{hasFilter ? ' (필터 적용 중)' : ''}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
