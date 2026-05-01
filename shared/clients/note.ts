/**
 * AKL Note 클라이언트 SDK
 *
 * 다른 AKL 앱에서 노트를 저장/조회할 때 사용.
 *
 * 사용 예 (브라우저, SSO 쿠키 자동 전송):
 *   import { noteClient } from '@/lib/note-client';
 *   await noteClient.capture({ title: '회의 메모', content: '...', source: 'calendar', sourceId: 'evt-1' });
 *
 * 사용 예 (서버↔서버, API Key 사용):
 *   const client = createNoteClient({ apiKey: process.env.AKL_NOTE_API_KEY });
 *   await client.capture({ ... });
 */

export interface CaptureNoteInput {
  title: string;
  content?: string;
  source?: string;       // 호출한 앱 식별자 (calendar, mail, bookmark 등)
  sourceId?: string;     // 원본 객체 ID (이벤트 ID, 메일 ID 등)
  sourceUrl?: string;    // 원본 링크
  tags?: string[];
  notebookId?: string;
}

export interface Note {
  id: string;
  userId: string;
  notebookId: string;
  folderId: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  source?: string;
  sourceId?: string;
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteClientOptions {
  baseUrl?: string;
  apiKey?: string;
  credentials?: 'include' | 'same-origin' | 'omit';
}

export interface NoteClient {
  capture(input: CaptureNoteInput): Promise<Note>;
  bySource(source: string, sourceId: string): Promise<Note[]>;
  list(opts?: { notebookId?: string; q?: string }): Promise<Note[]>;
  get(id: string): Promise<Note | null>;
}

const DEFAULT_BASE = 'https://note.akl.kr';

export function createNoteClient(opts: NoteClientOptions = {}): NoteClient {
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

  return {
    async capture(input) {
      const res = await fetch(`${baseUrl}/api/capture`, {
        method: 'POST', headers: headers(), credentials,
        body: JSON.stringify(input),
      });
      return unwrap<Note>(res);
    },

    async bySource(source, sourceId) {
      const res = await fetch(
        `${baseUrl}/api/by-source/${encodeURIComponent(source)}/${encodeURIComponent(sourceId)}`,
        { headers: headers(), credentials }
      );
      return unwrap<Note[]>(res);
    },

    async list(opts = {}) {
      const qs = new URLSearchParams();
      if (opts.notebookId) qs.set('notebookId', opts.notebookId);
      if (opts.q) qs.set('q', opts.q);
      const res = await fetch(`${baseUrl}/api/notes?${qs}`, {
        headers: headers(), credentials,
      });
      return unwrap<Note[]>(res);
    },

    async get(id) {
      const res = await fetch(`${baseUrl}/api/notes/${id}`, {
        headers: headers(), credentials,
      });
      if (res.status === 404) return null;
      return unwrap<Note>(res);
    },
  };
}

// 기본 클라이언트 (브라우저용 — 쿠키 SSO)
export const noteClient = createNoteClient();
