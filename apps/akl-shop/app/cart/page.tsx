'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface CartItem {
  id: string | number;
  productId: string | number;
  productName?: string;
  name?: string;
  price: number;
  qty: number;
  quantity?: number;
}

interface Cart {
  items: CartItem[];
  total?: number;
}

function getSession() {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem('akl_session');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function CartContent() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart>({ items: [] });
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [orderMsg, setOrderMsg] = useState('');

  useEffect(() => {
    fetchCart();
  }, []);

  async function fetchCart() {
    const s = getSession();
    if (!s) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/shop/cart', {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const data = await res.json();
      setCart(data);
    } catch {
      setCart({ items: [] });
    } finally {
      setLoading(false);
    }
  }

  const items = cart.items || [];
  const total = cart.total ?? items.reduce((sum, item) => {
    const qty = item.qty ?? item.quantity ?? 0;
    return sum + item.price * qty;
  }, 0);

  async function handleOrder() {
    const s = getSession();
    if (!s) return;
    setOrdering(true);
    setOrderMsg('');
    try {
      const res = await fetch('/api/shop/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        setOrderMsg('주문이 완료되었습니다!');
        fetchCart();
      } else {
        const d = await res.json();
        setOrderMsg(d.message || '주문 실패');
      }
    } catch {
      setOrderMsg('서버 오류');
    } finally {
      setOrdering(false);
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '24px', fontWeight: '700', marginBottom: '24px' }}>
          장바구니
        </h1>
        {loading ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>로딩 중...</div>
        ) : items.length === 0 ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>
            장바구니가 비어있습니다.
          </div>
        ) : (
          <>
            <div style={{ background: '#162035', border: '1px solid #1e3050', borderRadius: '12px', overflow: 'hidden', marginBottom: '24px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e3050' }}>
                    {['상품명', '단가', '수량', '소계'].map(h => (
                      <th key={h} style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px', fontWeight: '500', textAlign: 'left' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => {
                    const qty = item.qty ?? item.quantity ?? 0;
                    const name = item.productName || item.name || String(item.productId);
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #1e3050' }}>
                        <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>{name}</td>
                        <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>₩{item.price.toLocaleString()}</td>
                        <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>{qty}</td>
                        <td style={{ padding: '14px 20px', color: '#6366f1', fontSize: '14px', fontWeight: '600' }}>
                          ₩{(item.price * qty).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '24px' }}>
              <div style={{ color: '#e2e8f0', fontSize: '18px', fontWeight: '600' }}>
                총액: <span style={{ color: '#6366f1' }}>₩{total.toLocaleString()}</span>
              </div>
              <button
                onClick={handleOrder}
                disabled={ordering}
                style={{
                  padding: '12px 28px',
                  background: '#6366f1',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '15px',
                  fontWeight: '600',
                  cursor: ordering ? 'not-allowed' : 'pointer',
                }}
              >
                {ordering ? '주문 중...' : '주문하기'}
              </button>
            </div>

            {orderMsg && (
              <div style={{
                marginTop: '16px',
                padding: '12px 16px',
                background: orderMsg.includes('완료') ? '#4ade8020' : '#ef444420',
                border: `1px solid ${orderMsg.includes('완료') ? '#4ade80' : '#ef4444'}`,
                borderRadius: '8px',
                color: orderMsg.includes('완료') ? '#4ade80' : '#ef4444',
                fontSize: '14px',
                textAlign: 'right',
              }}>
                {orderMsg}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function CartPage() {
  return (
    <AuthGuard>
      <CartContent />
    </AuthGuard>
  );
}
