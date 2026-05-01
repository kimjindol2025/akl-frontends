'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Order {
  id: string;
  companyId?: string;
  companyName?: string;
  total?: number;
  status?: string;
  createdAt?: string;
}

const STATUS_OPTIONS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function OrdersPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try { setSession(JSON.parse(raw)); } catch { router.replace('/login'); }
  }, [router]);

  const load = useCallback(async (s: Session) => {
    try {
      const res = await fetch('/api/client/api/orders', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : (data.orders || data.data || []));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (session) load(session);
  }, [session, load]);

  async function updateStatus(orderId: string, status: string) {
    if (!session) return;
    setUpdatingId(orderId);
    try {
      await fetch(`/api/client/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}` },
        body: JSON.stringify({ status }),
      });
      await load(session);
    } catch {} finally {
      setUpdatingId(null);
    }
  }

  const statusColor = (status?: string) => {
    const map: Record<string, string> = {
      pending: '#f59e0b',
      confirmed: '#6366f1',
      processing: '#3b82f6',
      shipped: '#06b6d4',
      delivered: '#4ade80',
      cancelled: '#f87171',
    };
    return map[status || ''] || '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '22px', fontWeight: 700, marginBottom: '24px' }}>
          전체 주문
        </h1>

        {orders.length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>주문이 없습니다.</p>
        ) : (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['주문 ID', '기업', '금액', '상태', '생성일', '상태 변경'].map(h => (
                    <th key={h} style={{
                      padding: '12px 16px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                      textTransform: 'uppercase',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr key={o.id} style={{ borderBottom: i < orders.length - 1 ? '1px solid #1e3050' : 'none' }}>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '12px', fontFamily: 'monospace' }}>
                      #{o.id.slice(0, 8)}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>
                      {o.companyName || o.companyId || '-'}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px', fontWeight: 600 }}>
                      {o.total != null ? `${o.total.toLocaleString()}원` : '-'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        background: statusColor(o.status) + '22',
                        color: statusColor(o.status),
                        border: `1px solid ${statusColor(o.status)}44`,
                        borderRadius: '4px',
                        padding: '3px 8px',
                        fontSize: '11px',
                      }}>
                        {o.status || '-'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '12px' }}>
                      {o.createdAt ? new Date(o.createdAt).toLocaleDateString('ko-KR') : '-'}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <select
                        value={o.status || ''}
                        onChange={e => updateStatus(o.id, e.target.value)}
                        disabled={updatingId === o.id}
                        style={{
                          background: '#0d1829',
                          border: '1px solid #1e3050',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          color: '#e2e8f0',
                          fontSize: '12px',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      >
                        <option value="">선택</option>
                        {STATUS_OPTIONS.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
