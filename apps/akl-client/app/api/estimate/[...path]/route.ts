import { NextRequest, NextResponse } from 'next/server';
const BASE = 'http://localhost:39012';
function getAuth(req: NextRequest) {
  const a = req.headers.get('authorization') || '';
  if (a.startsWith('Bearer ') && a.length > 8) return a;
  const c = req.cookies.get('akl_token')?.value || '';
  return c ? `Bearer ${c}` : '';
}
async function proxy(req: NextRequest, segs: string[], method: string) {
  const url = `${BASE}/api/${segs.join('/')}${req.nextUrl.search}`;
  const headers: Record<string,string> = { 'Content-Type': 'application/json' };
  const auth = getAuth(req);
  if (auth) headers['Authorization'] = auth;
  let body: string | undefined;
  if (['POST','PUT','PATCH'].includes(method)) {
    try { body = JSON.stringify(await req.json()); } catch {}
  }
  try {
    const res = await fetch(url, { method, headers, body });
    return NextResponse.json(await res.json(), { status: res.status });
  } catch { return NextResponse.json({ error: '연결 실패' }, { status: 502 }); }
}
export async function GET(req: NextRequest, { params }: { params: { path: string[] } }) { return proxy(req, params.path, 'GET'); }
export async function POST(req: NextRequest, { params }: { params: { path: string[] } }) { return proxy(req, params.path, 'POST'); }
export async function PUT(req: NextRequest, { params }: { params: { path: string[] } }) { return proxy(req, params.path, 'PUT'); }
export async function DELETE(req: NextRequest, { params }: { params: { path: string[] } }) { return proxy(req, params.path, 'DELETE'); }
