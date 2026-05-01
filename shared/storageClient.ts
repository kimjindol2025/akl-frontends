/**
 * AKL Storage 공유 클라이언트
 *
 * 사용법 (각 앱의 API 라우트에서):
 *   import { uploadFile, listFiles, deleteFile, getFileUrl } from '@shared/storageClient';
 *
 * 각 앱에서 /app/api/storage/[...path]/route.ts 프록시 필요
 */

const STORAGE_BASE = 'http://localhost:39001';

export interface StorageFile {
  fileId: string;
  filename: string;
  size: number;
  mime: string;
  folderId: string;
  serviceId: string;
  url: string;
  createdAt: string;
}

export interface UploadResult {
  fileId: string;
  filename: string;
  size: number;
  mime: string;
  url: string;
}

/** 서버→서버: 파일 업로드 (Next.js API route 내부에서 사용) */
export async function uploadFileServer(
  fileBuffer: Buffer | ArrayBuffer,
  filename: string,
  mime: string,
  token: string,
  opts?: { folderId?: string; serviceId?: string }
): Promise<UploadResult> {
  const res = await fetch(`${STORAGE_BASE}/api/storage/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': mime,
      'X-Filename': Buffer.from(filename).toString('base64'),
      'X-Folder-Id': opts?.folderId || 'root',
      'X-Service-Id': opts?.serviceId || 'unknown',
    },
    body: fileBuffer,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '업로드 실패');
  return data.data;
}

/** 서버→서버: 파일 목록 조회 */
export async function listFilesServer(
  token: string,
  opts?: { folderId?: string; serviceId?: string }
): Promise<StorageFile[]> {
  const params = new URLSearchParams();
  if (opts?.folderId) params.set('folderId', opts.folderId);
  if (opts?.serviceId) params.set('serviceId', opts.serviceId);
  const res = await fetch(`${STORAGE_BASE}/api/storage/files?${params}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '조회 실패');
  return data.data || [];
}

/** 서버→서버: 파일 삭제 */
export async function deleteFileServer(fileId: string, token: string): Promise<void> {
  const res = await fetch(`${STORAGE_BASE}/api/storage/files/${fileId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || '삭제 실패');
  }
}

/** 클라이언트→프록시: 파일 업로드 (브라우저에서 각 앱 경유) */
export async function uploadFileBrowser(
  file: File,
  serviceId: string,
  opts?: { folderId?: string; proxyBase?: string }
): Promise<UploadResult> {
  const base = opts?.proxyBase || '/api/storage';
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${base}/upload`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-Service-Id': serviceId,
      'X-Folder-Id': opts?.folderId || 'root',
    },
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '업로드 실패');
  return data.data;
}

/** 클라이언트→프록시: 파일 목록 */
export async function listFilesBrowser(
  serviceId: string,
  opts?: { folderId?: string; proxyBase?: string }
): Promise<StorageFile[]> {
  const base = opts?.proxyBase || '/api/storage';
  const params = new URLSearchParams({ serviceId });
  if (opts?.folderId) params.set('folderId', opts.folderId);
  const res = await fetch(`${base}/files?${params}`, { credentials: 'include' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '조회 실패');
  return data.data || [];
}

/** 파일 다운로드 URL (각 앱 프록시 경유) */
export function getFileUrl(fileId: string, proxyBase = '/api/storage'): string {
  return `${proxyBase}/files/${fileId}`;
}
