'use client';

import { useEffect, useState, useCallback } from 'react';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface AuditLog {
  id?: string;
  auditId?: string;
  actorId?: string;
  action?: string;
  resource?: string;
  service?: string;
  detail?: string;
  createdAt?: string;
}

interface AuditStats {
  total?: number;
  byService?: Record<string, number>;
}

function getToken(): string {
  if (typeof window === 'undefined') return '';
  try { return JSON.parse(localStorage.getItem('akl_session') || '{}')?.token ?? ''; }
  catch { return ''; }
}

function formatDate(s?: string): string {
  if (!s) return '-';
  try {
    return new Date(s).toLocaleString('ko-KR', {
      month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  } catch { return s; }
}

const ACTION_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  delete:  { bg: 'rgba(239,68,68,0.12)',  color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  remove:  { bg: 'rgba(239,68,68,0.12)',  color: '#f87171', border: 'rgba(239,68,68,0.3)' },
  create:  { bg: 'rgba(74,222,128,0.12)', color: '#4ade80', border: 'rgba(74,222,128,0.3)' },
  add:     { bg: 'rgba(74,222,128,0.12)', color: '#4ade80', border: 'rgba(74,222,128,0.3)' },
  update:  { bg: 'rgba(250,204,21,0.12)', color: '#facc15', border: 'rgba(250,204,21,0.3)' },
  edit:    { bg: 'rgba(250,204,21,0.12)', color: '#facc15', border: 'rgba(250,204,21,0.3)' },
  login:   { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: 'rgba(96,165,250,0.3)' },
  auth:    { bg: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: 'rgba(96,165,250,0.3)' },
};

function ActionBadge({ action }: { action?: string }) {
  const lower = (action ?? '').toLowerCase();
  const key = Object.keys(ACTION_STYLE).find(k => lower.includes(k));
  const s = key ? ACTION_STYLE[key] : { bg: 'rgba(99,102,241,0.12)', color: '#818cf8', border: 'rgba(99,102,241,0.3)' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 8px', borderRadius: '20px',
      fontSize: '11px', fontWeight: '600', whiteSpace: 'nowrap',
      backgroundColor: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>
      {action ?? '-'}
    </span>
  );
}

export default function LogsPage() {
  const [logs, setLogs]       = useState<AuditLog[]>([]);
  const [stats, setStats]     = useState<AuditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // 필터
  const [search, setSearch]         = useState('');
  const [filterService, setFilterService] = useState('');
  const [filterAction, setFilterAction]   = useState('');
  const [filterResource, setFilterResource] = useState('');

  // URL ?service= 파라미터로 초기 필터 설정
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const svc = q.get('service');
    if (svc) setFilterService(svc);
  }, []);

  const fetchData = useCallback(() => {
    const headers = { Authorization: `Bearer ${getToken()}` };
    Promise.all([
      fetch('/api/audit/logs', { headers }).then(r => r.json()),
      fetch('/api/audit/stats', { headers }).then(r => r.json()),
    ]).then(([ld, sd]) => {
      // 응답 구조: { success: true, data: [...] }
      setLogs(Array.isArray(ld.data) ? ld.data : []);
      setStats(sd.data ?? null);
      setLastRefresh(new Date());
      setLoading(false);
      setError('');
    }).catch(() => {
      setError('데이터 로드 실패');
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    fetchData();
    const t = setInterval(fetchData, 10000);
    return () => clearInterval(t);
  }, [fetchData]);

  // 클라이언트 필터링
  const filtered = logs.filter(log => {
    if (filterService && (log.service ?? 'unknown') !== filterService) return false;
    if (filterAction) {
      const a = (log.action ?? '').toLowerCase();
      if (filterAction === 'create'  && !a.includes('create') && !a.includes('add'))    return false;
      if (filterAction === 'update'  && !a.includes('update') && !a.includes('edit'))   return false;
      if (filterAction === 'delete'  && !a.includes('delete') && !a.includes('remove')) return false;
      if (filterAction === 'login'   && !a.includes('login')  && !a.includes('auth'))   return false;
      if (filterAction === 'other'   && ['create','add','update','edit','delete','remove','login','auth'].some(k => a.includes(k))) return false;
    }
    if (filterResource) {
      const r = (log.resource ?? '').toLowerCase();
      if (filterResource === 'login'    && !r.includes('login'))    return false;
      if (filterResource === 'logout'   && !r.includes('logout'))   return false;
      if (filterResource === 'register' && !r.includes('register')) return false;
    }
    if (search) {
      const q = search.toLowerCase();
      return (
        (log.actorId ?? '').toLowerCase().includes(q) ||
        (log.action  ?? '').toLowerCase().includes(q) ||
        (log.resource ?? '').toLowerCase().includes(q) ||
        (log.detail  ?? '').toLowerCase().includes(q) ||
        (log.service ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const services = Array.from(new Set(logs.map(l => l.service ?? 'unknown'))).sort();

  return (
    <AuthGuard>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '28px 32px', overflow: 'auto' }}>

          {/* 헤더 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#e2e8f0' }}>감사 로그</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {lastRefresh && (
                <span style={{ fontSize: '11px', color: '#475569' }}>
                  {lastRefresh.toLocaleTimeString('ko-KR')} 갱신
                </span>
              )}
              <button onClick={fetchData} style={{
                padding: '5px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
                backgroundColor: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8',
              }}>새로고침</button>
            </div>
          </div>
          <p style={{ margin: '0 0 20px 0', fontSize: '12px', color: '#475569' }}>관리자 전용 · 10초 자동 갱신</p>

          {error && (
            <div style={{
              marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', fontSize: '13px',
              backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171',
            }}>{error}</div>
          )}

          {/* 통계 카드 */}
          {stats && (
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <div style={{
                backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '10px',
                padding: '14px 20px', minWidth: '120px',
              }}>
                <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>전체</div>
                <div style={{ fontSize: '26px', fontWeight: '700', color: '#6366f1' }}>
                  {(stats.total ?? logs.length).toLocaleString()}
                </div>
              </div>
              {stats.byService && Object.entries(stats.byService)
                .sort(([, a], [, b]) => b - a)
                .map(([svc, cnt]) => (
                  <div key={svc} style={{
                    backgroundColor: '#162035', border: `1px solid ${filterService === svc ? '#6366f1' : '#1e3050'}`,
                    borderRadius: '10px', padding: '14px 20px', minWidth: '120px', cursor: 'pointer',
                  }} onClick={() => setFilterService(prev => prev === svc ? '' : svc)}>
                    <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '3px' }}>{svc}</div>
                    <div style={{ fontSize: '26px', fontWeight: '700', color: filterService === svc ? '#6366f1' : '#94a3b8' }}>
                      {cnt.toLocaleString()}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* 필터 바 */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="행위자 / 리소스 / 상세 검색..."
              style={{
                flex: 1, minWidth: '200px', padding: '7px 12px', borderRadius: '8px', fontSize: '13px',
                backgroundColor: '#162035', border: '1px solid #1e3050', color: '#e2e8f0', outline: 'none',
              }}
            />
            <select
              value={filterService}
              onChange={e => setFilterService(e.target.value)}
              style={{
                padding: '7px 12px', borderRadius: '8px', fontSize: '13px',
                backgroundColor: '#162035', border: '1px solid #1e3050', color: '#94a3b8', outline: 'none',
              }}
            >
              <option value="">전체 서비스</option>
              {services.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={filterAction}
              onChange={e => setFilterAction(e.target.value)}
              style={{
                padding: '7px 12px', borderRadius: '8px', fontSize: '13px',
                backgroundColor: '#162035', border: '1px solid #1e3050', color: '#94a3b8', outline: 'none',
              }}
            >
              <option value="">전체 액션</option>
              <option value="create">생성</option>
              <option value="update">수정</option>
              <option value="delete">삭제</option>
              <option value="login">인증</option>
              <option value="other">기타</option>
            </select>
            <select
              value={filterResource}
              onChange={e => setFilterResource(e.target.value)}
              style={{
                padding: '7px 12px', borderRadius: '8px', fontSize: '13px',
                backgroundColor: '#162035', border: '1px solid #1e3050', color: '#94a3b8', outline: 'none',
              }}
            >
              <option value="">전체 인증유형</option>
              <option value="login">로그인</option>
              <option value="logout">로그아웃</option>
              <option value="register">회원가입</option>
            </select>
            {(search || filterService || filterAction || filterResource) && (
              <button
                onClick={() => { setSearch(''); setFilterService(''); setFilterAction(''); setFilterResource(''); }}
                style={{
                  padding: '7px 12px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer',
                  backgroundColor: 'transparent', border: '1px solid #1e3050', color: '#475569',
                }}
              >초기화</button>
            )}
          </div>

          {/* 테이블 */}
          {loading ? (
            <div style={{ color: '#475569', fontSize: '13px' }}>로딩 중...</div>
          ) : (
            <div style={{ backgroundColor: '#162035', border: '1px solid #1e3050', borderRadius: '12px', overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1e3050' }}>
                      {[
                        { key: 'actorId',   label: '행위자' },
                        { key: 'action',    label: '액션' },
                        { key: 'service',   label: '서비스' },
                        { key: 'resource',  label: '리소스' },
                        { key: 'detail',    label: '상세' },
                        { key: 'createdAt', label: '시간' },
                      ].map(col => (
                        <th key={col.key} style={{
                          padding: '10px 14px', textAlign: 'left', fontWeight: '600',
                          fontSize: '11px', color: '#64748b', textTransform: 'uppercase',
                          letterSpacing: '0.05em', whiteSpace: 'nowrap',
                        }}>{col.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#475569', fontSize: '13px' }}>
                          {logs.length === 0 ? '감사 로그가 없습니다' : '검색 결과가 없습니다'}
                        </td>
                      </tr>
                    ) : filtered.map((log, idx) => (
                      <tr key={log.id ?? idx} style={{ borderBottom: '1px solid #0d1829' }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#1a2840')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = '')}>
                        <td style={{ padding: '10px 14px', color: '#94a3b8', whiteSpace: 'nowrap', fontFamily: 'monospace', fontSize: '12px' }}>
                          {log.actorId ?? '-'}
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          <ActionBadge action={log.action} />
                        </td>
                        <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}>
                          <span style={{ fontSize: '11px', color: '#6366f1', backgroundColor: 'rgba(99,102,241,0.1)', padding: '2px 7px', borderRadius: '4px' }}>
                            {log.service ?? 'unknown'}
                          </span>
                        </td>
                        <td style={{ padding: '10px 14px', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {log.resource ?? '-'}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#64748b', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {log.detail ?? '-'}
                        </td>
                        <td style={{ padding: '10px 14px', color: '#475569', whiteSpace: 'nowrap', fontSize: '12px' }}>
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: '10px 14px', borderTop: '1px solid #1e3050', fontSize: '12px', color: '#475569', display: 'flex', justifyContent: 'space-between' }}>
                <span>
                  {filtered.length !== logs.length
                    ? `${filtered.length.toLocaleString()}건 필터됨 / 전체 ${logs.length.toLocaleString()}건`
                    : `전체 ${logs.length.toLocaleString()}건`}
                </span>
                {logs.length >= 200 && (
                  <span style={{ color: '#f59e0b' }}>최근 200건만 표시</span>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}
