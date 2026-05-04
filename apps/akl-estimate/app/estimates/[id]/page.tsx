'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface EstimateItem {
  name: string;
  qty: number;
  unitPrice: number;
  subtotal?: number;
}

interface Estimate {
  id: string;
  title: string;
  customerId?: string;
  status: string;
  items: EstimateItem[];
  subtotal?: number;
  tax?: number;
  total?: number;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  draft: '초안',
  sent: '발송됨',
  accepted: '수락됨',
  rejected: '거절됨',
};

const STATUS_COLORS: Record<string, string> = {
  draft: '#94a3b8',
  sent: '#6366f1',
  accepted: '#4ade80',
  rejected: '#ef4444',
};

// 현재 상태에서 전환 가능한 다음 상태들
const STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ['sent'],
  sent: ['accepted', 'rejected'],
  accepted: [],
  rejected: [],
};

export default function EstimateDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [isMobile, setIsMobile] = useState(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchEstimate = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }

    try {
      const res = await fetch(`/api/estimate/estimates/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('견적 로드 실패');
      const data = await res.json();
      setEstimate(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    fetchEstimate();
  }, [id, router]);

  const handleStatusChange = async (newStatus: string) => {
    setStatusError('');
    const token = getToken();
    if (!token) { router.replace('/login'); return; }

    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/estimate/estimates/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || '상태 변경 실패');
      }

      await fetchEstimate();
    } catch (e) {
      setStatusError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setStatusUpdating(false);
    }
  };

  const computedSubtotal = estimate?.subtotal
    ?? (estimate?.items?.reduce((sum, item) => sum + (item.subtotal ?? item.qty * item.unitPrice), 0) ?? 0);
  const computedTax = estimate?.tax ?? Math.round(computedSubtotal * 0.1);
  const computedTotal = estimate?.total ?? (computedSubtotal + computedTax);

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: isMobile ? '16px' : '32px' }}>
          <p style={{ color: '#94a3b8' }}>불러오는 중...</p>
        </main>
      </div>
    );
  }

  if (error || !estimate) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: isMobile ? '16px' : '32px' }}>
          <p style={{ color: '#ef4444' }}>{error || '견적을 찾을 수 없습니다.'}</p>
        </main>
      </div>
    );
  }

  const nextStatuses = STATUS_TRANSITIONS[estimate.status] ?? [];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: isMobile ? '16px' : '32px', overflow: 'auto' }}>
        {/* 헤더 */}
        <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'flex-start', justifyContent: 'space-between', marginBottom: '24px', gap: isMobile ? '12px' : '0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => router.push('/estimates')}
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
            <div>
              <h2 style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: '700', color: '#e2e8f0' }}>{estimate.title}</h2>
              <p style={{ fontSize: '13px', color: '#94a3b8', marginTop: '4px' }}>
                생성일: {estimate.createdAt ? new Date(estimate.createdAt).toLocaleDateString('ko-KR') : '-'}
                {estimate.customerId && ` | 고객 ID: ${estimate.customerId}`}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '600',
                color: (STATUS_COLORS as any)[estimate.status] ?? '#94a3b8',
                backgroundColor: `${STATUS_COLORS[estimate.status]}20`,
                border: `1px solid ${STATUS_COLORS[estimate.status]}40`,
              }}
            >
              {STATUS_LABELS[estimate.status] ?? estimate.status}
            </span>
          </div>
        </div>

        {/* 상태 변경 버튼 */}
        {nextStatuses.length > 0 && (
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '10px',
              padding: '16px 20px',
              marginBottom: '20px',
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              alignItems: isMobile ? 'stretch' : 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '13px', color: '#94a3b8', flexShrink: 0 }}>상태 변경:</span>
            {nextStatuses.map((status) => (
              <button
                key={status}
                onClick={() => handleStatusChange(status)}
                disabled={statusUpdating}
                style={{
                  padding: '7px 16px',
                  backgroundColor: statusUpdating ? '#162035' : `${STATUS_COLORS[status]}20`,
                  border: `1px solid ${STATUS_COLORS[status]}60`,
                  borderRadius: '6px',
                  color: STATUS_COLORS[status],
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: statusUpdating ? 'not-allowed' : 'pointer',
                  flex: isMobile ? 1 : 'auto',
                }}
              >
                {STATUS_LABELS[status] ?? status}으로 변경
              </button>
            ))}
            {statusError && (
              <span style={{ fontSize: '13px', color: '#ef4444' }}>{statusError}</span>
            )}
          </div>
        )}

        {/* 항목 테이블 */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
            marginBottom: '20px',
          }}
        >
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e3050' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '600', color: '#e2e8f0' }}>항목</h3>
          </div>
          {estimate.items?.length === 0 ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>항목이 없습니다.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0d1829' }}>
                  {['품목명', '수량', '단가', '소계'].map((h) => (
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
                {estimate.items.map((item, idx) => {
                  const rowSubtotal = item.subtotal ?? item.qty * item.unitPrice;
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #1e3050' }}>
                      <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>{item.name}</td>
                      <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '14px' }}>{item.qty}</td>
                      <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '14px' }}>
                        ₩{item.unitPrice?.toLocaleString('ko-KR')}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#e2e8f0', fontWeight: '600', fontSize: '14px' }}>
                        ₩{rowSubtotal.toLocaleString('ko-KR')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 금액 합계 */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            padding: isMobile ? '16px 20px' : '20px 24px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', gap: isMobile ? '24px' : '48px', width: '100%', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '14px', color: '#94a3b8' }}>소계</span>
              <span style={{ fontSize: '14px', color: '#e2e8f0', minWidth: isMobile ? '100px' : '120px', textAlign: 'right' }}>
                ₩{computedSubtotal.toLocaleString('ko-KR')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: isMobile ? '24px' : '48px', width: '100%', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '14px', color: '#94a3b8' }}>세금 (10%)</span>
              <span style={{ fontSize: '14px', color: '#e2e8f0', minWidth: isMobile ? '100px' : '120px', textAlign: 'right' }}>
                ₩{computedTax.toLocaleString('ko-KR')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: isMobile ? '24px' : '48px', borderTop: '1px solid #1e3050', paddingTop: '10px', width: '100%', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '15px', fontWeight: '700', color: '#e2e8f0' }}>합계</span>
              <span style={{ fontSize: isMobile ? '18px' : '20px', fontWeight: '700', color: '#6366f1', minWidth: isMobile ? '100px' : '120px', textAlign: 'right' }}>
                ₩{computedTotal.toLocaleString('ko-KR')}
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
