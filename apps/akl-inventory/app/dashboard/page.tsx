'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface InventoryItem {
  item_id: string;
  stock: number;
}

interface LowStockItem {
  item_id: string;
  stock: number;
  threshold?: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  useEffect(() => {
    if (!token) return;
    fetchData();
  }, [token]);

  async function fetchData() {
    setLoading(true);
    setError('');
    try {
      const [itemsRes, lowRes] = await Promise.all([
        fetch('/api/inventory/items', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/inventory/low-stock', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (itemsRes.status === 401) {
        localStorage.removeItem('akl_session');
        router.replace('/login');
        return;
      }

      const itemsData = await itemsRes.json();
      setItems(Array.isArray(itemsData) ? itemsData : itemsData.items || []);

      if (lowRes.ok) {
        const lowData = await lowRes.json();
        setLowStock(Array.isArray(lowData) ? lowData : lowData.items || []);
      }
    } catch {
      setError('데이터를 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('akl_session');
    router.replace('/login');
  }

  const lowStockIds = new Set(lowStock.map((i) => i.item_id));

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
              backgroundColor: '#6366f120',
              color: '#6366f1',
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
              color: '#94a3b8',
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
          재고 현황
        </h1>

        {/* Low stock summary */}
        {lowStock.length > 0 && (
          <div
            style={{
              backgroundColor: '#ef444415',
              border: '1px solid #ef4444',
              borderRadius: '10px',
              padding: '16px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span style={{ fontSize: '20px' }}>⚠️</span>
            <div>
              <div style={{ color: '#ef4444', fontWeight: 600, fontSize: '14px' }}>
                재고 부족 알림
              </div>
              <div style={{ color: '#94a3b8', fontSize: '13px', marginTop: '2px' }}>
                {lowStock.length}개 아이템의 재고가 부족합니다.
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              backgroundColor: '#ef444420',
              border: '1px solid #ef4444',
              borderRadius: '8px',
              padding: '12px 16px',
              color: '#ef4444',
              fontSize: '14px',
              marginBottom: '20px',
            }}
          >
            {error}
          </div>
        )}

        {/* Items table */}
        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '10px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #1e3050',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: 600, margin: 0 }}>
              전체 아이템
            </h2>
            <span style={{ color: '#94a3b8', fontSize: '13px' }}>
              총 {items.length}개
            </span>
          </div>

          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
              불러오는 중...
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
              아이템이 없습니다.
            </div>
          ) : (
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
                    재고
                  </th>
                  <th
                    style={{
                      padding: '12px 20px',
                      color: '#94a3b8',
                      fontSize: '12px',
                      fontWeight: 600,
                      textAlign: 'center',
                      textTransform: 'uppercase',
                    }}
                  >
                    상태
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => {
                  const isLow = lowStockIds.has(item.item_id);
                  return (
                    <tr
                      key={item.item_id}
                      style={{
                        borderBottom: idx < items.length - 1 ? '1px solid #1e3050' : 'none',
                        backgroundColor: isLow ? '#ef444408' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '14px 20px', color: '#e2e8f0', fontSize: '14px' }}>
                        {item.item_id}
                      </td>
                      <td
                        style={{
                          padding: '14px 20px',
                          color: isLow ? '#ef4444' : '#4ade80',
                          fontSize: '14px',
                          fontWeight: 600,
                          textAlign: 'right',
                        }}
                      >
                        {item.stock}
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                        {isLow ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 10px',
                              backgroundColor: '#ef444420',
                              color: '#ef4444',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: 600,
                              border: '1px solid #ef4444',
                            }}
                          >
                            재고 부족
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 10px',
                              backgroundColor: '#4ade8020',
                              color: '#4ade80',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: 600,
                              border: '1px solid #4ade80',
                            }}
                          >
                            정상
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
