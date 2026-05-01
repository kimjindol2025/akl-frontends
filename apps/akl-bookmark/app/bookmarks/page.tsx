'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Folder { id: string; parentId: string; name: string; color: string; }
interface Bookmark {
  id: string; folderId: string; url: string; title: string;
  description: string; tags: string[]; favicon?: string;
  createdAt: string; updatedAt: string;
}

const ACCENT = '#f59e0b';
const BG = '#0d1829';
const PANEL = '#0f1d33';
const BORDER = '#1e3050';
const MUTED = '#64748b';
const TEXT = '#e2e8f0';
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

function hostname(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

function faviconUrl(url: string): string {
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`;
  } catch { return ''; }
}

export default function BookmarksPage() {
  const router = useRouter();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [tagCounts, setTagCounts] = useState<Record<string, number>>({});
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [activeTag, setActiveTag] = useState<string>('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTags, setNewTags] = useState('');
  const [showNewFd, setShowNewFd] = useState(false);
  const [newFdName, setNewFdName] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  // 반응형
  const [width, setWidth] = useState(1400);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useEffect(() => {
    const onR = () => setWidth(window.innerWidth);
    onR(); window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);
  const isMobile = width < MOBILE;

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => { if (!r.ok) router.replace('/login'); else loadAll(); })
      .catch(() => router.replace('/login'));
  }, []);

  useEffect(() => { loadBookmarks(); }, [activeFolder, activeTag, search]);

  async function loadAll() {
    setLoading(true);
    await Promise.all([loadFolders(), loadBookmarks(), loadTags()]);
    setLoading(false);
  }

  async function loadFolders() {
    const r = await fetch('/api/bookmark/folders', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setFolders(d.data || []);
  }

  async function loadBookmarks() {
    const params = new URLSearchParams();
    if (activeFolder !== 'all') params.set('folderId', activeFolder);
    if (activeTag) params.set('tag', activeTag);
    if (search) params.set('q', search);
    const r = await fetch(`/api/bookmark/bookmarks?${params}`, { credentials: 'include' });
    const d = await r.json();
    if (d.success) setBookmarks(d.data || []);
  }

  async function loadTags() {
    const r = await fetch('/api/bookmark/tags', { credentials: 'include' });
    const d = await r.json();
    if (d.success) setTagCounts(d.data || {});
  }

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  }

  async function createFolder() {
    if (!newFdName.trim()) return;
    const r = await fetch('/api/bookmark/folders', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newFdName.trim() }),
    });
    const d = await r.json();
    if (d.success) {
      setFolders([...folders, d.data]);
      setNewFdName(''); setShowNewFd(false);
      showToast('폴더 생성됨');
    }
  }

  async function deleteFolder(fd: Folder) {
    if (!confirm(`"${fd.name}" 삭제?`)) return;
    const r = await fetch(`/api/bookmark/folders/${fd.id}`, {
      method: 'DELETE', credentials: 'include',
    });
    if ((await r.json()).success) {
      setFolders(folders.filter(f => f.id !== fd.id));
      if (activeFolder === fd.id) setActiveFolder('all');
      showToast('폴더 삭제됨');
    }
  }

  async function addBookmark() {
    if (!newUrl.trim()) return;
    const r = await fetch('/api/bookmark/bookmarks', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: newUrl.trim(),
        title: newTitle.trim() || newUrl.trim(),
        folderId: activeFolder === 'all' ? '' : activeFolder,
        tags: newTags.split(',').map(t => t.trim()).filter(Boolean),
        favicon: faviconUrl(newUrl.trim()),
      }),
    });
    const d = await r.json();
    if (d.success) {
      setBookmarks([d.data, ...bookmarks]);
      setNewUrl(''); setNewTitle(''); setNewTags('');
      setShowAdd(false);
      loadTags();
      showToast('북마크 추가됨');
    } else showToast(d.error || '실패', false);
  }

  async function deleteBookmark(bm: Bookmark) {
    if (!confirm(`"${bm.title}" 삭제?`)) return;
    const r = await fetch(`/api/bookmark/bookmarks/${bm.id}`, {
      method: 'DELETE', credentials: 'include',
    });
    if ((await r.json()).success) {
      setBookmarks(bookmarks.filter(b => b.id !== bm.id));
      loadTags();
      showToast('삭제됨');
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.replace('/login');
  }

  const Sidebar = (
    <aside style={{
      width: isMobile ? '100%' : 240,
      background: PANEL, borderRight: `1px solid ${BORDER}`,
      display: 'flex', flexDirection: 'column', flexShrink: 0, height: '100%',
    }}>
      <div style={{
        padding: '14px 16px', borderBottom: `1px solid ${BORDER}`,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <div style={{ fontSize: 18 }}>🔖</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>AKL Bookmark</div>
          <div style={{ fontSize: 10, color: MUTED, marginTop: 2 }}>북마크/스크랩</div>
        </div>
        {(isMobile || width < TABLET) && (
          <button
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'transparent', border: 'none', color: MUTED, fontSize: 18, cursor: 'pointer' }}
          >×</button>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 8px' }}>
        <div style={{ padding: '4px 8px', fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
          폴더
        </div>
        <FolderItem
          label="📚 전체"
          count={bookmarks.length}
          active={activeFolder === 'all' && !activeTag}
          onClick={() => { setActiveFolder('all'); setActiveTag(''); setSidebarOpen(false); }}
        />
        {folders.map(fd => (
          <div key={fd.id} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <FolderItem
                label={`📁 ${fd.name}`}
                color={fd.color}
                active={activeFolder === fd.id}
                onClick={() => { setActiveFolder(fd.id); setActiveTag(''); setSidebarOpen(false); }}
              />
            </div>
            <span
              onClick={() => deleteFolder(fd)}
              style={{ fontSize: 12, color: MUTED, cursor: 'pointer', padding: '0 8px' }}
            >×</span>
          </div>
        ))}

        {showNewFd ? (
          <div style={{ padding: '6px 8px' }}>
            <input
              value={newFdName}
              onChange={e => setNewFdName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') setShowNewFd(false); }}
              autoFocus
              placeholder="폴더 이름..."
              style={{
                width: '100%', padding: '8px 10px', background: BG,
                border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT,
                fontSize: 13, outline: 'none', boxSizing: 'border-box',
              }}
            />
          </div>
        ) : (
          <button
            onClick={() => setShowNewFd(true)}
            style={{
              width: '100%', padding: '8px 12px', marginTop: 4,
              background: 'transparent', border: 'none', color: MUTED,
              textAlign: 'left', cursor: 'pointer', fontSize: 13, borderRadius: 6,
            }}
          >+ 새 폴더</button>
        )}

        {Object.keys(tagCounts).length > 0 && (
          <>
            <div style={{ padding: '12px 8px 4px', fontSize: 11, color: MUTED, textTransform: 'uppercase', letterSpacing: 1, marginTop: 12 }}>
              태그
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '4px 8px' }}>
              {Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).map(([tag, count]) => (
                <span
                  key={tag}
                  onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
                  style={{
                    padding: '4px 10px', borderRadius: 12, fontSize: 12,
                    background: activeTag === tag ? ACCENT : '#1e293b',
                    color: activeTag === tag ? '#fff' : '#cbd5e1',
                    cursor: 'pointer',
                  }}
                >#{tag} <span style={{ opacity: 0.6 }}>{count}</span></span>
              ))}
            </div>
          </>
        )}
      </div>

      <div style={{ padding: '8px 12px', borderTop: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <a
          href="/extension.zip"
          download="akl-bookmark-extension.zip"
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 12px', borderRadius: 6,
            background: 'rgba(245, 158, 11, 0.1)',
            border: `1px solid rgba(245, 158, 11, 0.3)`,
            color: ACCENT, fontSize: 12, fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          <span style={{ fontSize: 16 }}>🧩</span>
          <div style={{ flex: 1 }}>
            <div>크롬 확장 다운로드</div>
            <div style={{ fontSize: 10, color: MUTED, fontWeight: 400, marginTop: 1 }}>한 클릭 저장</div>
          </div>
          <span style={{ fontSize: 11 }}>↓</span>
        </a>
        <button
          onClick={() => setShowHelp(true)}
          style={{
            padding: '6px 12px', borderRadius: 6,
            background: 'transparent', border: `1px solid ${BORDER}`,
            color: MUTED, fontSize: 11, cursor: 'pointer',
            textAlign: 'center',
          }}
        >📖 설치 & 사용법</button>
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

  const Main = (
    <main style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      background: BG, overflow: 'hidden', minWidth: 0,
    }}>
      <div style={{
        padding: '12px 16px', borderBottom: `1px solid ${BORDER}`,
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
      }}>
        {(isMobile || width < TABLET) && (
          <button
            onClick={() => setSidebarOpen(true)}
            style={{
              background: PANEL, border: `1px solid ${BORDER}`, color: TEXT,
              width: 36, height: 36, borderRadius: 6, cursor: 'pointer', fontSize: 16,
              flexShrink: 0,
            }}
          >☰</button>
        )}
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 검색..."
          style={{
            flex: 1, minWidth: 120, padding: '8px 12px', background: PANEL,
            border: `1px solid ${BORDER}`, borderRadius: 6, color: TEXT,
            fontSize: 14, outline: 'none', boxSizing: 'border-box',
          }}
        />
        <button
          onClick={() => setShowAdd(true)}
          style={{
            padding: '8px 16px', background: ACCENT, border: 'none',
            color: '#fff', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600,
            flexShrink: 0,
          }}
        >+ 추가</button>
      </div>

      {activeTag && (
        <div style={{
          padding: '8px 16px', background: '#1e293b', borderBottom: `1px solid ${BORDER}`,
          fontSize: 12, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span>태그 필터: <strong>#{activeTag}</strong></span>
          <button
            onClick={() => setActiveTag('')}
            style={{ background: 'transparent', border: `1px solid ${BORDER}`, color: MUTED, padding: '2px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}
          >해제</button>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {loading && <div style={{ padding: 40, color: MUTED, textAlign: 'center' }}>로딩...</div>}
        {!loading && bookmarks.length === 0 && (
          <div style={{ padding: 60, color: MUTED, textAlign: 'center', fontSize: 14 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🔖</div>
            {search || activeTag ? '검색 결과 없음' : '북마크가 없습니다. 우측 상단 [+ 추가] 버튼을 눌러보세요.'}
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, minmax(${isMobile ? 280 : 320}px, 1fr))`,
          gap: 12,
        }}>
          {bookmarks.map(bm => (
            <div
              key={bm.id}
              style={{
                background: PANEL, border: `1px solid ${BORDER}`,
                borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 8,
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = ACCENT)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = BORDER)}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <img
                  src={bm.favicon || faviconUrl(bm.url)}
                  alt=""
                  style={{ width: 28, height: 28, borderRadius: 6, flexShrink: 0, background: BG }}
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: TEXT, fontSize: 14, fontWeight: 600, textDecoration: 'none',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      display: 'block',
                    }}
                  >{bm.title}</a>
                  <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{hostname(bm.url)}</div>
                </div>
                <button
                  onClick={() => deleteBookmark(bm)}
                  style={{
                    background: 'transparent', border: 'none', color: MUTED,
                    cursor: 'pointer', fontSize: 14, padding: 4,
                  }}
                >×</button>
              </div>
              {bm.description && (
                <div style={{
                  fontSize: 12, color: '#94a3b8', lineHeight: 1.5,
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>{bm.description}</div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {(bm.tags || []).map(tag => (
                  <span
                    key={tag}
                    onClick={() => setActiveTag(tag)}
                    style={{
                      padding: '2px 8px', borderRadius: 10, fontSize: 10,
                      background: '#1e293b', color: '#94a3b8', cursor: 'pointer',
                    }}
                  >#{tag}</span>
                ))}
                <div style={{ flex: 1 }} />
                <span style={{ fontSize: 10, color: MUTED }}>
                  {formatDate(bm.createdAt)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );

  const showSidebar = !isMobile && width >= TABLET;

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', position: 'relative' }}>
      {showSidebar && Sidebar}
      {!showSidebar && sidebarOpen && (
        <>
          <div
            onClick={() => setSidebarOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50 }}
          />
          <div style={{
            position: 'fixed', top: 0, left: 0, bottom: 0,
            width: isMobile ? '85%' : 280, maxWidth: 320, zIndex: 51,
            boxShadow: '4px 0 24px rgba(0,0,0,0.4)',
          }}>
            {Sidebar}
          </div>
        </>
      )}
      {Main}

      {showAdd && (
        <div
          onClick={() => setShowAdd(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
            padding: 16,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 12,
              padding: 24, width: '100%', maxWidth: 480,
              display: 'flex', flexDirection: 'column', gap: 12,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>새 북마크</div>
            <input
              value={newUrl}
              onChange={e => setNewUrl(e.target.value)}
              placeholder="URL (https://...)"
              autoFocus
              style={{
                padding: '10px 12px', background: BG, border: `1px solid ${BORDER}`,
                borderRadius: 6, color: TEXT, fontSize: 14, outline: 'none',
              }}
            />
            <input
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              placeholder="제목 (비우면 URL)"
              style={{
                padding: '10px 12px', background: BG, border: `1px solid ${BORDER}`,
                borderRadius: 6, color: TEXT, fontSize: 14, outline: 'none',
              }}
            />
            <input
              value={newTags}
              onChange={e => setNewTags(e.target.value)}
              placeholder="태그 (쉼표 구분, 예: dev, news)"
              style={{
                padding: '10px 12px', background: BG, border: `1px solid ${BORDER}`,
                borderRadius: 6, color: TEXT, fontSize: 14, outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button
                onClick={() => setShowAdd(false)}
                style={{
                  flex: 1, padding: '10px', background: 'transparent',
                  border: `1px solid ${BORDER}`, color: TEXT, borderRadius: 6,
                  cursor: 'pointer', fontSize: 14,
                }}
              >취소</button>
              <button
                onClick={addBookmark}
                style={{
                  flex: 2, padding: '10px', background: ACCENT, border: 'none',
                  color: '#fff', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600,
                }}
              >추가</button>
            </div>
          </div>
        </div>
      )}

      {showHelp && (
        <div
          onClick={() => setShowHelp(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
            padding: 16,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 12,
              padding: 24, width: '100%', maxWidth: 560, maxHeight: '85vh', overflowY: 'auto',
              fontSize: 13, lineHeight: 1.7,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                🧩 크롬 확장 사용법
              </div>
              <button
                onClick={() => setShowHelp(false)}
                style={{ background: 'transparent', border: 'none', color: MUTED, fontSize: 20, cursor: 'pointer' }}
              >×</button>
            </div>

            <div style={{ color: '#cbd5e1' }}>
              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                1️⃣ 다운로드
              </h3>
              <p style={{ marginBottom: 16, paddingLeft: 12 }}>
                ⬆️ 위 <strong>"크롬 확장 다운로드"</strong> 버튼 → ZIP 파일 받기 → 압축 풀기
              </p>

              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                2️⃣ 크롬에 설치
              </h3>
              <ol style={{ paddingLeft: 32, marginBottom: 16 }}>
                <li>주소창에 <code style={{ background: BG, padding: '2px 6px', borderRadius: 3 }}>chrome://extensions</code> 입력</li>
                <li>우측 상단 <strong>"개발자 모드"</strong> 토글 ON</li>
                <li><strong>"압축해제된 확장 프로그램 로드"</strong> 클릭</li>
                <li>방금 압축 푼 폴더 선택</li>
                <li>툴바에 🔖 아이콘 등장</li>
              </ol>

              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                3️⃣ 인증 (자동)
              </h3>
              <p style={{ marginBottom: 16, paddingLeft: 12 }}>
                현재 페이지에 로그인되어 있으면 <strong>자동 인식</strong>. API Key 입력 불필요.
              </p>

              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                🎯 4가지 저장 방법
              </h3>
              <div style={{ paddingLeft: 12, marginBottom: 16 }}>
                <div style={{ marginBottom: 10, padding: 10, background: BG, borderRadius: 6, border: `1px solid ${BORDER}` }}>
                  <strong>1. 페이지의 🔖 플로팅 버튼</strong> (가장 편함)<br />
                  <span style={{ color: MUTED, fontSize: 12 }}>모든 웹페이지 우측 하단에 표시 · 드래그로 이동 가능</span>
                </div>
                <div style={{ marginBottom: 10, padding: 10, background: BG, borderRadius: 6, border: `1px solid ${BORDER}` }}>
                  <strong>2. 단축키 <code style={{ background: PANEL, padding: '2px 6px', borderRadius: 3 }}>Ctrl+Shift+B</code></strong><br />
                  <span style={{ color: MUTED, fontSize: 12 }}>키보드만으로 즉시 저장 (Mac: ⌘+Shift+B)</span>
                </div>
                <div style={{ marginBottom: 10, padding: 10, background: BG, borderRadius: 6, border: `1px solid ${BORDER}` }}>
                  <strong>3. 우클릭 메뉴</strong><br />
                  <span style={{ color: MUTED, fontSize: 12 }}>페이지 / 링크 / 선택한 텍스트 우클릭 → "AKL Bookmark에 저장"</span>
                </div>
                <div style={{ marginBottom: 10, padding: 10, background: BG, borderRadius: 6, border: `1px solid ${BORDER}` }}>
                  <strong>4. 툴바 아이콘 클릭</strong><br />
                  <span style={{ color: MUTED, fontSize: 12 }}>주소창 옆 🔖 아이콘 한 번 클릭</span>
                </div>
              </div>

              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                ✨ 시각적 피드백
              </h3>
              <ul style={{ paddingLeft: 32, marginBottom: 16 }}>
                <li>🔖 → ⏳ (저장 중) → ✓ (성공, 초록)</li>
                <li>⚠ (이미 저장됨, 빨강)</li>
                <li>❌ (실패 — 로그인 필요 등)</li>
                <li>툴바 아이콘에 ✓ 배지 1.5초</li>
              </ul>

              <h3 style={{ color: ACCENT, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
                ⚙️ 설정 변경
              </h3>
              <p style={{ marginBottom: 16, paddingLeft: 12 }}>
                툴바 아이콘 <strong>우클릭</strong> → "옵션":<br />
                <span style={{ color: MUTED }}>• 플로팅 버튼 켜기/끄기<br />• API Key (선택)</span>
              </p>

              <div style={{
                padding: 12, background: 'rgba(99, 102, 241, 0.1)',
                border: `1px solid rgba(99, 102, 241, 0.3)`, borderRadius: 6,
                fontSize: 12, color: '#a5b4fc',
              }}>
                💡 <strong>팁</strong>: 플로팅 버튼이 거슬리면 호버 시 우상단 × 클릭으로 임시 숨김.<br />
                완전히 끄려면 옵션에서 "플로팅 버튼 표시" 체크 해제.
              </div>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              style={{
                marginTop: 20, padding: '10px 20px', background: ACCENT, border: 'none',
                color: '#fff', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 600,
                width: '100%',
              }}
            >확인</button>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24,
          padding: '10px 18px', borderRadius: 8,
          background: toast.ok ? '#059669' : '#dc2626', color: '#fff',
          fontSize: 13, boxShadow: '0 4px 16px rgba(0,0,0,0.3)', zIndex: 200,
        }}>{toast.msg}</div>
      )}
    </div>
  );
}

function FolderItem({ label, color, count, active, onClick }: {
  label: string; color?: string; count?: number; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%', padding: '8px 12px',
        background: active ? '#1e293b' : 'transparent',
        border: 'none', borderRadius: 6,
        color: active ? '#fff' : '#cbd5e1',
        textAlign: 'left', cursor: 'pointer', fontSize: 13,
        display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2,
      }}
    >
      {color && <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />}
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      {count !== undefined && count > 0 && (
        <span style={{ fontSize: 10, color: '#64748b' }}>{count}</span>
      )}
    </button>
  );
}
