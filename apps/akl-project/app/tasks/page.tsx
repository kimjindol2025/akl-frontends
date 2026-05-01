'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Task {
  id: string | number;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  projectId?: string | number;
  projectName?: string;
}

const STATUS_COLORS: Record<string, string> = {
  todo: '#94a3b8',
  in_progress: '#6366f1',
  done: '#4ade80',
};
const STATUS_LABELS: Record<string, string> = {
  todo: 'Todo',
  in_progress: '진행중',
  done: '완료',
};
const PRIORITY_COLORS: Record<string, string> = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#4ade80',
};

export default function TasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchTasks = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/project/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.replace('/login'); return; }
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : data.tasks || data.data || []);
    } catch {
      setError('태스크 목록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <h2 style={{ margin: '0 0 24px', fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>전체 태스크</h2>

        {error && (
          <div
            style={{
              padding: '12px 16px',
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              color: '#f87171',
              fontSize: '14px',
              marginBottom: '16px',
            }}
          >
            {error}
          </div>
        )}

        <div
          style={{
            backgroundColor: '#162035',
            border: '1px solid #1e3050',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>로딩 중...</div>
          ) : tasks.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>태스크가 없습니다</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['제목', '프로젝트', '상태', '우선순위'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '12px 16px',
                        textAlign: 'left',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tasks.map((task, i) => {
                  const sc = STATUS_COLORS[task.status || 'todo'] || '#94a3b8';
                  const sl = STATUS_LABELS[task.status || 'todo'] || task.status || '-';
                  const pc = PRIORITY_COLORS[task.priority || ''] || '#94a3b8';
                  return (
                    <tr key={task.id ?? i} style={{ borderBottom: '1px solid #1e3050' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <p style={{ margin: '0 0 2px', fontSize: '14px', fontWeight: '500', color: '#e2e8f0' }}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>{task.description}</p>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '13px', color: '#94a3b8' }}>
                        {task.projectName ? (
                          <button
                            onClick={() => router.push(`/projects/${task.projectId}`)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#6366f1',
                              fontSize: '13px',
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            {task.projectName}
                          </button>
                        ) : (
                          task.projectId || '-'
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: '600',
                            backgroundColor: `${sc}22`,
                            color: sc,
                            border: `1px solid ${sc}44`,
                          }}
                        >
                          {sl}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        {task.priority ? (
                          <span
                            style={{
                              padding: '3px 10px',
                              borderRadius: '20px',
                              fontSize: '12px',
                              fontWeight: '600',
                              backgroundColor: `${pc}22`,
                              color: pc,
                              border: `1px solid ${pc}44`,
                            }}
                          >
                            {task.priority}
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '13px' }}>-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
