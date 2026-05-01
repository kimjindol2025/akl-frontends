/**
 * AKL 공통 API 프록시 헬퍼 — Next.js Route Handler용
 * 
 * 쿠키(akl_token)를 백엔드로 포워딩하여 SSO 인증 유지
 */

export function makeProxy(backendBase: string) {
  return async function proxyRequest(req: Request, pathSegments: string[]): Promise<Response> {
    const url = new URL(req.url);
    const backendPath = '/' + pathSegments.join('/');
    const targetUrl = backendBase + backendPath + url.search;

    const headers = new Headers();

    // 쿠키 포워딩 (akl_token SSO)
    const cookie = req.headers.get('cookie');
    if (cookie) headers.set('cookie', cookie);

    // Content-Type 포워딩 (multipart 포함)
    const ct = req.headers.get('content-type');
    if (ct && !ct.includes('multipart')) headers.set('content-type', ct);

    // Authorization 포워딩 (직접 토큰 사용하는 경우도 지원)
    const auth = req.headers.get('authorization');
    if (auth) headers.set('authorization', auth);

    const hasBody = ['POST', 'PUT', 'PATCH'].includes(req.method);

    const backendRes = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody ? req.body : undefined,
      // @ts-ignore
      duplex: hasBody ? 'half' : undefined,
    });

    const resHeaders = new Headers();
    resHeaders.set('content-type', backendRes.headers.get('content-type') || 'application/json');

    // 백엔드 Set-Cookie 포워딩 (akl_token 갱신)
    const setCookie = backendRes.headers.get('set-cookie');
    if (setCookie) resHeaders.set('set-cookie', setCookie);

    return new Response(backendRes.body, {
      status: backendRes.status,
      headers: resHeaders,
    });
  };
}
