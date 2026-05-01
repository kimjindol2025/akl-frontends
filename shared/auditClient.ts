/**
 * AKL Audit 클라이언트 (서버 사이드 전용)
 *
 * 각 앱의 API 라우트에서 import하여 사용:
 *   import { auditLog } from '@/shared/auditClient';
 *
 * 사용 예:
 *   await auditLog('akl-accounting', {
 *     actorId: userId,
 *     action: 'create',
 *     resource: 'invoice/inv-123',
 *     detail: '청구서 생성: 홍길동 고객',
 *   });
 */

const AUDIT_BASE = 'http://localhost:39006';
const SERVICE_KEY = 'akl-service-2026';

export interface AuditPayload {
  actorId?: string;   // 행위자 userId (없으면 serviceId로 기록)
  action: string;     // 'create' | 'update' | 'delete' | 'login' | 커스텀
  resource: string;   // 'deal/deal-123', 'invoice', 'employee/emp-456' 등
  detail?: string;    // 사람이 읽을 수 있는 설명
}

export interface AuditResult {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
}

/**
 * 감사 로그 기록
 * 실패해도 throw 안 함 — 로그 실패가 본 작업을 막으면 안 됨
 */
export async function auditLog(
  serviceId: string,
  payload: AuditPayload
): Promise<AuditResult> {
  try {
    const res = await fetch(`${AUDIT_BASE}/api/audit/service/log`, {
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
    // 로그 실패는 조용히 처리
    return { success: false, error: String(e) };
  }
}

/**
 * 여러 개 동시 기록 (배치)
 */
export async function auditLogBatch(
  serviceId: string,
  payloads: AuditPayload[]
): Promise<void> {
  await Promise.allSettled(payloads.map(p => auditLog(serviceId, p)));
}
