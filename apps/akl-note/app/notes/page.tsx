'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Notebook { id: string; name: string; color: string; createdAt: string; }
interface Folder { id: string; notebookId: string; parentId: string; name: string; }
interface Note {
  id: string; notebookId: string; folderId?: string;
  title: string; content: string; tags: string[]; pinned: boolean;
  createdAt: string; updatedAt: string;
}

const ACCENT = '#6366f1';
const BG = '#0d1829';
const PANEL = '#0f1d33';
const BORDER = '#1e3050';
const MUTED = '#64748b';
const TEXT = '#e2e8f0';

// 반응형 브레이크포인트
const MOBILE = 768;
const TABLET = 1100;

function formatDate(d: string): string {
  try {
    const dt = new Date(d);
    const today = new Date();
    if (dt.toDateString() === today.toDateString()) {
      return dt.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    }
    return dt.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
  } catch { return d; }
}

type View = 'sidebar' | 'list' | 'editor';

export default function NotesPage() {
  const router = useRouter();
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNotebook, setActiveNotebook] = useState<string>('all');
  const [activeFolder, setActiveFolder] = useState<string>('');
  const [expandedNbs, setExpandedNbs] = useState<Set<string>>(new Set());
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState('');
  const [newNbName, setNewNbName] = useState('');
  const [showNewNb, setShowNewNb] = useState(false);
  const [newFolderFor, setNewFolderFor] = useState<{ nbId: string; parentId: string } | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  // 반응형
  const [width, setWidth] = useState(1400);
  const [view, setView] = useState<View>('list'); // 모바일에서 어떤 패널 보일지
  const [sidebarOpen, setSidebarOpen] = useState(false); // 태블릿에서 사이드바 열림

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isMobile = width < MOBILE;
  const isTablet = width >= MOBILE && width < TABLET;
  const isDesktop = width >= TABLET;

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => { if (!r.ok) router.replace('/login'); else loadAll(); })
      .catch(() => router.replace('/login'));
  }, []);

  useEffect(() => { loadNotes(); }, [activeNotebook, activeFolder, search]);

  useEffect(() => {
    if (activeNote) {
      setEditTitle(activeNote.title);
      setEditContent(activeNote.content);
      setEditTags((activeNote.tags || []).join(', '));
      if (isMobile) setView('editor');
    }
  }, [activeNote?.id]);

  async function loadAll() {
    setLoading(true);
    await Promise.all([loadNotebooks(), loadFolders(), loadNotes()]);
    setLoading(false);
  }

  async function loadNotebooks() {
    const r = await fetch('/api/note/notebooks', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setNotebooks(d.data || []);
  }

  async function loadFolders() {
    const r = await fetch('/api/note/folders', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setFolders(d.data || []);
  }

  async function loadNotes() {
    const params = new URLSearchParams();
    if (activeNotebook !== 'all') params.set('notebookId', activeNotebook);
    if (activeFolder) params.set('folderId', activeFolder);
    if (search) params.set('q', search);
    const r = await fetch(`/api/note/notes?${params}`, { credentials: 'include' });
    const d = await r.json();
    if (d.success) setNotes(d.data || []);
  }

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  }

  function toggleNb(nbId: string) {
    const next = new Set(expandedNbs);
    if (next.has(nbId)) next.delete(nbId); else next.add(nbId);
    setExpandedNbs(next);
  }

  async function createNotebook() {
    if (!newNbName.trim()) return;
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
    const color = colors[notebooks.length % colors.length];
    const r = await fetch('/api/note/notebooks', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newNbName.trim(), color }),
    });
    const d = await r.json();
    if (d.success) {
      setNotebooks([...notebooks, d.data]);
      setNewNbName('');
      setShowNewNb(false);
      showToast('노트북 생성됨');
    } else showToast(d.error || '실패', false);
  }

  async function createFolder() {
    if (!newFolderFor || !newFolderName.trim()) return;
    const r = await fetch('/api/note/folders', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notebookId: newFolderFor.nbId,
        parentId: newFolderFor.parentId,
        name: newFolderName.trim(),
      }),
    });
    const d = await r.json();
    if (d.success) {
      setFolders([...folders, d.data]);
      setNewFolderName('');
      setNewFolderFor(null);
      showToast('폴더 생성됨');
    } else showToast(d.error || '실패', false);
  }

  async function deleteFolder(fd: Folder) {
    if (!confirm(`"${fd.name}" 폴더 삭제?`)) return;
    const r = await fetch(`/api/note/folders/${fd.id}`, {
      method: 'DELETE', credentials: 'include',
    });
    const d = await r.json();
    if (d.success) {
      setFolders(folders.filter(f => f.id !== fd.id));
      if (activeFolder === fd.id) setActiveFolder('');
      showToast('폴더 삭제됨');
    }
  }

  async function createNote() {
    const nbId = activeNotebook === 'all' ? (notebooks[0]?.id || 'default') : activeNotebook;
    const r = await fetch('/api/note/notes', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notebookId: nbId, folderId: activeFolder,
        title: '제목 없음', content: '', tags: [],
      }),
    });
    const d = await r.json();
    if (d.success) {
      setNotes([d.data, ...notes]);
      setActiveNote(d.data);
      showToast('새 노트');
    }
  }

  async function saveNote() {
    if (!activeNote) return;
    const r = await fetch(`/api/note/notes/${activeNote.id}`, {
      method: 'PUT', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: editTitle || '제목 없음',
        content: editContent,
        tags: editTags.split(',').map(t => t.trim()).filter(Boolean),
      }),
    });
    const d = await r.json();
    if (d.success) {
      setActiveNote(d.data);
      setNotes(notes.map(n => n.id === d.data.id ? d.data : n));
      showToast('저장됨');
    } else showToast(d.error || '저장 실패', false);
  }

  async function togglePin(note: Note) {
    const r = await fetch(`/api/note/notes/${note.id}/pin`, {
      method: 'POST', credentials: 'include',
    });
    if ((await r.json()).success) loadNotes();
  }

  async function deleteNote(note: Note) {
    if (!confirm(`"${note.title}" 삭제?`)) return;
    const r = await fetch(`/api/note/notes/${note.id}`, {
      method: 'DELETE', credentials: 'include',
    });
    const d = await r.json();
    if (d.success) {
      setNotes(notes.filter(n => n.id !== note.id));
      if (activeNote?.id === note.id) setActiveNote(null);
      if (isMobile) setView('list');
      showToast('삭제됨');
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.replace('/login');
  }

  function selectNotebook(id: string, fid: string = '') {
    setActiveNotebook(id);
    setActiveFolder(fid);
    if (isMobile) setView('list');
    if (isTablet) setSidebarOpen(false);
  }

  // 폴더 트리
  function renderFolderTree(nbId: string, parentId: string, depth: number) {
    const children = folders.filter(f => f.notebookId === nbId && f.parentId === parentId);
    return (
      <>
        {children.map(fd => {
          const active = activeFolder === fd.id;
          return (
            <div key={fd.id}>
              <div
                onClick={() => selectNotebook(nbId, fd.id)}
                style={{
                  padding: `6px 8px 6px ${12 + depth * 14}px`,
                  fontSize: 13, color: active ? '#fff' : '#94a3b8',
                  background: active ? '#1e293b' : 'transparent',
                  borderRadius: 4, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6, marginBottom: 1,
                }}
              >
                <span style={{ fontSize: 11 }}>📁</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fd.name}</span>
                <span
                  onClick={e => { e.stopPropagation(); setNewFolderFor({ nbId, parentId: fd.id }); }}
                  style={{ fontSize: 12, color: MUTED, cursor: 'pointer', padding: '2px 6px' }}
                  title="하위 폴더"
                >+</span>
                <span
                  onClick={e => { e.stopPropagation(); deleteFolder(fd); }}
                  style={{ fontSize: 12, color: MUTED, cursor: 'pointer', padding: '2px 6px' }}
                  title="삭제"
                >×</span>
              </div>
              {renderFolderTree(nbId, fd.id, depth + 1)}
            </div>
          );
        })}
        {newFolderFor?.nbId === nbId && newFolderFor.parentId === parentId && (
          <div style={{ padding: `4px 8px 4px ${12 + depth * 14}px` }}>
            <input
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') createFolder();
                if (e.key === 'Escape') { setNewFolderFor(null); setNewFolderName(''); }
              }}
              autoFocus
              placeholder="폴더 이름"
              style={{
                width: '100%', padding: '6px 10px', background: BG,
                border: `1px solid ${ACCENT}`, borderRadius: 4, color: TEXT,
                fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
        )}
      </>
    );
  }

  // 사이드바 컴포넌트
  const SidebarPanel = (
    <aside style={{
      width: isMobile ? '100%' : 260,
      background: PANEL,
      borderRight: isMobile ? 'none' : `1px solid ${BORDER}`,
      display: 'flex', flexDirection: 'column',
      flexShrink: 0,
      height: '100%',
    }}>
      <div style={{
        padding: '14px 16px', borderBottom: `1px solid ${BORDER}`,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <div style={{ fontSize: 18 }}>📝</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>AKL Note</div>
          <div style={{ fontSize: 10, color: MUTED, marginTop: 2 }}>개인 메모/노트</div>
        </div>
        {!isDesktop && (
          <button
            onClick={() => { if (isMobile) setView('list'); else setSidebarOpen(false); }}
            style={{ background: 'transparent', border: 'none', color: MUTED, fontSize: 18, cursor: 'pointer', padding: 4 }}
          >×</button>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 8px' }}>
        <div style={{ padding: '4px 8px', fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
          노트북
        </div>
        <div
          onClick={() => selectNotebook('all')}
          style={{
            padding: '10px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 14,
            background: activeNotebook === 'all' ? '#1e293b' : 'transparent',
            color: activeNotebook === 'all' ? '#fff' : '#cbd5e1',
            display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2,
          }}
        >
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: MUTED }} />
          <span>📒 전체</span>
        </div>

        {notebooks.map(nb => {
          const expanded = expandedNbs.has(nb.id);
          const active = activeNotebook === nb.id && !activeFolder;
          return (
            <div key={nb.id}>
              <div
                onClick={() => { selectNotebook(nb.id); toggleNb(nb.id); }}
                style={{
                  padding: '10px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 14,
                  background: active ? '#1e293b' : 'transparent',
                  color: active ? '#fff' : '#cbd5e1',
                  display: 'flex', alignItems: 'center', gap: 8, marginBottom: 1,
                }}
              >
                <span style={{ fontSize: 10, color: MUTED, width: 8 }}>{expanded ? '▼' : '▶'}</span>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: nb.color, flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nb.name}</span>
                <span
                  onClick={e => {
                    e.stopPropagation();
                    setNewFolderFor({ nbId: nb.id, parentId: '' });
                    setExpandedNbs(new Set(Array.from(expandedNbs).concat(nb.id)));
                  }}
                  style={{ fontSize: 13, color: MUTED, cursor: 'pointer', padding: '2px 6px' }}
                  title="폴더 추가"
                >+</span>
              </div>
              {expanded && renderFolderTree(nb.id, '', 1)}
            </div>
          );
        })}

        {showNewNb ? (
          <div style={{ padding: '6px 8px' }}>
            <input
              value={newNbName}
              onChange={e => setNewNbName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createNotebook(); if (e.key === 'Escape') setShowNewNb(false); }}
              autoFocus
              placeholder="노트북 이름..."
              style={{
                width: '100%', padding: '8px 10px', background: BG,
                border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT,
                fontSize: 14, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
        ) : (
          <button
            onClick={() => setShowNewNb(true)}
            style={{
              width: '100%', padding: '10px 12px', marginTop: 4,
              background: 'transparent', border: 'none', color: MUTED,
              textAlign: 'left', cursor: 'pointer', fontSize: 13, borderRadius: 6,
            }}
          >+ 새 노트북</button>
        )}
      </div>

      <button
        onClick={logout}
        style={{
          margin: 12, padding: '10px 12px', background: 'transparent',
          border: `1px solid ${BORDER}`, color: MUTED, borderRadius: 6,
          cursor: 'pointer', fontSize: 13,
        }}
      >로그아웃</button>
    </aside>
  );

  // 노트 목록 컴포넌트
  const ListPanel = (
    <section style={{
      width: isMobile ? '100%' : isTablet ? '40%' : 320,
      minWidth: isTablet ? 280 : undefined,
      background: BG,
      borderRight: isMobile ? 'none' : `1px solid ${BORDER}`,
      display: 'flex', flexDirection: 'column',
      flexShrink: 0,
      height: '100%',
    }}>
      <div style={{
        padding: '12px 16px', borderBottom: `1px solid ${BORDER}`,
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isDesktop && (
            <button
              onClick={() => { if (isMobile) setView('sidebar'); else setSidebarOpen(true); }}
              style={{
                background: PANEL, border: `1px solid ${BORDER}`, color: TEXT,
                width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
                fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
              title="노트북"
            >☰</button>
          )}
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="🔍 검색..."
            style={{
              flex: 1, padding: '8px 12px', background: PANEL,
              border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT,
              fontSize: 14, outline: 'none', boxSizing: 'border-box',
              minWidth: 0,
            }}
          />
        </div>
        <button
          onClick={createNote}
          style={{
            width: '100%', padding: '10px 12px',
            background: ACCENT, border: 'none', color: '#fff',
            borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600,
          }}
        >+ 새 노트</button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {loading && <div style={{ padding: 20, color: MUTED, textAlign: 'center' }}>로딩...</div>}
        {!loading && notes.length === 0 && (
          <div style={{ padding: 32, color: MUTED, textAlign: 'center', fontSize: 13 }}>
            {search ? '검색 결과 없음' : '아직 노트가 없습니다'}
          </div>
        )}
        {notes.map(note => (
          <div
            key={note.id}
            onClick={() => setActiveNote(note)}
            style={{
              padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, cursor: 'pointer',
              background: activeNote?.id === note.id ? PANEL : 'transparent',
              borderLeft: activeNote?.id === note.id ? `3px solid ${ACCENT}` : '3px solid transparent',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              {note.pinned && <span style={{ fontSize: 11 }}>📌</span>}
              <div style={{
                fontSize: 14, fontWeight: 600, flex: 1,
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{note.title || '제목 없음'}</div>
            </div>
            <div style={{
              fontSize: 12, color: MUTED, marginBottom: 6,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{note.content.replace(/[#*\n]/g, ' ').slice(0, 60) || '(빈 노트)'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: MUTED }}>
              <span>{formatDate(note.updatedAt || note.createdAt)}</span>
              {note.tags && note.tags.length > 0 && (
                <>
                  <span>·</span>
                  <span>{note.tags.slice(0, 2).map(t => `#${t}`).join(' ')}</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  // 에디터 컴포넌트
  const EditorPanel = (
    <main style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      background: BG, overflow: 'hidden', minWidth: 0, height: '100%',
    }}>
      {activeNote ? (
        <>
          <div style={{
            padding: '10px 16px', borderBottom: `1px solid ${BORDER}`,
            display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
          }}>
            {isMobile && (
              <button
                onClick={() => setView('list')}
                style={{
                  background: PANEL, border: `1px solid ${BORDER}`, color: TEXT,
                  width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
                  fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}
                title="목록"
              >←</button>
            )}
            <button
              onClick={() => togglePin(activeNote)}
              style={{
                padding: '6px 10px', background: 'transparent',
                border: `1px solid ${BORDER}`, color: activeNote.pinned ? '#fbbf24' : MUTED,
                borderRadius: 6, cursor: 'pointer', fontSize: 12,
              }}
            >{activeNote.pinned ? '📌' : '📌 고정'}</button>
            <button
              onClick={saveNote}
              style={{
                padding: '6px 14px', background: ACCENT,
                border: 'none', color: '#fff', borderRadius: 6,
                cursor: 'pointer', fontSize: 12, fontWeight: 600,
              }}
            >💾 저장</button>
            <div style={{ flex: 1, minWidth: 8 }} />
            {!isMobile && (
              <span style={{ fontSize: 11, color: MUTED }}>
                {formatDate(activeNote.updatedAt || activeNote.createdAt)}
              </span>
            )}
            <button
              onClick={() => deleteNote(activeNote)}
              style={{
                padding: '6px 10px', background: 'transparent',
                border: `1px solid #be123c`, color: '#f43f5e',
                borderRadius: 6, cursor: 'pointer', fontSize: 12,
              }}
            >🗑️</button>
          </div>

          <div style={{
            padding: isMobile ? '16px 18px' : '20px 32px',
            flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column',
          }}>
            <input
              value={editTitle}
              onChange={e => setEditTitle(e.target.value)}
              onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); saveNote(); } }}
              placeholder="제목"
              style={{
                width: '100%', padding: '8px 0', background: 'transparent',
                border: 'none', color: TEXT,
                fontSize: isMobile ? 22 : 28, fontWeight: 700,
                outline: 'none', marginBottom: 12,
              }}
            />
            <input
              value={editTags}
              onChange={e => setEditTags(e.target.value)}
              placeholder="태그 (쉼표로 구분)"
              style={{
                width: '100%', padding: '6px 0', background: 'transparent',
                border: 'none', color: MUTED, fontSize: 13, outline: 'none',
                marginBottom: 16, borderBottom: `1px solid ${BORDER}`,
              }}
            />
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); saveNote(); } }}
              placeholder="내용을 작성하세요... (마크다운 지원)"
              style={{
                flex: 1, width: '100%', padding: '12px 0',
                background: 'transparent', border: 'none', color: TEXT,
                fontSize: isMobile ? 14 : 15, lineHeight: 1.7, outline: 'none', resize: 'none',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                minHeight: 300,
              }}
            />
          </div>
        </>
      ) : (
        <div style={{
          flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: MUTED, flexDirection: 'column', gap: 12, padding: 24,
        }}>
          {isMobile && (
            <button
              onClick={() => setView('list')}
              style={{
                position: 'absolute', top: 16, left: 16,
                background: PANEL, border: `1px solid ${BORDER}`, color: TEXT,
                width: 36, height: 36, borderRadius: 6, cursor: 'pointer',
                fontSize: 16,
              }}
            >←</button>
          )}
          <div style={{ fontSize: 48 }}>📝</div>
          <div style={{ fontSize: 14, textAlign: 'center' }}>
            {isMobile ? '목록에서 노트를 선택하세요' : '왼쪽에서 노트를 선택하거나 새 노트를 작성하세요'}
          </div>
        </div>
      )}
    </main>
  );

  // 모바일: 단일 패널 표시
  if (isMobile) {
    return (
      <div style={{ height: '100vh', overflow: 'hidden', position: 'relative' }}>
        {view === 'sidebar' && SidebarPanel}
        {view === 'list' && ListPanel}
        {view === 'editor' && EditorPanel}
        {toast && (
          <div style={{
            position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
            padding: '10px 18px', borderRadius: 8,
            background: toast.ok ? '#059669' : '#dc2626', color: '#fff',
            fontSize: 13, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', zIndex: 100,
          }}>{toast.msg}</div>
        )}
      </div>
    );
  }

  // 태블릿: 사이드바 오버레이 + 목록 + 에디터
  if (isTablet) {
    return (
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative' }}>
        {sidebarOpen && (
          <>
            <div
              onClick={() => setSidebarOpen(false)}
              style={{
                position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50,
              }}
            />
            <div style={{
              position: 'fixed', top: 0, left: 0, bottom: 0, width: 280, zIndex: 51,
              boxShadow: '4px 0 24px rgba(0,0,0,0.4)',
            }}>
              {SidebarPanel}
            </div>
          </>
        )}
        {ListPanel}
        {EditorPanel}
        {toast && (
          <div style={{
            position: 'fixed', bottom: 24, right: 24,
            padding: '10px 18px', borderRadius: 8,
            background: toast.ok ? '#059669' : '#dc2626', color: '#fff',
            fontSize: 13, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', zIndex: 100,
          }}>{toast.msg}</div>
        )}
      </div>
    );
  }

  // 데스크톱: 3패널 모두
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {SidebarPanel}
      {ListPanel}
      {EditorPanel}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          padding: '10px 18px', borderRadius: 8,
          background: toast.ok ? '#059669' : '#dc2626', color: '#fff',
          fontSize: 13, boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
        }}>{toast.msg}</div>
      )}
    </div>
  );
}
