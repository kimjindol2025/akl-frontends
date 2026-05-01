'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';

interface FileItem {
  fileId: string;
  filename: string;
  size: number;
  createdAt: string;
  mime?: string;
  folderId?: string;
}

interface FolderItem {
  folderId: string;
  name: string;
  parentId: string;
  createdAt: string;
}

interface BreadcrumbItem {
  id: string;
  name: string;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ' ' + sizes[i];
}

function formatDate(d: string): string {
  try { return new Date(d).toLocaleString('ko-KR'); } catch { return d; }
}

function fileIcon(mime?: string, name?: string): string {
  const m = mime || '';
  const ext = (name || '').split('.').pop()?.toLowerCase() || '';
  if (m.startsWith('image/')) return '🖼️';
  if (m.startsWith('video/')) return '🎬';
  if (m.startsWith('audio/')) return '🎵';
  if (m.includes('pdf')) return '📕';
  if (['zip','rar','7z','tar'].includes(ext)) return '📦';
  if (['xls','xlsx','csv'].includes(ext)) return '📊';
  if (['ppt','pptx'].includes(ext)) return '📋';
  if (['doc','docx'].includes(ext)) return '📝';
  if (['txt','md','log'].includes(ext)) return '📄';
  if (['js','ts','py','go','java','c','cpp','html','css','json'].includes(ext)) return '💻';
  return '📄';
}

function FolderIcon({ selected }: { selected: boolean }) {
  return <span style={{ fontSize: 40, lineHeight: 1, marginBottom: 6, display: 'block', filter: selected ? 'brightness(1.4)' : 'none' }}>📁</span>;
}

function ActionButtons({ f, onDelete }: { f: FileItem; onDelete: (id: string) => void }) {
  return (
    <>
      <a href={`/api/storage/files/${f.fileId}`} target="_blank"
        style={{ padding:'5px 10px', background:'rgba(137,180,250,0.1)', color:'#89b4fa', border:'1px solid rgba(137,180,250,0.3)', borderRadius:6, fontSize:12, textDecoration:'none' }}>
        ⬇️
      </a>
      <button onClick={() => onDelete(f.fileId)}
        style={{ padding:'5px 10px', background:'rgba(243,139,168,0.1)', color:'#f38ba8', border:'1px solid rgba(243,139,168,0.3)', borderRadius:6, fontSize:12, cursor:'pointer' }}>
        🗑️
      </button>
    </>
  );
}

