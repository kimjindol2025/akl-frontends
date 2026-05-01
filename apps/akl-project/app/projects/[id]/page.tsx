'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Project {
  id: string | number;
  name: string;
  description?: string;
  status?: string;
  deadline?: string;
}

interface Task {
  id: string | number;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  projectId?: string | number;
}

const STATUS_ORDER = ['todo', 'in_progress', 'done'];
const STATUS_LABELS: Record<string, string> = {
  todo: 'Todo',
  in_progress: '진행중',
  done: '완료',
};
const STATUS_COLORS: Record<string, string> = {
  todo: '#94a3b8',
  in_progress: '#6366f1',
  done: '#4ade80',
};

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskFormData, setTaskFormData] = useState({ title: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [statusLoading, setStatusLoading] = useState<string | null>(null);

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchData = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const [projRes, tasksRes] = await Promise.all([
        fetch(`/api/project/projects/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/project/tasks?projectId=${id}`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (projRes.status === 401) { router.replace('/login'); return; }
      const projData = await projRes.json();
      setProject(projData.project || projData);

      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        setTasks(Array.isArray(tasksData) ? tasksData : tasksData.tasks || tasksData.data || []);
      }
    } catch {
      setError('데이터를 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    try {
      const res = await fetch('/api/project/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...taskFormData, projectId: id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || '생성 실패');
        return;
      }
      setTaskFormData({ title: '', description: '' });
      setShowTaskForm(false);
      fetchData();
    } catch {
      setFormError('네트워크 오류');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId: string | number, currentStatus?: string) => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    const currentIdx = STATUS_ORDER.indexOf(currentStatus || 'todo');
    const nextStatus = STATUS_ORDER[(currentIdx + 1) % STATUS_ORDER.length];
    setStatusLoading(String(taskId));
    try {
      await fetch(`/api/project/tasks/${taskId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      fetchData();
    } catch {
      // ignore
    } finally {
      setStatusLoading(null);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <button
          onClick={() => router.push('/projects')}
          style={{
            marginBottom: '20px',
            padding: '6px 14px',
            backgroundColor: 'transparent',
            border: '1px solid #1e3050',
            borderRadius: '6px',
            color: '#94a3b8',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          ← 프로젝트 목록
        </button>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>로딩 중...</div>
        ) : error ? (
          <div style={{ color: '#ef4444' }}>{error}</div>
        ) : project ? (
          <>
            <div
              style={{
                backgroundColor: '#162035',
                border: '1px solid #1e3050',
                borderRadius: '12px',
                padding: '24px',
                marginBottom: '24px',
              }}
            >
              <h2 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>
                {project.name}
              </h2>
              {project.description && (
                <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#94a3b8' }}>
                  {project.description}
                </p>
              )}
              <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#94a3b8' }}>
                {project.status && <span>상태: <span style={{ color: '#e2e8f0' }}>{project.status}</span></span>}
                {project.deadline && <span>마감: <span style={{ color: '#e2e8f0' }}>{project.deadline}</span></span>}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#e2e8f0' }}>태스크</h3>
              <button
                onClick={() => setShowTaskForm(!showTaskForm)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#6366f1',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                {showTaskForm ? '취소' : '+ 태스크 추가'}
              </button>
            </div>

            {showTaskForm && (
              <div
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '20px',
                  marginBottom: '16px',
                }}
              >
                <form onSubmit={handleTaskSubmit}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                        제목
                      </label>
                      <input
                        type="text"
                        value={taskFormData.title}
                        onChange={(e) => setTaskFormData({ ...taskFormData, title: e.target.value })}
                        required
                        placeholder="태스크 제목"
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          backgroundColor: '#0d1829',
                          border: '1px solid #1e3050',
                          borderRadius: '8px',
                          color: '#e2e8f0',
                          fontSize: '14px',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                        설명
                      </label>
                      <textarea
                        value={taskFormData.description}
                        onChange={(e) => setTaskFormData({ ...taskFormData, description: e.target.value })}
                        placeholder="태스크 설명"
                        rows={2}
                        style={{
                          width: '100%',
                          padding: '9px 12px',
                          backgroundColor: '#0d1829',
                          border: '1px solid #1e3050',
                          borderRadius: '8px',
                          color: '#e2e8f0',
                          fontSize: '14px',
                          outline: 'none',
                          resize: 'vertical',
                        }}
                      />
                    </div>
                  </div>

                  {formError && (
                    <div style={{ marginTop: '12px', color: '#ef4444', fontSize: '13px' }}>{formError}</div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      marginTop: '16px',
                      padding: '8px 20px',
                      backgroundColor: submitting ? '#4b4e85' : '#6366f1',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '13px',
                      fontWeight: '600',
                      cursor: submitting ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submitting ? '추가 중...' : '추가'}
                  </button>
                </form>
              </div>
            )}

            {tasks.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#94a3b8', padding: '32px' }}>태스크가 없습니다</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {tasks.map((task, i) => {
                  const sc = STATUS_COLORS[task.status || 'todo'] || '#94a3b8';
                  const sl = STATUS_LABELS[task.status || 'todo'] || task.status || '-';
                  return (
                    <div
                      key={task.id ?? i}
                      style={{
                        backgroundColor: '#162035',
                        border: '1px solid #1e3050',
                        borderRadius: '10px',
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: '500', color: '#e2e8f0' }}>
                          {task.title}
                        </p>
                        {task.description && (
                          <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>{task.description}</p>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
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
                        <button
                          onClick={() => handleStatusChange(task.id, task.status)}
                          disabled={statusLoading === String(task.id)}
                          style={{
                            padding: '5px 12px',
                            backgroundColor: 'rgba(99, 102, 241, 0.15)',
                            border: '1px solid rgba(99, 102, 241, 0.3)',
                            borderRadius: '6px',
                            color: '#6366f1',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: statusLoading ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {statusLoading === String(task.id) ? '...' : '다음 단계'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
