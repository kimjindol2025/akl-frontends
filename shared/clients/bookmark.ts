/**
 * AKL Bookmark 클라이언트 SDK
 *
 * 사용:
 *   import { bookmarkClient } from '@/shared/clients/bookmark';
 *   const recent = await bookmarkClient.recent(5);
 *   const stats = await bookmarkClient.stats();
 *   const results = await bookmarkClient.search('react');
 *
 *   // 서버↔서버 (read-only API Key)
 *   const ro = createBookmarkClient({ apiKey: process.env.AKL_BOOKMARK_RO_KEY });
 *   const list = await ro.list({ tag: 'dev' });
 */

export interface Folder { id: string; parentId: string; name: string; color: string; }

export interface Bookmark {
  id: string; userId: string; folderId: string;
  url: string; title: string; description: string;
  tags: string[]; favicon?: string;
  source?: string; sourceId?: string;
  createdAt: string; updatedAt: string;
}

export interface CaptureInput {
  url: string;
  title?: string;
  description?: string;
  tags?: string[];
  folderId?: string;
  favicon?: string;
  source?: string;
  sourceId?: string;
}

export interface BookmarkStats {
  total: number;
  totalTags: number;
  totalFolders: number;
}

export interface BookmarkClientOptions {
  baseUrl?: string;
  apiKey?: string;
  credentials?: 'include' | 'same-origin' | 'omit';
}

export type Scope = 'read-only' | 'read-write';

export interface ApiKey {
  id: string;
  name: string;
  scope: Scope;
  key: string;
  createdAt: string;
}

export interface BookmarkClient {
  // 읽기
  list(opts?: { folderId?: string; q?: string; tag?: string }): Promise<Bookmark[]>;
  get(id: string): Promise<Bookmark | null>;
  recent(limit?: number): Promise<Bookmark[]>;
  search(q: string, limit?: number): Promise<Bookmark[]>;
  byUrl(url: string): Promise<Bookmark[]>;
  stats(): Promise<BookmarkStats>;
  tags(): Promise<Record<string, number>>;
  folders(): Promise<Folder[]>;

  // 쓰기
  capture(input: CaptureInput): Promise<Bookmark>;
  create(input: Required<Pick<CaptureInput, 'url'>> & CaptureInput): Promise<Bookmark>;
  update(id: string, patch: Partial<CaptureInput>): Promise<Bookmark>;
  delete(id: string): Promise<void>;

  // 폴더
  createFolder(input: { name: string; color?: string; parentId?: string }): Promise<Folder>;
  deleteFolder(id: string): Promise<void>;

  // API Key 관리
  listKeys(): Promise<ApiKey[]>;
  createKey(input: { name: string; scope?: Scope }): Promise<ApiKey>;
  deleteKey(id: string): Promise<void>;
}

const DEFAULT_BASE = 'https://bookmark.akl.kr';

export function createBookmarkClient(opts: BookmarkClientOptions = {}): BookmarkClient {
  const baseUrl = opts.baseUrl || DEFAULT_BASE;
  const credentials = opts.credentials || 'include';

  function headers(extra: Record<string, string> = {}): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json', ...extra };
    if (opts.apiKey) h['X-API-Key'] = opts.apiKey;
    return h;
  }

  async function unwrap<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data.data as T;
  }

  async function get<T>(path: string, params?: Record<string, string | number>): Promise<T> {
    const qs = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null) qs.set(k, String(v));
      }
    }
    const q = qs.toString();
    const res = await fetch(`${baseUrl}${path}${q ? '?' + q : ''}`, {
      headers: headers(), credentials,
    });
    return unwrap<T>(res);
  }

  async function send<T>(method: string, path: string, body?: any): Promise<T> {
    const res = await fetch(`${baseUrl}${path}`, {
      method, headers: headers(), credentials,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return unwrap<T>(res);
  }

  return {
    list: (o = {}) => get<Bookmark[]>('/api/bookmarks', o as any),
    get: async (id) => {
      try { return await get<Bookmark>(`/api/bookmarks/${encodeURIComponent(id)}`); }
      catch (e: any) { if (String(e.message).includes('찾을 수 없') || String(e.message).includes('없음')) return null; throw e; }
    },
    recent: (limit = 5) => get<Bookmark[]>('/api/recent', { limit }),
    search: (q, limit = 10) => get<Bookmark[]>('/api/search', { q, limit }),
    byUrl: (url) => get<Bookmark[]>('/api/by-url', { url }),
    stats: () => get<BookmarkStats>('/api/stats'),
    tags: () => get<Record<string, number>>('/api/tags'),
    folders: () => get<Folder[]>('/api/folders'),

    capture: (input) => send<Bookmark>('POST', '/api/capture', input),
    create: (input) => send<Bookmark>('POST', '/api/bookmarks', input),
    update: (id, patch) => send<Bookmark>('PUT', `/api/bookmarks/${encodeURIComponent(id)}`, patch),
    delete: async (id) => { await send('DELETE', `/api/bookmarks/${encodeURIComponent(id)}`); },

    createFolder: (input) => send<Folder>('POST', '/api/folders', input),
    deleteFolder: async (id) => { await send('DELETE', `/api/folders/${encodeURIComponent(id)}`); },

    listKeys: () => get<ApiKey[]>('/api/keys'),
    createKey: (input) => send<ApiKey>('POST', '/api/keys', input),
    deleteKey: async (id) => { await send('DELETE', `/api/keys/${encodeURIComponent(id)}`); },
  };
}

// 브라우저 기본 클라이언트 (쿠키 SSO)
export const bookmarkClient = createBookmarkClient();
