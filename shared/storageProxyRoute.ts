/**
 * AKL Storage 프록시 라우트 템플릿
 *
 * 각 앱에서 복사 후 serviceId만 바꿔서 사용:
 *   /app/api/storage/[...path]/route.ts
 *
 * serviceId = 'akl-estimate', 'akl-crm', 'akl-project' 등
 */

import { NextRequest, NextResponse } from 'next/server';

const STORAGE_BASE = 'http://localhost:39001';
const SERVICE_ID = 'akl-REPLACE_ME'; // ← 앱 이름으로 변경

function getAuthHeader(req: NextRequest): string {
  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Bearer ') && auth.length > 8) return auth;
  const cookie = req.cookies.get('akl_token')?.value || '';
  if (cookie) return `Bearer ${cookie}`;
  return '';
}

async function proxy(req: NextRequest, segments: string[], method: string) {
  const path = segments.join('/');
  const search = req.nextUrl.searchParams.toString();
  const url = `${STORAGE_BASE}/api/storage/${path}${search ? `?${search}` : ''}`;
  const authHeader = getAuthHeader(req);

  const headers: Record<string, string> = {
    'X-Service-Id': SERVICE_ID,
  };
  if (authHeader) headers['Authorization'] = authHeader;

  const folderId = req.headers.get('x-folder-id');
  if (folderId) headers['X-Folder-Id'] = folderId;

  let body: BodyInit | undefined;
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    const ct = req.headers.get('content-type') || '';
    if (ct.includes('multipart/form-data')) {
      try {
        const formData = await req.formData();
        const file = formData.get('file') as File | null;
        if (file) {
          body = await file.arrayBuffer();
          headers['Content-Type'] = file.type || 'application/octet-stream';
          headers['X-Filename'] = Buffer.from(file.name).toString('base64');
        }
      } catch (e) {
        return NextResponse.json({ error: 'formData 파싱 실패: ' + String(e) }, { status: 400 });
      }
    } else {
      headers['Content-Type'] = 'application/json';
      try { body = JSON.stringify(await req.json()); } catch { body = undefined; }
    }
  }

  try {
    const res = await fetch(url, { method, headers, body });
    const resCt = res.headers.get('content-type') || '';
    if (resCt.includes('application/json') || resCt === '') {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }
    const blob = await res.blob();
    const respHeaders: Record<string, string> = { 'Content-Type': resCt };
    const cd = res.headers.get('content-disposition');
    if (cd) respHeaders['Content-Disposition'] = cd;
    return new NextResponse(blob, { status: res.status, headers: respHeaders });
  } catch (e) {
    return NextResponse.json({ error: '스토리지 연결 실패: ' + String(e) }, { status: 502 });
  }
}

export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'GET');
}
export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'POST');
}
export async function DELETE(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'DELETE');
}
