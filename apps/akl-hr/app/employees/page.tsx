'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

interface Employee {
  id: string | number;
  name: string;
  department: string;
  position: string;
  email: string;
  salary?: number;
  status?: string;
}

export default function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    department: '',
    position: '',
    email: '',
    salary: '',
  });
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

  const fetchEmployees = async () => {
    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/hr/employees', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        router.replace('/login');
        return;
      }
      const data = await res.json();
      setEmployees(Array.isArray(data) ? data : data.employees || data.data || []);
    } catch {
      setError('직원 목록을 불러오지 못했습니다');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    const token = getToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    try {
      const res = await fetch('/api/hr/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          salary: formData.salary ? Number(formData.salary) : undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setFormError(d.message || '등록 실패');
        return;
      }
      setFormData({ name: '', department: '', position: '', email: '', salary: '' });
      setShowForm(false);
      fetchEmployees();
    } catch {
      setFormError('네트워크 오류');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (status?: string) => {
    if (!status) return '#94a3b8';
    if (status === 'active' || status === '재직') return '#4ade80';
    if (status === 'inactive' || status === '퇴직') return '#ef4444';
    return '#94a3b8';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', overflow: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: '#e2e8f0' }}>직원 관리</h2>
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
            {showForm ? '취소' : '+ 직원 등록'}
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
              직원 등록
            </h3>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                {[
                  { key: 'name', label: '이름', type: 'text', placeholder: '홍길동' },
                  { key: 'department', label: '부서', type: 'text', placeholder: '개발팀' },
                  { key: 'position', label: '직책', type: 'text', placeholder: '시니어 개발자' },
                  { key: 'email', label: '이메일', type: 'email', placeholder: 'user@example.com' },
                  { key: 'salary', label: '급여', type: 'number', placeholder: '5000000' },
                ].map(({ key, label, type, placeholder }) => (
                  <div key={key}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', color: '#94a3b8' }}>
                      {label}
                    </label>
                    <input
                      type={type}
                      value={formData[key as keyof typeof formData]}
                      onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                      required={key !== 'salary'}
                      placeholder={placeholder}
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
                ))}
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
                {submitting ? '등록 중...' : '등록'}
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
          ) : employees.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>직원 데이터가 없습니다</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e3050' }}>
                  {['이름', '부서', '직책', '이메일', '상태'].map((h) => (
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
                {employees.map((emp, i) => (
                  <tr
                    key={emp.id ?? i}
                    style={{ borderBottom: '1px solid #1e3050' }}
                  >
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0', fontWeight: '500' }}>
                      {emp.name}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>
                      {emp.department}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#e2e8f0' }}>
                      {emp.position}
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '14px', color: '#94a3b8' }}>
                      {emp.email}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: '600',
                          backgroundColor: `${statusColor(emp.status)}22`,
                          color: statusColor(emp.status),
                          border: `1px solid ${statusColor(emp.status)}44`,
                        }}
                      >
                        {emp.status || '-'}
                      </span>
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