export default function FilesPage() {
  const router = useRouter();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [allFolders, setAllFolders] = useState<FolderItem[]>([]);
  const [stats, setStats] = useState<{ totalFiles: number; totalSize: number; totalFolders: number; quotaMb: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [drag, setDrag] = useState(false);
  const [ctx, setCtx] = useState<{ x: number; y: number; type: 'file' | 'folder'; item: FileItem | FolderItem } | null>(null);
  const [currentFolder, setCurrentFolder] = useState<string>('root');
  const [breadcrumb, setBreadcrumb] = useState<BreadcrumbItem[]>([{ id: 'root', name: '내 파일' }]);
  const [newFolderMode, setNewFolderMode] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newFolderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' }).then(r => {
      if (!r.ok) router.replace('/login');
      else { fetchAll(); fetchStats(); }
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const close = () => setCtx(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    if (newFolderMode) newFolderInputRef.current?.focus();
  }, [newFolderMode]);

  async function fetchAll(folderId = currentFolder) {
    setLoading(true);
    try {
      const [fRes, dRes] = await Promise.all([
        fetch(`/api/storage/files?folderId=${folderId}`, { credentials: 'include' }),
        fetch('/api/storage/folders', { credentials: 'include' }),
      ]);
      const [fData, dData] = await Promise.all([fRes.json(), dRes.json()]);
      setFiles(Array.isArray(fData.data) ? fData.data : []);
      const allF: FolderItem[] = Array.isArray(dData.data) ? dData.data : [];
      setAllFolders(allF);
      setFolders(allF.filter(f => f.parentId === folderId));
    } finally { setLoading(false); }
  }

  async function fetchStats() {
    try {
      const r = await fetch('/api/storage/stats', { credentials: 'include' });
      const d = await r.json();
      if (d.success) setStats(d.data);
    } catch {}
  }

  function navigateTo(folderId: string, folderName: string) {
    const idx = breadcrumb.findIndex(b => b.id === folderId);
    let newCrumb: BreadcrumbItem[];
    if (idx >= 0) {
      newCrumb = breadcrumb.slice(0, idx + 1);
    } else {
      newCrumb = [...breadcrumb, { id: folderId, name: folderName }];
    }
    setBreadcrumb(newCrumb);
    setCurrentFolder(folderId);
    setSelected(new Set());
    fetchAll(folderId);
  }

  async function createFolder() {
    const name = newFolderName.trim();
    if (!name) { setNewFolderMode(false); return; }
    const r = await fetch('/api/storage/folders', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parentId: currentFolder }),
    });
    const d = await r.json();
    setNewFolderMode(false);
    setNewFolderName('');
    if (r.ok) { fetchAll(currentFolder); fetchStats(); }
    else setToast({ msg: d.error || '폴더 생성 실패', ok: false });
  }

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const r = await fetch('/api/storage/upload', {
        method: 'POST', credentials: 'include', body: form,
        headers: { 'X-Folder-Id': currentFolder },
      });
      const d = await r.json();
      if (!r.ok) { setToast({ msg: d.error || '업로드 실패', ok: false }); return; }
      setToast({ msg: `✓ ${file.name} 업로드 완료`, ok: true });
      fetchAll(currentFolder); fetchStats();
    } catch { setToast({ msg: '네트워크 오류', ok: false }); }
    finally { setUploading(false); }
  }

  async function handleDeleteFile(fileId: string) {
    const r = await fetch(`/api/storage/files/${fileId}`, { method: 'DELETE', credentials: 'include' });
    if (r.ok) { setSelected(s => { const n = new Set(s); n.delete(fileId); return n; }); fetchAll(currentFolder); fetchStats(); }
    else setToast({ msg: '삭제 실패', ok: false });
  }

  async function handleDeleteFolder(folderId: string) {
    const r = await fetch(`/api/storage/folders/${folderId}`, { method: 'DELETE', credentials: 'include' });
    if (r.ok) { fetchAll(currentFolder); fetchStats(); }
    else setToast({ msg: '폴더 삭제 실패', ok: false });
  }

  async function deleteSelected() {
    if (!selected.size) return;
    if (!confirm(`${selected.size}개 항목을 삭제하시겠습니까?`)) return;
    await Promise.all(Array.from(selected).map(id => handleDeleteFile(id)));
    setSelected(new Set());
  }

  function toggleSelect(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setDrag(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  function onCtxFile(e: React.MouseEvent, item: FileItem) {
    e.preventDefault(); e.stopPropagation();
    setCtx({ x: e.clientX, y: e.clientY, type: 'file', item });
  }

  function onCtxFolder(e: React.MouseEvent, item: FolderItem) {
    e.preventDefault(); e.stopPropagation();
    setCtx({ x: e.clientX, y: e.clientY, type: 'folder', item });
  }

  const selCount = selected.size;
  const selSize = files.filter(f => selected.has(f.fileId)).reduce((a, f) => a + (f.size || 0), 0);
  const th: React.CSSProperties = { padding: '10px 16px', color: '#64748b', fontSize: 12, fontWeight: 600, textAlign: 'left', borderBottom: '1px solid #313244' };
  const td: React.CSSProperties = { padding: '10px 16px', color: '#cdd6f4', fontSize: 13, borderBottom: '1px solid #1e1e2e' };

  return (
    <div className="win-wrap" onClick={() => { setSelected(new Set()); setCtx(null); }}>
      <input ref={fileInputRef} type="file" className="hidden-input"
        onChange={(e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) uploadFile(f); e.target.value = ''; }} />

      {/* 타이틀바 */}
      <div className="titlebar">
        <span className="titlebar-icon">🗂️</span>
        <span className="titlebar-title">파일 탐색기 — AKL Storage</span>
        <div className="titlebar-btns">
          <button className="titlebar-btn">─</button>
          <button className="titlebar-btn">□</button>
          <button className="titlebar-btn close"
            onClick={() => { fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); router.replace('/login'); }}>✕</button>
        </div>
      </div>

      {/* 툴바 */}
      <div className="toolbar">
        <button className="tb-btn primary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {uploading ? '⏳' : '⬆️'} <span className="label">{uploading ? '업로드 중...' : '업로드'}</span>
        </button>
        <button className="tb-btn" onClick={() => { setNewFolderMode(true); setNewFolderName('새 폴더'); }}>
          📁 <span className="label">새 폴더</span>
        </button>
        <div className="tb-sep" />
        <button className="tb-btn danger" disabled={selCount === 0} onClick={deleteSelected}>
          🗑️ <span className="label">삭제{selCount > 0 ? ` (${selCount})` : ''}</span>
        </button>
        <button className="tb-btn" disabled={selCount !== 1}
          onClick={() => { const f = files.find(x => selected.has(x.fileId)); if (f) window.open(`/api/storage/files/${f.fileId}`, '_blank'); }}>
          ⬇️ <span className="label">다운로드</span>
        </button>
        <div className="tb-sep" />
        <div className="tb-spacer" />
        {stats && (() => {
          const usedMb = stats.totalSize / 1048576;
          const quotaMb = stats.quotaMb || 100;
          const pct = Math.min(100, Math.round(usedMb / quotaMb * 100));
          const color = pct >= 90 ? '#f38ba8' : pct >= 70 ? '#fab387' : '#a6e3a1';
          return (
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <span className="tb-info">{stats.totalFiles}개 · {stats.totalFolders}폴더</span>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <div style={{ width:80, height:6, background:'#313244', borderRadius:3, overflow:'hidden' }}>
                  <div style={{ width:`${pct}%`, height:'100%', background:color, borderRadius:3, transition:'width 0.3s' }} />
                </div>
                <span style={{ fontSize:11, color, whiteSpace:'nowrap' }}>{formatBytes(stats.totalSize)} / {quotaMb}MB</span>
              </div>
            </div>
          );
        })()}
        <div className="view-toggle">
          <button className={`vt-btn${view === 'grid' ? ' active' : ''}`} onClick={e => { e.stopPropagation(); setView('grid'); }}>⊞</button>
          <button className={`vt-btn${view === 'list' ? ' active' : ''}`} onClick={e => { e.stopPropagation(); setView('list'); }}>☰</button>
        </div>
      </div>

      {/* 주소바 (브레드크럼) */}
      <div className="addrbar">
        <button className="addr-nav" disabled={breadcrumb.length <= 1}
          onClick={() => { if (breadcrumb.length > 1) { const prev = breadcrumb[breadcrumb.length - 2]; navigateTo(prev.id, prev.name); } }}>‹</button>
        <button className="addr-nav">›</button>
        <div className="addr-path">
          {breadcrumb.map((b, i) => (
            <span key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {i > 0 && <span className="addr-sep">›</span>}
              <span
                className={i === breadcrumb.length - 1 ? 'addr-cur' : 'addr-crumb'}
                style={{ cursor: i < breadcrumb.length - 1 ? 'pointer' : 'default' }}
                onClick={() => i < breadcrumb.length - 1 && navigateTo(b.id, b.name)}>
                {i === 0 ? '🗂️ ' : ''}{b.name}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 컨텐츠 */}
      <div className="content"
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}>

        {/* 드롭존 */}
        <div className={`dropzone${drag ? ' drag' : ''}`} onClick={() => fileInputRef.current?.click()}>
          <div className="dropzone-icon">{drag ? '📂' : '⬆️'}</div>
          <div className="dropzone-text">
            {drag ? '여기에 놓으세요' : <><span>파일 선택</span> 또는 끌어다 놓기</>}
          </div>
        </div>

        {loading ? (
          <div className="empty-state"><div className="empty-icon">⏳</div><div className="empty-text">로딩 중...</div></div>
        ) : view === 'grid' ? (

          /* ── 아이콘 그리드 ── */
          <div className="file-grid">
            {/* 새 폴더 입력 */}
            {newFolderMode && (
              <div className="file-icon-item selected" onClick={e => e.stopPropagation()}>
                <span style={{ fontSize: 40, lineHeight: 1, marginBottom: 6, display: 'block' }}>📁</span>
                <input ref={newFolderInputRef} value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') { setNewFolderMode(false); setNewFolderName(''); } }}
                  onBlur={createFolder}
                  style={{ width: '100%', background: '#1e1e2e', border: '1px solid #89b4fa', borderRadius: 4, color: '#cdd6f4', fontSize: 11, padding: '2px 4px', textAlign: 'center' }} />
              </div>
            )}
            {/* 폴더 */}
            {folders.map(f => (
              <div key={f.folderId}
                className={`file-icon-item${selected.has(f.folderId) ? ' selected' : ''}`}
                onClick={e => { e.stopPropagation(); navigateTo(f.folderId, f.name); }}
                onContextMenu={e => onCtxFolder(e, f)}>
                <FolderIcon selected={selected.has(f.folderId)} />
                <div className="file-icon-name">{f.name}</div>
              </div>
            ))}
            {/* 파일 */}
            {files.map(f => (
              <div key={f.fileId}
                className={`file-icon-item${selected.has(f.fileId) ? ' selected' : ''}`}
                onClick={e => toggleSelect(f.fileId, e)}
                onDoubleClick={() => window.open(`/api/storage/files/${f.fileId}`, '_blank')}
                onContextMenu={e => onCtxFile(e, f)}>
                <div className="file-icon-emoji">{fileIcon(f.mime, f.filename)}</div>
                <div className="file-icon-name">{f.filename}</div>
              </div>
            ))}
            {!newFolderMode && folders.length === 0 && files.length === 0 && (
              <div style={{ gridColumn: '1/-1', padding: 40, textAlign: 'center', color: '#6c7086', fontSize: 14 }}>폴더가 비어있습니다</div>
            )}
          </div>

        ) : (

          /* ── 리스트 뷰 ── */
          <div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>
                <th style={th}>이름</th>
                <th style={{ ...th, width: 80 }}>크기</th>
                <th style={{ ...th, width: 160 }}>날짜</th>
                <th style={{ ...th, width: 80, textAlign: 'right' }}></th>
              </tr></thead>
              <tbody>
                {newFolderMode && (
                  <tr onClick={e => e.stopPropagation()}>
                    <td style={td} colSpan={4}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span>📁</span>
                        <input ref={newFolderInputRef} value={newFolderName}
                          onChange={e => setNewFolderName(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') createFolder(); if (e.key === 'Escape') { setNewFolderMode(false); setNewFolderName(''); } }}
                          onBlur={createFolder}
                          style={{ background: '#1e1e2e', border: '1px solid #89b4fa', borderRadius: 4, color: '#cdd6f4', fontSize: 13, padding: '3px 8px' }} />
                      </div>
                    </td>
                  </tr>
                )}
                {folders.map(f => (
                  <tr key={f.folderId}
                    className={`file-list-item${selected.has(f.folderId) ? ' selected' : ''}`}
                    onClick={e => { e.stopPropagation(); navigateTo(f.folderId, f.name); }}
                    onContextMenu={e => onCtxFolder(e, f)}>
                    <td style={td}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span>📁</span>{f.name}</span></td>
                    <td style={{ ...td, color: '#6c7086' }}>—</td>
                    <td style={{ ...td, color: '#6c7086' }}>{formatDate(f.createdAt)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>
                      <button onClick={e => { e.stopPropagation(); handleDeleteFolder(f.folderId); }}
                        style={{ padding: '3px 8px', background: 'rgba(243,139,168,0.1)', color: '#f38ba8', border: '1px solid rgba(243,139,168,0.3)', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}>
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
                {files.map(f => (
                  <tr key={f.fileId}
                    className={`file-list-item${selected.has(f.fileId) ? ' selected' : ''}`}
                    onClick={e => toggleSelect(f.fileId, e)}
                    onDoubleClick={() => window.open(`/api/storage/files/${f.fileId}`, '_blank')}
                    onContextMenu={e => onCtxFile(e, f)}>
                    <td style={{ ...td, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span>{fileIcon(f.mime, f.filename)}</span>{f.filename}</span>
                    </td>
                    <td style={{ ...td, color: '#6c7086', whiteSpace: 'nowrap' }}>{formatBytes(f.size)}</td>
                    <td style={{ ...td, color: '#6c7086', whiteSpace: 'nowrap' }}>{formatDate(f.createdAt)}</td>
                    <td style={{ ...td, textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }} onClick={e => e.stopPropagation()}>
                        <ActionButtons f={f} onDelete={handleDeleteFile} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!newFolderMode && folders.length === 0 && files.length === 0 && (
              <div style={{ padding: 40, textAlign: 'center', color: '#6c7086', fontSize: 14 }}>폴더가 비어있습니다</div>
            )}
          </div>
        )}
      </div>

      {/* 상태바 */}
      <div className="statusbar">
        <span>{folders.length}개 폴더 · {files.length}개 파일</span>
        {selCount > 0 && <span className="status-sel">{selCount}개 선택 · {formatBytes(selSize)}</span>}
      </div>

      {/* 우클릭 메뉴 */}
      {ctx && (
        <div className="ctx-menu" style={{ left: ctx.x, top: ctx.y }} onClick={e => e.stopPropagation()}>
          {ctx.type === 'file' ? (
            <>
              <div className="ctx-item" onClick={() => { window.open(`/api/storage/files/${(ctx.item as FileItem).fileId}`, '_blank'); setCtx(null); }}>⬇️ 다운로드</div>
              <div className="ctx-item" onClick={() => { navigator.clipboard.writeText(window.location.origin + `/api/storage/files/${(ctx.item as FileItem).fileId}`); setToast({ msg: '링크 복사됨', ok: true }); setCtx(null); }}>🔗 링크 복사</div>
              <div className="ctx-sep" />
              <div className="ctx-item danger" onClick={() => { handleDeleteFile((ctx.item as FileItem).fileId); setCtx(null); }}>🗑️ 삭제</div>
            </>
          ) : (
            <>
              <div className="ctx-item" onClick={() => { navigateTo((ctx.item as FolderItem).folderId, (ctx.item as FolderItem).name); setCtx(null); }}>📂 열기</div>
              <div className="ctx-sep" />
              <div className="ctx-item danger" onClick={() => { handleDeleteFolder((ctx.item as FolderItem).folderId); setCtx(null); }}>🗑️ 삭제</div>
            </>
          )}
        </div>
      )}

      {toast && <div className={`toast ${toast.ok ? 'ok' : 'err'}`}>{toast.msg}</div>}
    </div>
  );
}
