'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Item {
  name: string;
  qty: number;
  unitPrice: number;
}

export default function NewEstimatePage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState<Item[]>([{ name: '', qty: 1, unitPrice: 0 }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) router.replace('/login');
  }, [router]);

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const updateItem = (index: number, field: keyof Item, value: string | number) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const addItem = () => {
    setItems((prev) => [...prev, { name: '', qty: 1, unitPrice: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const token = getToken();
    if (!token) { router.replace('/login'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/estimate/estimates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          customerId: customerId || undefined,
          items: items.map((item) => ({
            name: item.name,
            qty: Number(item.qty),
            unitPrice: Number(item.unitPrice),
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '견적 생성 실패');
      }

      const data = await res.json();
      router.push(`/estimates/${data.id ?? data._id ?? ''}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 12px',
    backgroundColor: '#0d1829',
    border: '1px solid #1e3050',
    borderRadius: '7px',
    color: '#e2e8f0',
    fontSize: '14px',
    outline: 'none',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '13px',
    color: '#94a3b8',
    marginBottom: '5px',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          <button
            onClick={() => router.back()}
            style={{
              padding: '6px 14px',
              backgroundColor: 'transparent',
              border: '1px solid #1e3050',
              borderRadius: '6px',
              color: '#94a3b8',
              fontSize: '13px',
              cursor: 'pointer',
            }}
          >
            뒤로
          </button>
          <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>새 견적 생성</h2>
        </div>

        <form onSubmit={handleSubmit} style={{ maxWidth: '760px' }}>
          {/* 기본 정보 */}
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '20px',
            }}
          >
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0', marginBottom: '16px' }}>기본 정보</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={labelStyle}>견적 제목</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  style={inputStyle}
                  placeholder="견적 제목 입력"
                />
              </div>
              <div>
                <label style={labelStyle}>고객 ID (선택)</label>
                <input
                  type="text"
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  style={inputStyle}
                  placeholder="고객 ID"
                />
              </div>
            </div>
          </div>

          {/* 항목 */}
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0' }}>항목</h3>
              <button
                type="button"
                onClick={addItem}
                style={{
                  padding: '6px 14px',
                  backgroundColor: 'rgba(99,102,241,0.15)',
                  border: '1px solid rgba(99,102,241,0.4)',
                  borderRadius: '6px',
                  color: '#6366f1',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                + 항목 추가
              </button>
            </div>

            {/* 헤더 */}
            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 2fr 80px', gap: '8px', marginBottom: '8px' }}>
              {['품목명', '수량', '단가', ''].map((h) => (
                <span key={h} style={{ fontSize: '12px', color: '#94a3b8' }}>{h}</span>
              ))}
            </div>

            {items.map((item, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 2fr 80px', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateItem(idx, 'name', e.target.value)}
                  required
                  style={inputStyle}
                  placeholder="품목명"
                />
                <input
                  type="number"
                  value={item.qty}
                  onChange={(e) => updateItem(idx, 'qty', Number(e.target.value))}
                  required
                  min="1"
                  style={inputStyle}
                />
                <input
                  type="number"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(idx, 'unitPrice', Number(e.target.value))}
                  required
                  min="0"
                  style={inputStyle}
                  placeholder="0"
                />
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  disabled={items.length === 1}
                  style={{
                    padding: '9px 12px',
                    backgroundColor: items.length === 1 ? 'transparent' : 'rgba(239,68,68,0.1)',
                    border: `1px solid ${items.length === 1 ? '#1e3050' : 'rgba(239,68,68,0.3)'}`,
                    borderRadius: '7px',
                    color: items.length === 1 ? '#4a5568' : '#ef4444',
                    cursor: items.length === 1 ? 'not-allowed' : 'pointer',
                    fontSize: '13px',
                  }}
                >
                  삭제
                </button>
              </div>
            ))}
          </div>

          {/* 금액 합계 */}
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '12px',
              padding: '20px 24px',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', gap: '48px' }}>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>소계</span>
                <span style={{ fontSize: '14px', color: '#e2e8f0', minWidth: '120px', textAlign: 'right' }}>
                  ₩{subtotal.toLocaleString('ko-KR')}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '48px' }}>
                <span style={{ fontSize: '14px', color: '#94a3b8' }}>세금 (10%)</span>
                <span style={{ fontSize: '14px', color: '#e2e8f0', minWidth: '120px', textAlign: 'right' }}>
                  ₩{tax.toLocaleString('ko-KR')}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '48px', borderTop: '1px solid #1e3050', paddingTop: '10px' }}>
                <span style={{ fontSize: '15px', fontWeight: '700', color: '#e2e8f0' }}>합계</span>
                <span style={{ fontSize: '18px', fontWeight: '700', color: '#6366f1', minWidth: '120px', textAlign: 'right' }}>
                  ₩{total.toLocaleString('ko-KR')}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div
              style={{
                marginBottom: '16px',
                padding: '10px 14px',
                backgroundColor: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '8px',
                color: '#f87171',
                fontSize: '13px',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '12px 32px',
              backgroundColor: submitting ? '#4b4e85' : '#6366f1',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '15px',
              fontWeight: '600',
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            {submitting ? '생성 중...' : '견적 생성'}
          </button>
        </form>
      </main>
    </div>
  );
}
