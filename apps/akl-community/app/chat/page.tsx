'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface Session {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
}

interface Room {
  id: string;
  title: string;
  type: string;
  memberCount?: number;
}

interface Message {
  id: string;
  content: string;
  userId: string;
  userName?: string;
  createdAt: string;
}

export default function ChatPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [myRooms, setMyRooms] = useState<Room[]>([]);
  const [openRooms, setOpenRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('akl_session');
    if (!raw) { router.replace('/login'); return; }
    try {
      setSession(JSON.parse(raw));
    } catch {
      router.replace('/login');
    }
  }, [router]);

  const authHeaders = useCallback((s: Session) => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${s.token}`,
  }), []);

  const loadRooms = useCallback(async (s: Session) => {
    try {
      const [myRes, openRes] = await Promise.all([
        fetch('/api/community/me/rooms', { headers: authHeaders(s) }),
        fetch('/api/community/open-rooms', { headers: authHeaders(s) }),
      ]);
      if (myRes.ok) setMyRooms(await myRes.json());
      if (openRes.ok) setOpenRooms(await openRes.json());
    } catch {}
  }, [authHeaders]);

  useEffect(() => {
    if (session) loadRooms(session);
  }, [session, loadRooms]);

  const loadMessages = useCallback(async (roomId: string, s: Session) => {
    try {
      const res = await fetch(`/api/community/rooms/${roomId}/messages`, {
        headers: authHeaders(s),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data) ? data : (data.messages || []));
      }
    } catch {}
  }, [authHeaders]);

  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (selectedRoom && session) {
      loadMessages(selectedRoom.id, session);
      pollRef.current = setInterval(() => {
        loadMessages(selectedRoom.id, session);
      }, 10000);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [selectedRoom, session, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function selectRoom(room: Room) {
    if (!session) return;
    setSelectedRoom(room);
    setMessages([]);
  }

  async function joinAndSelect(room: Room) {
    if (!session) return;
    try {
      await fetch(`/api/community/rooms/${room.id}/join`, {
        method: 'POST',
        headers: authHeaders(session),
      });
      await loadRooms(session);
      setSelectedRoom(room);
    } catch {}
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !selectedRoom || !session) return;
    const content = input.trim();
    setInput('');
    try {
      await fetch(`/api/community/rooms/${selectedRoom.id}/messages`, {
        method: 'POST',
        headers: authHeaders(session),
        body: JSON.stringify({ content }),
      });
      await loadMessages(selectedRoom.id, session);
    } catch {}
  }

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !session) return;
    setLoading(true);
    try {
      const res = await fetch('/api/community/rooms', {
        method: 'POST',
        headers: authHeaders(session),
        body: JSON.stringify({ type: 'group', title: newTitle.trim() }),
      });
      if (res.ok) {
        const room = await res.json();
        setNewTitle('');
        setShowCreate(false);
        await loadRooms(session);
        setSelectedRoom(room);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  const myRoomIds = new Set(myRooms.map(r => r.id));

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d1829', overflow: 'hidden' }}>
      {/* 사이드바 */}
      <div style={{
        width: '280px',
        minWidth: '280px',
        background: '#162035',
        borderRight: '1px solid #1e3050',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{
          padding: '16px',
          borderBottom: '1px solid #1e3050',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ color: '#6366f1', fontWeight: 700, fontSize: '16px' }}>AKL Community</span>
          <button
            onClick={() => setShowCreate(!showCreate)}
            style={{
              background: '#6366f1',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              padding: '6px 10px',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            + 방 생성
          </button>
        </div>

        {showCreate && (
          <form onSubmit={createRoom} style={{ padding: '12px', borderBottom: '1px solid #1e3050' }}>
            <input
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="방 이름"
              style={{
                width: '100%',
                background: '#0d1829',
                border: '1px solid #1e3050',
                borderRadius: '6px',
                padding: '8px 10px',
                color: '#e2e8f0',
                fontSize: '13px',
                marginBottom: '8px',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                background: '#6366f1',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                padding: '8px',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {loading ? '생성 중...' : '생성'}
            </button>
          </form>
        )}

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {myRooms.length > 0 && (
            <>
              <div style={{ padding: '10px 16px 4px', color: '#94a3b8', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>
                내 채팅방
              </div>
              {myRooms.map(room => (
                <div
                  key={room.id}
                  onClick={() => selectRoom(room)}
                  style={{
                    padding: '10px 16px',
                    cursor: 'pointer',
                    background: selectedRoom?.id === room.id ? '#1e3050' : 'transparent',
                    borderLeft: selectedRoom?.id === room.id ? '3px solid #6366f1' : '3px solid transparent',
                    color: '#e2e8f0',
                    fontSize: '14px',
                  }}
                >
                  # {room.title}
                </div>
              ))}
            </>
          )}

          {openRooms.filter(r => !myRoomIds.has(r.id)).length > 0 && (
            <>
              <div style={{ padding: '10px 16px 4px', color: '#94a3b8', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' }}>
                공개 채팅방
              </div>
              {openRooms.filter(r => !myRoomIds.has(r.id)).map(room => (
                <div
                  key={room.id}
                  onClick={() => joinAndSelect(room)}
                  style={{
                    padding: '10px 16px',
                    cursor: 'pointer',
                    color: '#94a3b8',
                    fontSize: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span># {room.title}</span>
                  <span style={{ fontSize: '11px', color: '#6366f1' }}>참가</span>
                </div>
              ))}
            </>
          )}
        </div>

        <div style={{ padding: '12px 16px', borderTop: '1px solid #1e3050' }}>
          <div style={{ color: '#94a3b8', fontSize: '12px' }}>{session?.name || session?.email}</div>
          <button
            onClick={() => { localStorage.removeItem('akl_session'); router.replace('/login'); }}
            style={{
              marginTop: '6px',
              background: 'transparent',
              border: '1px solid #1e3050',
              color: '#94a3b8',
              borderRadius: '4px',
              padding: '4px 8px',
              fontSize: '11px',
              cursor: 'pointer',
            }}
          >
            로그아웃
          </button>
        </div>
      </div>

      {/* 채팅 영역 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedRoom ? (
          <>
            <div style={{
              padding: '14px 20px',
              borderBottom: '1px solid #1e3050',
              background: '#162035',
              color: '#e2e8f0',
              fontSize: '15px',
              fontWeight: 600,
            }}>
              # {selectedRoom.title}
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              {messages.length === 0 && (
                <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px', marginTop: '40px' }}>
                  메시지가 없습니다.
                </div>
              )}
              {messages.map(msg => (
                <div key={msg.id} style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ color: '#6366f1', fontSize: '13px', fontWeight: 600 }}>
                      {msg.userName || msg.userId}
                    </span>
                    <span style={{ color: '#94a3b8', fontSize: '11px' }}>
                      {new Date(msg.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div style={{
                    background: '#162035',
                    border: '1px solid #1e3050',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    color: '#e2e8f0',
                    fontSize: '14px',
                    maxWidth: '600px',
                    wordBreak: 'break-word',
                  }}>
                    {msg.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <form
              onSubmit={sendMessage}
              style={{
                padding: '16px 20px',
                borderTop: '1px solid #1e3050',
                display: 'flex',
                gap: '10px',
              }}
            >
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="메시지 입력..."
                style={{
                  flex: 1,
                  background: '#162035',
                  border: '1px solid #1e3050',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                style={{
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontSize: '14px',
                  cursor: 'pointer',
                }}
              >
                전송
              </button>
            </form>
          </>
        ) : (
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#94a3b8',
            fontSize: '15px',
          }}>
            채팅방을 선택하세요
          </div>
        )}
      </div>
    </div>
  );
}
