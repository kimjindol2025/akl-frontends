import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const body = await req.text();
  const res = await fetch('http://localhost:39000/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
  const data = await res.json();
  return Response.json(data, { status: res.status });
}
