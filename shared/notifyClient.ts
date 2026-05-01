/**
 * AKL Notify 클라이언트 (서버 사이드 전용)
 *
 * 다른 AKL 앱의 서버 컴포넌트/API 라우트에서 사용:
 *   import { sendNotification, registerWebhook } from '@/shared/notifyClient';
 *
 * 환경변수 불필요 — SERVICE_KEY는 공유 시크릿으로 하드코딩
 */

const NOTIFY_BASE = 'http://localhost:39004';
const SERVICE_KEY = 'akl-service-2026';

export interface NotifyPayload {
  userId: string;
  title: string;
  body: string;
  type?: string;   // e.g. "invoice.created", "payment.received"
  link?: string;   // 클릭 시 이동할 URL
}

export interface WebhookPayload {
  event: string;  // "*" = 전체, 또는 특정 타입 e.g. "invoice.created"
  // 받을 때 POST로 올 필드: event, notifId, userId, serviceId, title, body, createdAt
}

export interface NotifyResult {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

/**
 * 특정 유저에게 인앱 알림 발송
 * 등록된 서비스 웹훅도 자동 dispatch됨
 */
export async function sendNotification(
  serviceId: string,
  payload: NotifyPayload
): Promise<NotifyResult> {
  try {
    const res = await fetch(`${NOTIFY_BASE}/api/service/notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': SERVICE_KEY,
        'X-Service-Id': serviceId,
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

/**
 * 서비스 웹훅 등록
 * event: "*" = 모든 알림, 또는 특정 타입 ("invoice.created" 등)
 */
export async function registerWebhook(
  serviceId: string,
  url: string,
  event: string = '*'
): Promise<NotifyResult> {
  try {
    const res = await fetch(`${NOTIFY_BASE}/api/service/webhooks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': SERVICE_KEY,
        'X-Service-Id': serviceId,
      },
      body: JSON.stringify({ url, event }),
    });
    return await res.json();
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

/**
 * 서비스 웹훅 목록 조회
 */
export async function listWebhooks(serviceId: string): Promise<NotifyResult> {
  try {
    const res = await fetch(`${NOTIFY_BASE}/api/service/webhooks`, {
      headers: {
        'X-Service-Key': SERVICE_KEY,
        'X-Service-Id': serviceId,
      },
    });
    return await res.json();
  } catch (e) {
    return { success: false, error: String(e) };
  }
}

/**
 * 서비스 웹훅 삭제
 */
export async function deleteWebhook(
  serviceId: string,
  webhookId: string
): Promise<NotifyResult> {
  try {
    const res = await fetch(`${NOTIFY_BASE}/api/service/webhooks/${webhookId}`, {
      method: 'DELETE',
      headers: {
        'X-Service-Key': SERVICE_KEY,
        'X-Service-Id': serviceId,
      },
    });
    return await res.json();
  } catch (e) {
    return { success: false, error: String(e) };
  }
}
