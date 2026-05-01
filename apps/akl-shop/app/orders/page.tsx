'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Order {
  id: string | number;
  orderId?: string;
  total: number;
  status: string;
  createdAt: string;
}

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered'];

const statusColors: Record<string, string> = {
  pending: '#fbbf24',
  processing: '#6366f1',
  shipped: '#94a3b8',
  delivered: '#4ade80',
};

function getSession() {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem('akl_session');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function OrdersContent() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<{ token: string; role: string } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<Record<string | number, boolean>>({});

  useEffect(() => {
    const s = getSession();
    setSession(s);
    fetchOrders(s);
  }, []);

  async function fetchOrders(s: { token: string } | null) {
    if (!s) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/shop/orders', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(orderId: string | number, status: string) {
    const s = getSession();
    if (!s) return;
    setStatusUpdating(prev => ({ ...prev, [orderId]: true }));
    try {
      await fetch(`/api/shop/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({ status }),
      });
      setOrders(prev => prev.map(o =>
        (o.id === orderId || o.orderId === orderId) ? { ...o, status } : o
      ));
    } finally {
      setStatusUpdating(prev => ({ ...prev, [orderId]: false }));
    }
  }

  const isAdmin = session?.role === 'admin';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '24px', fontWeight: '700', marginBottom: '24px' }}>
          주문 목록
        </h1>
        {loading ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>로딩 중...</div>
        ) : orders.length === 0 ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>주문이 없습니다.</div>
        ) : (
          <div style={{ background: '#162035', border: '1px solid #1e3050', borderRadius: '12px', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['주문 ID', '총액', '상태', '주문일', ...(isAdmin ? ['상태 변경'] : [])].map(h => (
                    <th key={h} style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px', fontWeight: '500', textAlign: 'left' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map(order => {
                  const oid = order.id ?? order.orderId;
                  return (
                    <tr key={oid} style={{ borderBottom: '1px solid #1e3050' }}>
                      <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px', fontFamily: 'monospace' }}>
                        #{String(oid).slice(0, 8)}
                      </td>
                      <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>
                        ₩{(order.total || 0).toLocaleString()}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: statusColors[order.status] || '#94a3b8',
                          background: `${statusColors[order.status] || '#94a3b8'}20`,
                        }}>
                          {order.status}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px' }}>
                        {new Date(order.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                      {isAdmin && (
                        <td style={{ padding: '14px 20px' }}>
                          <select
                            value={order.status}
                            onChange={e => updateStatus(oid!, e.target.value)}
                            disabled={statusUpdating[oid!]}
                            style={{
                              padding: '6px 10px',
                              background: '#0d1829',
                              border: '1px solid #1e3050',
                              borderRadius: '6px',
                              color: '#e2e8f0',
                              fontSize: '13px',
                              cursor: 'pointer',
                            }}
                          >
                            {ORDER_STATUSES.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <AuthGuard>
      <OrdersContent />
    </AuthGuard>
  );
}
