/**
 * AKL 공통 인증 모듈 — 쿠키 기반 SSO (Domain=.akl.kr)
 * 
 * 동작 방식:
 *   1. POST /api/auth/login → akl-api가 akl_token 쿠키 세팅 (Domain=.akl.kr, HttpOnly)
 *   2. 모든 서브도메인에서 쿠키 자동 공유 → 한 번 로그인으로 전체 서비스 접근
 *   3. GET /api/auth/me → 현재 세션 유저 정보 반환
 *   4. POST /api/auth/logout → 쿠키 삭제
 */

export interface AklUser {
  userId: string;
  email: string;
  name: string;
  role: string;
}

/** 현재 로그인 유저 조회 (서버사이드: cookie 포워딩, 클라이언트: credentials: include) */
export async function getMe(): Promise<AklUser | null> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.success ? data.data : null;
  } catch {
    return null;
  }
}

/** 로그인 */
export async function login(email: string, password: string): Promise<{ ok: boolean; user?: AklUser; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.success) {
      return { ok: true, user: data.data };
    }
    return { ok: false, error: data.error || '로그인 실패' };
  } catch {
    return { ok: false, error: '서버 오류' };
  }
}

/** 로그아웃 */
export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/login';
}
