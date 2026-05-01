'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

interface TransactionResult {
  success: boolean;
  message?: string;
  event_type?: string;
  item_id?: string;
  quantity?: number;
  timestamp?: string;
  [key: string]: unknown;
}

export default function TransactionsPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [eventType, setEventType] = useState('STOCK_IN');
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<TransactionResult[]>([]);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const sessionStr = localStorage.getItem('akl_session');
    if (!sessionStr) {
      router.replace('/login');
      return;
    }
    try {
      const session = JSON.parse(sessionStr);
      if (!session.token) {
        router.replace('/login');
        return;
      }
      setToken(session.token);
    } catch {
      router.replace('/login');
    }
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/inventory/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          event_type: eventType,
          item_id: itemId,
          quantity: parseInt(quantity, 10),
        }),
      });

      if (res.status === 401) {
        localStorage.removeItem('akl_session');
        router.replace('/login');
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        setFormError(data.message || data.error || '처리 실패');
        return;
      }

      setResults((prev) => [
        {
          success: true,
          event_type: eventType,
          item_id: itemId,
          quantity: parseInt(quantity, 10),
          timestamp: new Date().toISOString(),
          ...data,
        },
        ...prev.slice(0, 19),
      ]);

      setItemId('');
      setQuantity('');
    } catch {
      setFormError('서버 연결 오류');
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  }

  function eventTypeLabel(et: string) {
    switch (et) {
      case 'STOCK_IN': return '입고';
      case 'STOCK_OUT': return '출고';
      case 'STOCK_ADJUST': return '조정';
      default: return et;
    }
  }

  function eventTypeColor(et: string) {
    switch (et) {
      case 'STOCK_IN': return { color: '#4ade80', bg: '#4ade8020', border: '#4ade80' };
      case 'STOCK_OUT': return { color: '#ef4444', bg: '#ef444420', border: '#ef4444' };
      case 'STOCK_ADJUST': return { color: '#6366f1', bg: '#6366f120', border: '#6366f1' };
      default: return { color: '#94a3b8', bg: '#94a3b820', border: '#94a3b8' };
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      {/* Sidebar */}
      <div
        style={{
          width: '220px',
          flexShrink: 0,
          backgroundColor: '#162035',
          borderRight: '1px solid #1e3050',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ padding: '24px 20px', borderBottom: '1px solid #1e3050' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                backgroundColor: '#6366f1',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '16px',
              }}
            >
              📦
            </div>
            <span style={{ color: '#e2e8f0', fontWeight: 700, fontSize: '16px' }}>
              AKL Inventory
            </span>
          </div>
        </div>

        <nav style={{ flex: 1, padding: '16px 12px' }}>
          <a
            href="/dashboard"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              color: '#94a3b8',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 500,
              marginBottom: '4px',
            }}
          >
            <span>📊</span> 재고 현황
          </a>
          <a
            href="/transactions"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 12px',
              borderRadius: '8px',
              backgroundColor: '#6366f120',
              color: '#6366f1',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: 500,
              marginBottom: '4px',
            }}
          >
            <span>🔄</span> 입출고
          </a>
        </nav>

        <div style={{ padding: '16px 12px', borderTop: '1px solid #1e3050' }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px 12px',
              backgroundColor: 'transparent',
              border: '1px solid #1e3050',
              borderRadius: '8px',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: '14px',
              textAlign: 'left',
            }}
          >
            로그아웃
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h1 style={{ color: '#e2e8f0', fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
          재고 입출고
        </h1>

        {/* Transaction Form */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            padding: '24px',
            marginBottom: '28px',
            maxWidth: '560px',
          }}
        >
          <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: 600, marginBottom: '20px' }}>
            트랜잭션 등록
          </h2>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '14px',
                  marginBottom: '6px',
                }}
              >
                이벤트 타입
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  backgroundColor: '#0d1829',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="STOCK_IN">STOCK_IN (입고)</option>
                <option value="STOCK_OUT">STOCK_OUT (출고)</option>
                <option value="STOCK_ADJUST">STOCK_ADJUST (조정)</option>
              </select>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '14px',
                  marginBottom: '6px',
                }}
              >
                아이템 ID
              </label>
              <input
                type="text"
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                required
                placeholder="예: ITEM_001"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  backgroundColor: '#0d1829',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label
                style={{
                  display: 'block',
                  color: '#94a3b8',
                  fontSize: '14px',
                  marginBottom: '6px',
                }}
              >
                수량
              </label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                min="1"
                placeholder="0"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  backgroundColor: '#0d1829',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            {formError && (
              <div
                style={{
                  backgroundColor: '#ef444420',
                  border: '1px solid #ef4444',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#ef4444',
                  fontSize: '14px',
                  marginBottom: '16px',
                }}
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '12px 28px',
                backgroundColor: submitting ? '#4f52b0' : '#6366f1',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 600,
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? '처리 중...' : '등록'}
            </button>
          </form>
        </div>

        {/* Results */}
        {results.length > 0 && (
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '10px',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e3050' }}>
              <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                트랜잭션 결과 (세션 중)
              </h2>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  <th
                    style={{
                      padding: '12px 20px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                      textTransform: 'uppercase',
                    }}
                  >
                    타입
                  </th>
                  <th
                    style={{
                      padding: '12px 20px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                      textTransform: 'uppercase',
                    }}
                  >
                    아이템 ID
                  </th>
                  <th
                    style={{
                      padding: '12px 20px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'right',
                      textTransform: 'uppercase',
                    }}
                  >
                    수량
                  </th>
                  <th
                    style={{
                      padding: '12px 20px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'left',
                      textTransform: 'uppercase',
                    }}
                  >
                    시간
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, idx) => {
                  const c = eventTypeColor(r.event_type || '');
                  return (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: idx < results.length - 1 ? '1px solid #1e3050' : 'none',
                      }}
                    >
                      <td style={{ padding: '14px 20px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 10px',
                            backgroundColor: c.bg,
                            color: c.color,
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: 600,
                            border: `1px solid ${c.border}`,
                          }}
                        >
                          {eventTypeLabel(r.event_type || '')}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>
                        {r.item_id}
                      </td>
                      <td
                        style={{
                          padding: '14px 20px',
                          color: '#e2e8f0',
                          fontSize: '14px',
                          textAlign: 'right',
                          fontWeight: 600,
                        }}
                      >
                        {r.quantity}
                      </td>
                      <td style={{ padding: '14px 20px', color: '#94a3b8', fontSize: '13px' }}>
                        {r.timestamp ? new Date(r.timestamp).toLocaleString('ko-KR') : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
