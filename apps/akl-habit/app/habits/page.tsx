'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Habit {
  id: string; name: string; icon: string; color: string;
  frequency: string; createdAt: string;
  checkedToday?: boolean;
}

interface TodayData { date: string; habits: Habit[]; }

const ACCENT = '#10b981';
const BG = '#0d1829';
const PANEL = '#0f1d33';
const BORDER = '#1e3050';
const MUTED = '#64748b';
const TEXT = '#e2e8f0';

const HABIT_COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
const HABIT_ICONS = ['🎯', '🏃', '📚', '💧', '🧘', '🛌', '🥗', '✍️', '💪', '🌱'];

export default function HabitsPage() {
  const router = useRouter();
  const [today, setToday] = useState<TodayData | null>(null);
  const [stats, setStats] = useState<{ totalHabits: number; totalLogs: number; todayDone: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('🎯');
  const [newColor, setNewColor] = useState(HABIT_COLORS[0]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => { if (!r.ok) router.replace('/login'); else loadAll(); })
      .catch(() => router.replace('/login'));
  }, []);

  async function loadAll() {
    setLoading(true);
    await Promise.all([loadToday(), loadStats()]);
    setLoading(false);
  }

  async function loadToday() {
    const r = await fetch('/api/habit/today', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setToday(d.data);
  }

  async function loadStats() {
    const r = await fetch('/api/habit/stats', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setStats(d.data);
  }

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok }); setTimeout(() => setToast(null), 2000);
  }

  async function addHabit() {
    if (!newName.trim()) return;
    const r = await fetch('/api/habit/habits', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), icon: newIcon, color: newColor }),
    });
    const d = await r.json();
    if (d.success) {
      setShowAdd(false);
      setNewName(''); setNewIcon('🎯'); setNewColor(HABIT_COLORS[0]);
      loadAll();
      showToast('습관 추가됨');
    } else showToast(d.error || '실패', false);
  }

  async function toggleCheck(habit: Habit) {
    const url = `/api/habit/habits/${habit.id}/check`;
    const method = habit.checkedToday ? 'DELETE' : 'POST';
    const r = await fetch(url, {
      method, credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify({}) : undefined,
    });
    if ((await r.json()).success) {
      loadAll();
      showToast(habit.checkedToday ? '취소됨' : '✓ 완료!');
    }
  }

  async function deleteHabit(habit: Habit) {
    if (!confirm(`"${habit.name}" 삭제?`)) return;
    const r = await fetch(`/api/habit/habits/${habit.id}`, {
      method: 'DELETE', credentials: 'include',
    });
    if ((await r.json()).success) {
      loadAll();
      showToast('삭제됨');
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.replace('/login');
  }

  const habits = today?.habits || [];
  const completionRate = habits.length > 0
    ? Math.round((habits.filter(h => h.checkedToday).length / habits.length) * 100)
    : 0;

  return (
    <div style={{ minHeight: '100vh', background: BG, padding: 20 }}>
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ fontSize: 28 }}>🏃</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 20, fontWeight: 700 }}>AKL Habit</div>
            <div style={{ fontSize: 12, color: MUTED }}>오늘의 습관 · {today?.date || ''}</div>
          </div>
          <button
            onClick={logout}
            style={{
              padding: '8px 14px', background: 'transparent', border: `1px solid ${BORDER}`,
              color: MUTED, borderRadius: 6, cursor: 'pointer', fontSize: 12,
            }}
          >로그아웃</button>
        </div>

        {/* 통계 카드 */}
        <div style={{
          background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 12,
          padding: 20, marginBottom: 16, display: 'flex', gap: 24, alignItems: 'center',
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            border: `4px solid ${ACCENT}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
            background: `conic-gradient(${ACCENT} ${completionRate}%, ${BORDER} 0)`,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%', background: PANEL,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 700, color: ACCENT,
            }}>{completionRate}%</div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: MUTED, marginBottom: 4 }}>오늘 진행률</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>
              {habits.filter(h => h.checkedToday).length} / {habits.length}
            </div>
            <div style={{ fontSize: 11, color: MUTED, marginTop: 6 }}>
              총 {stats?.totalHabits ?? 0} 개 · 누적 {stats?.totalLogs ?? 0} 회
            </div>
          </div>
        </div>

        {/* 습관 목록 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          {loading && <div style={{ padding: 40, color: MUTED, textAlign: 'center' }}>로딩...</div>}
          {!loading && habits.length === 0 && (
            <div style={{
              padding: 60, textAlign: 'center', color: MUTED,
              background: PANEL, border: `1px dashed ${BORDER}`, borderRadius: 12,
            }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>🌱</div>
              <div style={{ fontSize: 14 }}>아직 습관이 없습니다</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>아래 버튼으로 시작해보세요</div>
            </div>
          )}
          {habits.map(h => (
            <div
              key={h.id}
              style={{
                background: h.checkedToday ? `${h.color}22` : PANEL,
                border: `1px solid ${h.checkedToday ? h.color : BORDER}`,
                borderRadius: 10, padding: 14,
                display: 'flex', alignItems: 'center', gap: 14,
                transition: 'all 0.2s',
              }}
            >
              <button
                onClick={() => toggleCheck(h)}
                style={{
                  width: 44, height: 44, borderRadius: '50%',
                  border: `2px solid ${h.color}`,
                  background: h.checkedToday ? h.color : 'transparent',
                  color: h.checkedToday ? '#fff' : h.color,
                  cursor: 'pointer', fontSize: 18, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, transition: 'all 0.15s',
                }}
              >{h.checkedToday ? '✓' : ''}</button>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 22 }}>{h.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: 15, fontWeight: 600,
                    textDecoration: h.checkedToday ? 'line-through' : 'none',
                    color: h.checkedToday ? MUTED : TEXT,
                  }}>{h.name}</div>
                  <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>
                    {h.frequency === 'daily' ? '매일' : '매주'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => deleteHabit(h)}
                style={{
                  background: 'transparent', border: 'none', color: MUTED,
                  cursor: 'pointer', fontSize: 16, padding: 4,
                }}
              >×</button>
            </div>
          ))}
        </div>

        {/* 추가 버튼 */}
        <button
          onClick={() => setShowAdd(true)}
          style={{
            width: '100%', padding: 14, background: ACCENT, border: 'none',
            color: '#fff', borderRadius: 10, cursor: 'pointer',
            fontSize: 14, fontWeight: 600,
          }}
        >+ 새 습관 추가</button>
      </div>

      {/* 추가 모달 */}
      {showAdd && (
        <div
          onClick={() => setShowAdd(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 100, padding: 16,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 12,
              padding: 24, width: '100%', maxWidth: 440,
              display: 'flex', flexDirection: 'column', gap: 16,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 700 }}>새 습관</div>

            <div>
              <label style={{ display: 'block', fontSize: 12, color: MUTED, marginBottom: 6 }}>이름</label>
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') addHabit(); }}
                autoFocus
                placeholder="예: 매일 운동"
                style={{
                  width: '100%', padding: '10px 12px', background: BG,
                  border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT,
                  fontSize: 14, outline: 'none', boxSizing: 'border-box',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, color: MUTED, marginBottom: 6 }}>아이콘</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {HABIT_ICONS.map(icon => (
                  <button
                    key={icon}
                    onClick={() => setNewIcon(icon)}
                    style={{
                      width: 40, height: 40, fontSize: 20,
                      background: newIcon === icon ? newColor : BG,
                      border: `1px solid ${newIcon === icon ? newColor : BORDER}`,
                      borderRadius: 6, cursor: 'pointer',
                    }}
                  >{icon}</button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, color: MUTED, marginBottom: 6 }}>컬러</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {HABIT_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewColor(c)}
                    style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: c, border: `2px solid ${newColor === c ? '#fff' : 'transparent'}`,
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => setShowAdd(false)}
                style={{
                  flex: 1, padding: 10, background: 'transparent',
                  border: `1px solid ${BORDER}`, color: TEXT, borderRadius: 6,
                  cursor: 'pointer', fontSize: 14,
                }}
              >취소</button>
              <button
                onClick={addHabit}
                style={{
                  flex: 2, padding: 10, background: newColor, border: 'none',
                  color: '#fff', borderRadius: 6, cursor: 'pointer',
                  fontSize: 14, fontWeight: 600,
                }}
              >추가</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          padding: '10px 18px', borderRadius: 8,
          background: toast.ok ? '#059669' : '#dc2626', color: '#fff',
          fontSize: 13, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', zIndex: 200,
        }}>{toast.msg}</div>
      )}
    </div>
  );
}
