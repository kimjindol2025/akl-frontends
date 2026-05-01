import { NextRequest, NextResponse } from 'next/server';

const BASE = 'http://localhost:39021';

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
  // community 백엔드는 /api/ 없이 /rooms/... 직접 사용
  const url = `${BASE}/${path}${search ? `?${search}` : ''}`;
  const authHeader = getAuthHeader(req);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authHeader) headers['Authorization'] = authHeader;

  let body: string | undefined;
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    try { body = JSON.stringify(await req.json()); } catch { body = undefined; }
  }
  try {
    const res = await fetch(url, { method, headers, body });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: '백엔드 연결 실패' }, { status: 502 });
  }
}

export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'GET');
}
export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'POST');
}
export async function PUT(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'PUT');
}
export async function DELETE(req: NextRequest, { params }: { params: { path: string[] } }) {
  return proxy(req, params.path, 'DELETE');
}
