'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';

interface Comment {
  id: string | number;
  content: string;
  authorName?: string;
  author?: string;
  createdAt: string;
}

interface Ticket {
  id: string | number;
  title: string;
  content: string;
  status: string;
  category: string;
  priority?: string;
  createdAt: string;
  comments?: Comment[];
}

const statusColors: Record<string, string> = {
  open: '#4ade80',
  in_progress: '#fbbf24',
  resolved: '#6366f1',
  closed: '#94a3b8',
};

const STATUS_FLOW: Record<string, string | null> = {
  open: 'in_progress',
  in_progress: 'resolved',
  resolved: null,
  closed: null,
};

const STATUS_LABEL: Record<string, string> = {
  open: 'in_progress로 변경',
  in_progress: 'resolved로 변경',
};

function getSession() {
  if (typeof window === 'undefined') return null;
  try {
    const s = localStorage.getItem('akl_session');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function TicketDetailContent() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  useEffect(() => {
    fetchTicket();
  }, [id]);

  async function fetchTicket() {
    const s = getSession();
    if (!s) { router.replace('/login'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/support/tickets/${id}`, {
        headers: { Authorization: `Bearer ${s.token}` },
      });
      const data = await res.json();
      setTicket(data);
      setComments(data.comments || []);
    } catch {
      setTicket(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    const s = getSession();
    if (!s || !commentText.trim()) return;
    setCommentLoading(true);
    try {
      const res = await fetch(`/api/support/tickets/${id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({ content: commentText }),
      });
      if (res.ok) {
        const newComment = await res.json();
        setComments(prev => [...prev, newComment]);
        setCommentText('');
      }
    } finally {
      setCommentLoading(false);
    }
  }

  async function handleStatusChange() {
    if (!ticket) return;
    const next = STATUS_FLOW[ticket.status];
    if (!next) return;
    const s = getSession();
    if (!s) return;
    setStatusLoading(true);
    try {
      const res = await fetch(`/api/support/tickets/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${s.token}`,
        },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        setTicket(prev => prev ? { ...prev, status: next } : prev);
      }
    } finally {
      setStatusLoading(false);
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ color: '#94a3b8' }}>로딩 중...</div>
        </main>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ color: '#94a3b8' }}>티켓을 찾을 수 없습니다.</div>
        </main>
      </div>
    );
  }

  const nextStatus = STATUS_FLOW[ticket.status];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0d1829' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px', maxWidth: '900px' }}>
        {/* 뒤로가기 */}
        <button
          onClick={() => router.push('/tickets')}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#6366f1',
            fontSize: '14px',
            cursor: 'pointer',
            marginBottom: '20px',
            padding: '0',
          }}
        >
          ← 목록으로
        </button>

        {/* 티켓 헤더 */}
        <div style={{
          background: '#162035',
          border: '1px solid #1e3050',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
            <h1 style={{ color: '#e2e8f0', fontSize: '20px', fontWeight: '700', flex: 1 }}>
              {ticket.title}
            </h1>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0, marginLeft: '16px' }}>
              <span style={{
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: '600',
                color: statusColors[ticket.status] || '#94a3b8',
                background: `${statusColors[ticket.status] || '#94a3b8'}20`,
              }}>
                {ticket.status}
              </span>
              {nextStatus && (
                <button
                  onClick={handleStatusChange}
                  disabled={statusLoading}
                  style={{
                    padding: '7px 14px',
                    background: '#6366f120',
                    border: '1px solid #6366f1',
                    borderRadius: '8px',
                    color: '#6366f1',
                    fontSize: '12px',
                    cursor: statusLoading ? 'not-allowed' : 'pointer',
                  }}
                >
                  {statusLoading ? '변경 중...' : STATUS_LABEL[ticket.status]}
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <span style={{ color: '#94a3b8', fontSize: '13px' }}>
              카테고리: <span style={{ color: '#e2e8f0' }}>{ticket.category}</span>
            </span>
            {ticket.priority && (
              <span style={{ color: '#94a3b8', fontSize: '13px' }}>
                우선순위: <span style={{ color: '#e2e8f0' }}>{ticket.priority}</span>
              </span>
            )}
            <span style={{ color: '#94a3b8', fontSize: '13px' }}>
              {new Date(ticket.createdAt).toLocaleDateString('ko-KR')}
            </span>
          </div>

          <div style={{
            padding: '16px',
            background: '#0d1829',
            borderRadius: '8px',
            color: '#e2e8f0',
            fontSize: '14px',
            lineHeight: '1.6',
            whiteSpace: 'pre-wrap',
          }}>
            {ticket.content}
          </div>
        </div>

        {/* 댓글 목록 */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ color: '#e2e8f0', fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
            댓글 {comments.length > 0 ? `(${comments.length})` : ''}
          </h2>
          {comments.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '14px', padding: '20px 0' }}>댓글이 없습니다.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {comments.map(c => (
                <div
                  key={c.id}
                  style={{
                    background: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '10px',
                    padding: '16px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ color: '#6366f1', fontSize: '13px', fontWeight: '600' }}>
                      {c.authorName || c.author || '알 수 없음'}
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                      {new Date(c.createdAt).toLocaleDateString('ko-KR')}
                    </span>
                  </div>
                  <p style={{ color: '#e2e8f0', fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                    {c.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 댓글 작성 폼 */}
        <div style={{
          background: '#162035',
          border: '1px solid #1e3050',
          borderRadius: '12px',
          padding: '20px',
        }}>
          <h3 style={{ color: '#e2e8f0', fontSize: '15px', fontWeight: '600', marginBottom: '12px' }}>댓글 작성</h3>
          <form onSubmit={handleComment}>
            <textarea
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
              required
              rows={3}
              placeholder="댓글을 입력하세요..."
              style={{
                width: '100%',
                padding: '10px 12px',
                background: '#0d1829',
                border: '1px solid #1e3050',
                borderRadius: '8px',
                color: '#e2e8f0',
                fontSize: '14px',
                outline: 'none',
                resize: 'vertical',
                marginBottom: '12px',
              }}
            />
            <button
              type="submit"
              disabled={commentLoading}
              style={{
                padding: '9px 20px',
                background: '#6366f1',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '14px',
                cursor: commentLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {commentLoading ? '등록 중...' : '댓글 등록'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function TicketDetailPage() {
  return (
    <AuthGuard>
      <TicketDetailContent />
    </AuthGuard>
  );
}
