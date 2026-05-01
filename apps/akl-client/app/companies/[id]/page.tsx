'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Company {
  id: string;
  name: string;
  bizNo?: string;
  status?: string;
  email?: string;
  phone?: string;
}

interface Contact {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  position?: string;
}

interface Order {
  id: string;
  total?: number;
  status?: string;
  createdAt?: string;
}

interface Document {
  id: string;
  name?: string;
  type?: string;
  createdAt?: string;
}

type TabType = 'contacts' | 'orders' | 'documents';

export default function CompanyDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [session, setSession] = useState<Session | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [tab, setTab] = useState<TabType>('contacts');
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', position: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const headers = useCallback((s: Session) => ({
    Authorization: `Bearer ${s.token}`,
    'Content-Type': 'application/json',
  }), []);

  const load = useCallback(async (s: Session) => {
    try {
      const [compRes, contactsRes, ordersRes, docsRes] = await Promise.all([
        fetch(`/api/client/api/companies/${id}`, { headers: headers(s) }),
        fetch(`/api/client/api/companies/${id}/contacts`, { headers: headers(s) }),
        fetch(`/api/client/api/orders?companyId=${id}`, { headers: headers(s) }),
        fetch(`/api/client/api/companies/${id}/documents`, { headers: headers(s) }),
      ]);
      if (compRes.ok) setCompany(await compRes.json());
      if (contactsRes.ok) {
        const d = await contactsRes.json();
        setContacts(Array.isArray(d) ? d : (d.contacts || d.data || []));
      }
      if (ordersRes.ok) {
        const d = await ordersRes.json();
        setOrders(Array.isArray(d) ? d : (d.orders || d.data || []));
      }
      if (docsRes.ok) {
        const d = await docsRes.json();
        setDocuments(Array.isArray(d) ? d : (d.documents || d.data || []));
      }
    } catch {}
  }, [id, headers]);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  async function addContact(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/client/api/companies/${id}/contacts`, {
        method: 'POST',
        headers: headers(session),
        body: JSON.stringify(contactForm),
      });
      if (res.ok) {
        setContactForm({ name: '', email: '', phone: '', position: '' });
        setShowContactForm(false);
        await load(session);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  const tabStyle = (t: TabType) => ({
    padding: '8px 16px',
    background: tab === t ? '#6366f1' : 'transparent',
    color: tab === t ? '#fff' : '#94a3b8',
    border: tab === t ? 'none' : '1px solid #1e3050',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
  });

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <button
          onClick={() => router.push('/companies')}
          style={{
            background: 'transparent',
            color: '#94a3b8',
            border: 'none',
            cursor: 'pointer',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          ← 목록으로
        </button>

        {company && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            padding: '24px',
            marginBottom: '24px',
          }}>
            <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700, marginBottom: '12px' }}>
              {company.name}
            </h1>
            <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
              {company.bizNo && <span style={{ color: '#94a3b8', fontSize: '13px' }}>사업자번호: {company.bizNo}</span>}
              {company.email && <span style={{ color: '#94a3b8', fontSize: '13px' }}>이메일: {company.email}</span>}
              {company.phone && <span style={{ color: '#94a3b8', fontSize: '13px' }}>전화: {company.phone}</span>}
              {company.status && <span style={{ color: '#4ade80', fontSize: '13px' }}>상태: {company.status}</span>}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          <button style={tabStyle('contacts')} onClick={() => setTab('contacts')}>담당자</button>
          <button style={tabStyle('orders')} onClick={() => setTab('orders')}>주문</button>
          <button style={tabStyle('documents')} onClick={() => setTab('documents')}>문서</button>
        </div>

        {tab === 'contacts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ color: '#e2e8f0', fontSize: '16px' }}>담당자 목록</h2>
              <button
                onClick={() => setShowContactForm(!showContactForm)}
                style={{
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 14px',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                + 담당자 추가
              </button>
            </div>
            {showContactForm && (
              <form onSubmit={addContact} style={{
                background: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '8px',
                padding: '20px',
                marginBottom: '16px',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
              }}>
                {[
                  { key: 'name', label: '이름', required: true },
                  { key: 'position', label: '직책', required: false },
                  { key: 'email', label: '이메일', required: false },
                  { key: 'phone', label: '전화번호', required: false },
                ].map(f => (
                  <div key={f.key}>
                    <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '4px' }}>
                      {f.label}
                    </label>
                    <input
                      value={contactForm[f.key as keyof typeof contactForm]}
                      onChange={e => setContactForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                      required={f.required}
                      style={{
                        width: '100%',
                        background: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        padding: '8px 10px',
                        color: '#e2e8f0',
                        fontSize: '13px',
                        outline: 'none',
                      }}
                    />
                  </div>
                ))}
                <div style={{ gridColumn: '1/-1', display: 'flex', gap: '8px' }}>
                  <button type="submit" disabled={loading} style={{
                    background: '#6366f1', color: '#fff', border: 'none',
                    borderRadius: '6px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
                  }}>
                    {loading ? '추가 중...' : '추가'}
                  </button>
                  <button type="button" onClick={() => setShowContactForm(false)} style={{
                    background: 'transparent', color: '#94a3b8', border: '1px solid #1e3050',
                    borderRadius: '6px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer',
                  }}>
                    취소
                  </button>
                </div>
              </form>
            )}
            {contacts.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '14px' }}>담당자가 없습니다.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {contacts.map(c => (
                  <div key={c.id} style={{
                    background: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '14px 18px',
                    display: 'flex',
                    gap: '20px',
                    flexWrap: 'wrap',
                  }}>
                    <span style={{ color: '#e2e8f0', fontSize: '14px', fontWeight: 600 }}>{c.name}</span>
                    {c.position && <span style={{ color: '#94a3b8', fontSize: '13px' }}>{c.position}</span>}
                    {c.email && <span style={{ color: '#94a3b8', fontSize: '13px' }}>{c.email}</span>}
                    {c.phone && <span style={{ color: '#94a3b8', fontSize: '13px' }}>{c.phone}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div>
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', marginBottom: '16px' }}>주문 목록</h2>
            {orders.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '14px' }}>주문이 없습니다.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {orders.map(o => (
                  <div key={o.id} style={{
                    background: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '14px 18px',
                    display: 'flex',
                    gap: '20px',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}>
                    <span style={{ color: '#94a3b8', fontSize: '12px', fontFamily: 'monospace' }}>#{o.id.slice(0, 8)}</span>
                    {o.total != null && <span style={{ color: '#e2e8f0', fontSize: '14px', fontWeight: 600 }}>{o.total.toLocaleString()}원</span>}
                    {o.status && (
                      <span style={{
                        background: '#6366f122',
                        color: '#6366f1',
                        border: '1px solid #6366f144',
                        borderRadius: '4px',
                        padding: '2px 8px',
                        fontSize: '11px',
                      }}>{o.status}</span>
                    )}
                    {o.createdAt && <span style={{ color: '#94a3b8', fontSize: '12px' }}>{new Date(o.createdAt).toLocaleDateString('ko-KR')}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'documents' && (
          <div>
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', marginBottom: '16px' }}>문서 목록</h2>
            {documents.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '14px' }}>문서가 없습니다.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {documents.map(d => (
                  <div key={d.id} style={{
                    background: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '14px 18px',
                    display: 'flex',
                    gap: '20px',
                    alignItems: 'center',
                  }}>
                    <span style={{ color: '#e2e8f0', fontSize: '14px' }}>{d.name || d.id}</span>
                    {d.type && <span style={{ color: '#94a3b8', fontSize: '12px' }}>{d.type}</span>}
                    {d.createdAt && <span style={{ color: '#94a3b8', fontSize: '12px' }}>{new Date(d.createdAt).toLocaleDateString('ko-KR')}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
