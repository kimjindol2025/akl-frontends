import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const cookie = req.headers.get('cookie') || '';
  const res = await fetch('http://localhost:39000/api/auth/logout', {
    method: 'POST',
    headers: { cookie },
  });
  const response = Response.json({ success: true });
  // 쿠키 삭제 헤더 포워딩
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) response.headers.set('set-cookie', setCookie);
  return response;
}
