'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Account {
  code: string;
  name: string;
  type: string;
}

export default function AccountsPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }

    const fetchAccounts = async () => {
      try {
        const session = JSON.parse(raw);
        const res = await fetch('/api/accounting/accounts', {
          headers: { Authorization: `Bearer ${session.token}` },
        });
        if (!res.ok) throw new Error('계정 목록 로드 실패');
        const data = await res.json();
        setAccounts(Array.isArray(data) ? data : (data.accounts ?? []));
      } catch (e) {
        setError(e instanceof Error ? e.message : '오류 발생');
      } finally {
        setLoading(false);
      }
    };

    fetchAccounts();
  }, [router]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#e2e8f0', marginBottom: '24px' }}>
          계정
        </h2>

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>불러오는 중...</p>
          ) : error ? (
            <p style={{ padding: '20px', color: '#ef4444' }}>{error}</p>
          ) : accounts.length === 0 ? (
            <p style={{ padding: '20px', color: '#94a3b8' }}>계정이 없습니다.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#0d1829' }}>
                  {['코드', '계정명', '유형'].map((h) => (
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
                {accounts.map((acc, idx) => (
                  <tr key={acc.code ?? idx} style={{ borderBottom: '1px solid #1e3050' }}>
                    <td style={{ padding: '12px 16px', color: '#6366f1', fontFamily: 'monospace', fontSize: '14px' }}>
                      {acc.code}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', fontSize: '14px' }}>
                      {acc.name}
                    </td>
                    <td style={{ padding: '12px 16px', color: '#94a3b8', fontSize: '13px' }}>
                      {acc.type}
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
