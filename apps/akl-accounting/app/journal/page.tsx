'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function JournalPage() {
  const router = useRouter();
  const [transactionId, setTransactionId] = useState('');
  const [debitCode, setDebitCode] = useState('');
  const [creditCode, setCreditCode] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const token = getToken();
    if (!token) { router.replace('/login'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/accounting/journal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          transactionId,
          debitCode,
          creditCode,
          amount: Number(amount),
          description,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '분개 등록 실패');
      }

      setSuccess('분개가 등록되었습니다.');
      setTransactionId('');
      setDebitCode('');
      setCreditCode('');
      setAmount('');
      setDescription('');
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생');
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

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '13px',
    color: '#94a3b8',
    marginBottom: '6px',
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0', marginBottom: '24px' }}>
          분개 등록
        </h2>

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: '28px',
            maxWidth: '600px',
          }}
        >
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>거래 ID</label>
              <input
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                required
                style={inputStyle}
                placeholder="거래 ID 입력"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={labelStyle}>차변 계정 코드</label>
                <input
                  type="text"
                  value={debitCode}
                  onChange={(e) => setDebitCode(e.target.value)}
                  required
                  style={inputStyle}
                  placeholder="예: 1001"
                />
              </div>
              <div>
                <label style={labelStyle}>대변 계정 코드</label>
                <input
                  type="text"
                  value={creditCode}
                  onChange={(e) => setCreditCode(e.target.value)}
                  required
                  style={inputStyle}
                  placeholder="예: 4001"
                />
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>금액</label>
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

            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>설명</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={inputStyle}
                placeholder="분개 설명"
              />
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

            {success && (
              <div
                style={{
                  marginBottom: '16px',
                  padding: '10px 14px',
                  backgroundColor: 'rgba(74,222,128,0.1)',
                  border: '1px solid rgba(74,222,128,0.3)',
                  borderRadius: '8px',
                  color: '#4ade80',
                  fontSize: '13px',
                }}
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '10px 28px',
                backgroundColor: submitting ? '#4b4e85' : '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? '등록 중...' : '분개 등록'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
