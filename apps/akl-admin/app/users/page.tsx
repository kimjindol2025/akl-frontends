'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
}

const ROLES = ['user', 'admin', 'manager'];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const getHeaders = () => {
    const raw = localStorage.getItem('akl_session');
    const token = raw ? JSON.parse(raw)?.token : '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetch('/api/admin/users', { headers: getHeaders() })
      .then((r) => r.json())
      .then((d) => setUsers(Array.isArray(d) ? d : d.users ?? []))
      .catch(() => setError('유저 목록 로드 실패'));
  }, []);

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdating(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
      } else {
        const d = await res.json();
        alert(d.message || '역할 변경 실패');
      }
    } catch {
      alert('네트워크 오류');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <AuthGuard>
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        minHeight: '100vh',
        backgroundColor: '#0d1829',
      }}>
        <Sidebar />
        <main style={{
          flex: 1,
          padding: isMobile ? '16px' : '32px',
          overflowY: 'auto',
        }}>
          <h1
            style={{
              margin: '0 0 20px 0',
              fontSize: isMobile ? '18px' : '22px',
              fontWeight: '700',
              color: '#e2e8f0',
            }}
          >
            유저 관리
          </h1>

          {error ? (
            <div style={{ color: '#f87171', fontSize: '14px' }}>{error}</div>
          ) : users.length === 0 ? (
            <div style={{
              padding: '20px',
              color: '#94a3b8',
              fontSize: '14px',
              textAlign: 'center',
              backgroundColor: '#162035',
              borderRadius: '10px',
              border: '1px solid #1e3050',
            }}>
              데이터 없음
            </div>
          ) : isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {users.map((user) => (
                <div
                  key={user.id}
                  style={{
                    backgroundColor: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '12px 16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0' }}>
                      {user.name}
                    </div>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '16px',
                        fontSize: '11px',
                        fontWeight: '600',
                        backgroundColor:
                          user.status === 'active'
                            ? 'rgba(34, 197, 94, 0.15)'
                            : 'rgba(239, 68, 68, 0.15)',
                        color:
                          user.status === 'active' ? '#4ade80' : '#f87171',
                        border:
                          user.status === 'active'
                            ? '1px solid rgba(34, 197, 94, 0.3)'
                            : '1px solid rgba(239, 68, 68, 0.3)',
                      }}
                    >
                      {user.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '8px', wordBreak: 'break-all' }}>
                    {user.email}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>역할:</span>
                    <select
                      value={user.role}
                      disabled={updating === user.id}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        backgroundColor: '#0d1829',
                        border: '1px solid #1e3050',
                        borderRadius: '6px',
                        color: '#e2e8f0',
                        fontSize: '12px',
                        cursor: updating === user.id ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                backgroundColor: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '10px',
                overflow: 'hidden',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e3050' }}>
                    {['이메일', '이름', '역할', '상태', '역할 변경'].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: '12px 20px',
                          textAlign: 'left',
                          fontSize: '12px',
                          color: '#94a3b8',
                          fontWeight: '600',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, i) => (
                    <tr
                      key={user.id}
                      style={{
                        borderBottom:
                          i < users.length - 1 ? '1px solid #1e3050' : 'none',
                      }}
                    >
                      <td
                        style={{
                          padding: '14px 20px',
                          fontSize: '14px',
                          color: '#e2e8f0',
                        }}
                      >
                        {user.email}
                      </td>
                      <td
                        style={{
                          padding: '14px 20px',
                          fontSize: '14px',
                          color: '#e2e8f0',
                        }}
                      >
                        {user.name}
                      </td>
                      <td
                        style={{
                          padding: '14px 20px',
                          fontSize: '13px',
                          color: '#94a3b8',
                        }}
                      >
                        {user.role}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 10px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '600',
                            backgroundColor:
                              user.status === 'active'
                                ? 'rgba(34, 197, 94, 0.15)'
                                : 'rgba(239, 68, 68, 0.15)',
                            color:
                              user.status === 'active' ? '#4ade80' : '#f87171',
                            border:
                              user.status === 'active'
                                ? '1px solid rgba(34, 197, 94, 0.3)'
                                : '1px solid rgba(239, 68, 68, 0.3)',
                          }}
                        >
                          {user.status}
                        </span>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <select
                          value={user.role}
                          disabled={updating === user.id}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#0d1829',
                            border: '1px solid #1e3050',
                            borderRadius: '6px',
                            color: '#e2e8f0',
                            fontSize: '13px',
                            cursor: updating === user.id ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
