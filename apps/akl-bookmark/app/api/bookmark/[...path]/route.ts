import { NextRequest, NextResponse } from 'next/server';

const BASE = 'http://localhost:39035';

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
  const url = `${BASE}/api/${path}${search ? `?${search}` : ''}`;
  const authHeader = getAuthHeader(req);

  const headers: Record<string, string> = {};
  if (authHeader) headers['Authorization'] = authHeader;

  let body: BodyInit | undefined;
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    headers['Content-Type'] = 'application/json';
    try { body = JSON.stringify(await req.json()); } catch { body = undefined; }
  }

  try {
    const res = await fetch(url, { method, headers, body });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    return NextResponse.json({ error: '백엔드 연결 실패: ' + String(e) }, { status: 502 });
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
