'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Product {
  id: string | number;
  name: string;
  price: number;
  stock: number;
  description?: string;
}

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem('akl_session');
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

function ProductsContent() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [cartMsg, setCartMsg] = useState<Record<string | number, string>>({});

  // 상품 등록 폼
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    setSession(getSession());
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const res = await fetch('/api/shop/products');
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  async function addToCart(productId: string | number) {
    const s = getSession();
    if (!s) { router.replace('/login'); return; }
    try {
      const res = await fetch('/api/shop/cart/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({ productId, qty: 1 }),
      });
      if (res.ok) {
        setCartMsg(prev => ({ ...prev, [productId]: '담김!' }));
        setTimeout(() => setCartMsg(prev => { const n = { ...prev }; delete n[productId]; return n; }), 1500);
      } else {
        const d = await res.json();
        setCartMsg(prev => ({ ...prev, [productId]: d.message || '실패' }));
        setTimeout(() => setCartMsg(prev => { const n = { ...prev }; delete n[productId]; return n; }), 2000);
      }
    } catch {
      setCartMsg(prev => ({ ...prev, [productId]: '오류' }));
      setTimeout(() => setCartMsg(prev => { const n = { ...prev }; delete n[productId]; return n; }), 2000);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    setFormLoading(true);
    setFormError('');
    try {
      const res = await fetch('/api/shop/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({
          name: formName,
          price: Number(formPrice),
          stock: Number(formStock),
          description: formDesc,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setFormName(''); setFormPrice(''); setFormStock(''); setFormDesc('');
        fetchProducts();
      } else {
        const d = await res.json();
        setFormError(d.message || '등록 실패');
      }
    } catch {
      setFormError('서버 오류');
    } finally {
      setFormLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: '#e2e8f0', fontSize: '24px', fontWeight: '700' }}>상품 목록</h1>
          {session && (
            <button
              onClick={() => setShowForm(!showForm)}
              style={{
                padding: '9px 18px',
                background: '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                cursor: 'pointer',
              }}
            >
              {showForm ? '취소' : '+ 상품 등록'}
            </button>
          )}
        </div>

        {showForm && session && (
          <div style={{
            background: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '24px',
          }}>
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              새 상품 등록
            </h2>
            <form onSubmit={handleRegister}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>상품명 *</label>
                  <input
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    required
                    style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>가격 *</label>
                  <input
                    type="number"
                    value={formPrice}
                    onChange={e => setFormPrice(e.target.value)}
                    required
                    min="0"
                    style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>재고 *</label>
                  <input
                    type="number"
                    value={formStock}
                    onChange={e => setFormStock(e.target.value)}
                    required
                    min="0"
                    style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: '#94a3b8', fontSize: '12px', marginBottom: '6px' }}>설명</label>
                  <input
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', background: '#0d1829', border: '1px solid #1e3050', borderRadius: '6px', color: '#e2e8f0', fontSize: '14px', outline: 'none' }}
                  />
                </div>
              </div>
              {formError && (
                <div style={{ color: '#ef4444', fontSize: '13px', marginBottom: '12px' }}>{formError}</div>
              )}
              <button
                type="submit"
                disabled={formLoading}
                style={{
                  padding: '9px 20px',
                  background: '#6366f1',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '14px',
                  cursor: formLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {formLoading ? '등록 중...' : '등록'}
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>로딩 중...</div>
        ) : products.length === 0 ? (
          <div style={{ color: '#94a3b8', textAlign: 'center', paddingTop: '60px' }}>상품이 없습니다.</div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '16px',
          }}>
            {products.map(p => (
              <div
                key={p.id}
                style={{
                  background: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <div style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: '600', marginBottom: '8px' }}>
                  {p.name}
                </div>
                {p.description && (
                  <div style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '12px' }}>
                    {p.description}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ color: '#6366f1', fontSize: '18px', fontWeight: '700' }}>
                    ₩{p.price.toLocaleString()}
                  </span>
                  <span style={{
                    fontSize: '12px',
                    color: p.stock > 0 ? '#4ade80' : '#ef4444',
                    background: p.stock > 0 ? '#4ade8020' : '#ef444420',
                    padding: '2px 8px',
                    borderRadius: '999px',
                  }}>
                    {p.stock > 0 ? `재고 ${p.stock}` : '품절'}
                  </span>
                </div>
                {session && (
                  <button
                    onClick={() => addToCart(p.id)}
                    disabled={p.stock === 0}
                    style={{
                      width: '100%',
                      padding: '8px',
                      background: cartMsg[p.id] ? '#4ade8030' : p.stock === 0 ? '#1e3050' : '#6366f120',
                      border: `1px solid ${cartMsg[p.id] ? '#4ade80' : p.stock === 0 ? '#1e3050' : '#6366f1'}`,
                      borderRadius: '6px',
                      color: cartMsg[p.id] ? '#4ade80' : p.stock === 0 ? '#94a3b8' : '#6366f1',
                      fontSize: '13px',
                      cursor: p.stock === 0 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {cartMsg[p.id] || '장바구니 담기'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <AuthGuard>
      <ProductsContent />
    </AuthGuard>
  );
}
