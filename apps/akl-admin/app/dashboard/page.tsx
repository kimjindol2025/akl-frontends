'use client';

import { useEffect, useState } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Stats {
  users?: number;
  deals?: number;
  quotes?: number;
  tickets?: number;
}

interface ServiceStatus {
  name: string;
  status: 'up' | 'down' | string;
  url?: string;
}

function StatCard({ label, value, isMobile }: { label: string; value: number | undefined; isMobile: boolean }) {
  return (
    <div
      style={{
        backgroundColor: '#162035',
        border: '1px solid #1e3050',
        borderRadius: '10px',
        padding: isMobile ? '16px' : '20px 24px',
        flex: isMobile ? '1 1 calc(50% - 8px)' : '1',
        minWidth: isMobile ? '0' : '140px',
      }}
    >
      <div style={{ fontSize: isMobile ? '11px' : '13px', color: '#94a3b8', marginBottom: '8px' }}>
        {label}
      </div>
      <div style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '700', color: '#e2e8f0' }}>
        {value ?? '-'}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isUp = status === 'up';
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 10px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: '600',
        backgroundColor: isUp ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
        color: isUp ? '#4ade80' : '#f87171',
        border: isUp ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
      }}
    >
      {isUp ? 'UP' : 'DOWN'}
    </span>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [statsError, setStatsError] = useState('');
  const [servicesError, setServicesError] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    const token = raw ? JSON.parse(raw)?.token : '';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    fetch('/api/admin/stats', { headers })
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => setStatsError('통계 로드 실패'));

    fetch('/api/admin/services', { headers })
      .then((r) => r.json())
      .then((d) => setServices(Array.isArray(d) ? d : d.services ?? []))
      .catch(() => setServicesError('서비스 상태 로드 실패'));
  }, []);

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
            대시보드
          </h1>

          {/* Stats */}
          <section style={{ marginBottom: '24px' }}>
            <h2
              style={{
                margin: '0 0 12px 0',
                fontSize: isMobile ? '12px' : '14px',
                fontWeight: '600',
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              전체 현황
            </h2>
            {statsError ? (
              <div style={{ color: '#f87171', fontSize: '14px' }}>{statsError}</div>
            ) : (
              <div style={{ display: 'flex', gap: isMobile ? '8px' : '16px', flexWrap: 'wrap' }}>
                <StatCard label="유저" value={stats?.users} isMobile={isMobile} />
                <StatCard label="딜" value={stats?.deals} isMobile={isMobile} />
                <StatCard label="견적" value={stats?.quotes} isMobile={isMobile} />
                <StatCard label="티켓" value={stats?.tickets} isMobile={isMobile} />
              </div>
            )}
          </section>

          {/* Services */}
          <section>
            <h2
              style={{
                margin: '0 0 12px 0',
                fontSize: isMobile ? '12px' : '14px',
                fontWeight: '600',
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              서비스 상태
            </h2>
            {servicesError ? (
              <div style={{ color: '#f87171', fontSize: '14px' }}>{servicesError}</div>
            ) : (
              <div>
                {services.length === 0 ? (
                  <div style={{
                    padding: '20px',
                    color: '#94a3b8',
                    fontSize: '14px',
                    backgroundColor: '#162035',
                    borderRadius: '10px',
                    border: '1px solid #1e3050',
                  }}>
                    데이터 없음
                  </div>
                ) : isMobile ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {services.map((svc, i) => (
                      <div
                        key={i}
                        style={{
                          backgroundColor: '#162035',
                          border: '1px solid #1e3050',
                          borderRadius: '8px',
                          padding: '12px 16px',
                        }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0', marginBottom: '6px' }}>
                          {svc.name}
                        </div>
                        {svc.url && (
                          <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '6px', wordBreak: 'break-all' }}>
                            {svc.url}
                          </div>
                        )}
                        <StatusBadge status={svc.status} />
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
                          <th
                            style={{
                              padding: '12px 20px',
                              textAlign: 'left',
                              fontSize: '12px',
                              color: '#94a3b8',
                              fontWeight: '600',
                            }}
                          >
                            서비스명
                          </th>
                          <th
                            style={{
                              padding: '12px 20px',
                              textAlign: 'left',
                              fontSize: '12px',
                              color: '#94a3b8',
                              fontWeight: '600',
                            }}
                          >
                            URL
                          </th>
                          <th
                            style={{
                              padding: '12px 20px',
                              textAlign: 'left',
                              fontSize: '12px',
                              color: '#94a3b8',
                              fontWeight: '600',
                            }}
                          >
                            상태
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map((svc, i) => (
                          <tr
                            key={i}
                            style={{
                              borderBottom:
                                i < services.length - 1 ? '1px solid #1e3050' : 'none',
                            }}
                          >
                            <td
                              style={{
                                padding: '14px 20px',
                                fontSize: '14px',
                                color: '#e2e8f0',
                              }}
                            >
                              {svc.name}
                            </td>
                            <td
                              style={{
                                padding: '14px 20px',
                                fontSize: '13px',
                                color: '#94a3b8',
                              }}
                            >
                              {svc.url ?? '-'}
                            </td>
                            <td style={{ padding: '14px 20px' }}>
                              <StatusBadge status={svc.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </AuthGuard>
  );
}
