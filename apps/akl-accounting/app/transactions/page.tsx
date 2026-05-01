'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  category: string;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  income: '수입',
  expense: '지출',
  refund: '환불',
};

const TYPE_COLORS: Record<string, string> = {
  income: '#4ade80',
  expense: '#ef4444',
  refund: '#f59e0b',
};

export default function TransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form state
  const [type, setType] = useState('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchTransactions = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    try {
      const res = await fetch('/api/accounting/transactions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('거래 목록 로드 실패');
      const data = await res.json();
      setTransactions(Array.isArray(data) ? data : (data.transactions ?? []));
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    fetchTransactions();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const token = getToken();
    if (!token) { router.replace('/login'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounting/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          description,
          category,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '거래 등록 실패');
      }

      setAmount('');
      setDescription('');
      setCategory('');
      setType('income');
      await fetchTransactions();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 14px',
    backgroundColor: '#0d1829',
    border: '1px solid #1e3050',
    borderRadius: '8px',
    color: '#e2e8f0',
    fontSize: '14px',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0', marginBottom: '24px' }}>
          거래
        </h2>

        {/* 거래 등록 폼 */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '28px',
          }}
        >
          <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#e2e8f0', marginBottom: '16px' }}>
            거래 등록
          </h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>유형</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={inputStyle}
                >
                  <option value="income">수입</option>
                  <option value="expense">지출</option>
                  <option value="refund">환불</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>금액</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  min="0"
                  style={inputStyle}
                  placeholder="0"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>설명</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={inputStyle}
                  placeholder="거래 설명"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: '#94a3b8', marginBottom: '6px' }}>카테고리</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={inputStyle}
                  placeholder="카테고리"
                />
              </div>
            </div>

            {formError && (
              <div style={{ marginBottom: '12px', padding: '10px 14px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', color: '#f87171', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '10px 24px',
                backgroundColor: submitting ? '#4b4e85' : '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? '등록 중...' : '등록'}
            </button>
          </form>
        </div>

        {/* 거래 목록 */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e3050' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#e2e8f0' }}>거래 목록</h3>
          </div>

          {loading ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>불러오는 중...</p>
          ) : error ? (
            <p style={{ padding: '20px', color: '#ef4444' }}>{error}</p>
          ) : transactions.length === 0 ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>거래 내역이 없습니다.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0d1829' }}>
                  {['유형', '금액', '설명', '카테고리', '날짜'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        color: '#94a3b8',
                        fontWeight: '600',
                        borderBottom: '1px solid #1e3050',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.id} style={{ borderBottom: '1px solid #1e3050' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: (TYPE_COLORS as any)[tx.type] ?? '#e2e8f0',
                          backgroundColor: `${TYPE_COLORS[tx.type]}20`,
                        }}
                      >
                        {TYPE_LABELS[tx.type] ?? tx.type}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: (TYPE_COLORS as any)[tx.type] ?? '#e2e8f0', fontWeight: '600' }}>
                      ₩{tx.amount?.toLocaleString('ko-KR')}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>{tx.description ?? '-'}</td>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '13px' }}>{tx.category ?? '-'}</td>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '13px' }}>
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('ko-KR') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
