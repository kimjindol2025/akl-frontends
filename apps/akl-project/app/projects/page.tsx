'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Project {
  id: string | number;
  name: string;
  description?: string;
  status?: string;
  deadline?: string;
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', deadline: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const getToken = () => {
    try {
      const raw = localStorage.getItem('akl_session');
      if (!raw) return null;
      return JSON.parse(raw).token;
    } catch {
      return null;
    }
  };

  const fetchProjects = async () => {
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/project/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.replace('/login'); return; }
      const data = await res.json();
      setProjects(Array.isArray(data) ? data : data.projects || data.data || []);
    } catch {
      setError('프로젝트 목록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const token = getToken();
    if (!token) { router.replace('/login'); return; }
    try {
      const res = await fetch('/api/project/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || '생성 실패');
        return;
      }
      setFormData({ name: '', description: '', deadline: '' });
      setShowForm(false);
      fetchProjects();
    } catch {
      setFormError('네트워크 오류');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (status?: string) => {
    if (status === 'active' || status === '진행중') return '#6366f1';
    if (status === 'completed' || status === '완료') return '#4ade80';
    if (status === 'paused' || status === '중단') return '#ef4444';
    return '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>프로젝트</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            style={{
              padding: '10px 18px',
              backgroundColor: '#6366f1',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            {showForm ? '취소' : '+ 프로젝트 생성'}
          </button>
        </div>

        {showForm && (
          <div
            style={{
              backgroundColor: '#162035',
              border: '1px solid #1e3050',
              borderRadius: '12px',
              padding: '24px',
              marginBottom: '24px',
            }}
          >
            <h3 style={{ margin: '0 0 20px', fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
              프로젝트 생성
            </h3>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    프로젝트명
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="프로젝트명 입력"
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
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="프로젝트 설명"
                    rows={3}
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
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                    마감일
                  </label>
                  <input
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    style={{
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
              </div>

              {formError && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '10px 14px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '8px',
                    color: '#f87171',
                    fontSize: '14px',
                  }}
                >
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{
                  marginTop: '20px',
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
                {submitting ? '생성 중...' : '생성'}
              </button>
            </form>
          </div>
        )}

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

        {loading ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>로딩 중...</div>
        ) : projects.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '40px' }}>프로젝트가 없습니다</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {projects.map((proj, i) => (
              <div
                key={proj.id ?? i}
                onClick={() => router.push(`/projects/${proj.id}`)}
                style={{
                  backgroundColor: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '12px',
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#6366f1')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#1e3050')}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#e2e8f0' }}>
                    {proj.name}
                  </h3>
                  {proj.status && (
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '20px',
                        fontSize: '11px',
                        fontWeight: '600',
                        backgroundColor: `${statusColor(proj.status)}22`,
                        color: statusColor(proj.status),
                        border: `1px solid ${statusColor(proj.status)}44`,
                        whiteSpace: 'nowrap',
                        marginLeft: '8px',
                      }}
                    >
                      {proj.status}
                    </span>
                  )}
                </div>
                {proj.description && (
                  <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#94a3b8', lineHeight: '1.5' }}>
                    {proj.description}
                  </p>
                )}
                {proj.deadline && (
                  <p style={{ margin: 0, fontSize: '12px', color: '#94a3b8' }}>
                    마감: {proj.deadline}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
