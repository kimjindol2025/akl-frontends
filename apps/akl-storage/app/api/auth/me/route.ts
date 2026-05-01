import { NextRequest } from 'next/server';

export async function GET(req: NextRequest) {
  const cookie = req.headers.get('cookie') || '';
  const auth = req.headers.get('authorization') || '';
  const headers: Record<string, string> = {};
  if (cookie) headers['cookie'] = cookie;
  if (auth) headers['authorization'] = auth;
  const res = await fetch('http://localhost:39000/api/auth/me', { headers });
  const data = await res.json();
  return Response.json(data, { status: res.status });
}
