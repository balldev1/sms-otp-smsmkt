/**
 * SMSMKT API client
 * ------------------
 * ยืนยันจากเอกสารทางการของ SMSMKT ครบทุก endpoint แล้ว
 *
 * Auth: ส่ง api_key / secret_key เป็น HTTP header ตรงๆ (ไม่ใช่ Basic auth,
 * ไม่ใช่ field ใน body/query) — ทุก endpoint ต้องมี header นี้เหมือนกัน
 *
 * ทุก response มีรูปแบบเดียวกัน: { code, detail, result }
 * ข้อมูลจริงอยู่ใน "result" เสมอ (บาง endpoint result เป็น object, บางอันเป็น array)
 *
 * Endpoint ทั้งหมด:
 *   Account:
 *     GET  /api/get-credit                 → result: { credit, name }
 *     GET  /api/get-estimate               → result: { credit, estimated, name }
 *   SMS:
 *     POST /api/send-message               → result: { transaction_id, usedcredit, ... }
 *     POST /api/sms-file                   → result: { transaction_id, properties: {...} }
 *     POST /api/get-schedule-detail        → result: { transaction_id, data: [{ credit, fail, phone, processing, success }] }
 *     POST /api/get-delivery-notify        → result: [{ credit, fail, phone, success }]
 *     POST /api/get-delivery-report        → result: [{ status, status_detail, phone, credit }]
 *     POST /api/delete-schedule            → result: string
 *   OTP:
 *     POST /api/otp-send                   → result: { token, ref_code }
 *     POST /api/otp-validate               → result: { status: boolean }
 *   International SMS (base URL ต่างกัน: api-inter.smsmkt.com):
 *     POST /api/inter/send/message         → result: { transaction_id, usedcredit, ... }
 *     POST /api/inter/send/otp             → result: { token, ref_code }
 *   MID / File พิเศษ:
 *     POST /api/mid/send-file              → result: { transaction_id, credit, phone_total, phone_valid, phone_invalid, phone_blacklist, phone_duplicate }
 *     POST /api/mid/get-delivery-report    → result: ข้อมูลสถานะราย MID
 */

const BASE_URL = "https://portal-otp.smsmkt.com/api";
const INTER_BASE_URL = "https://api-inter.smsmkt.com/api";

export type SmsmktStatus =
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "EXPIRED"
  | "BLOCKED";

interface ApiEnvelope<T> {
  code?: string;
  detail?: string;
  result?: T;
}

interface CallResult<T> {
  ok: boolean;
  summary: string;
  result: T | null;
  raw: unknown;
}

function getAuthHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    api_key: process.env.SMSMKT_API_KEY || "",
    secret_key: process.env.SMSMKT_API_SECRET || "",
  };
}

function missingCredentials(): boolean {
  return !process.env.SMSMKT_API_KEY || !process.env.SMSMKT_API_SECRET;
}

async function callApi<T>(
  baseUrl: string,
  path: string,
  method: "GET" | "POST",
  body?: unknown
): Promise<CallResult<T>> {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: getAuthHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
    const result = data?.result ?? null;

    if (!res.ok || result === null) {
      return {
        ok: false,
        summary: data?.detail || `SMSMKT ตอบกลับ HTTP ${res.status}`,
        result: null,
        raw: data,
      };
    }

    return { ok: true, summary: data?.detail || "สำเร็จ", result, raw: data };
  } catch (err) {
    return {
      ok: false,
      summary: err instanceof Error ? err.message : "เรียก API ไม่สำเร็จ",
      result: null,
      raw: undefined,
    };
  }
}

function credentialErrorResult<T>(): CallResult<T> {
  return {
    ok: false,
    summary: "ยังไม่ได้ตั้งค่า SMSMKT_API_KEY / SMSMKT_API_SECRET ใน .env.local",
    result: null,
    raw: undefined,
  };
}

// ---------- Account ----------

export interface CreditResult {
  ok: boolean;
  credit: number | null;
  summary: string;
  raw?: unknown;
}

export async function getCredit(): Promise<CreditResult> {
  if (missingCredentials()) {
    const err = credentialErrorResult<{ credit: string; name: string }>();
    return { ok: false, credit: null, summary: err.summary };
  }

  const res = await callApi<{ credit: string; name: string }>(
    BASE_URL,
    "/get-credit",
    "GET"
  );

  const credit =
    res.result && !Number.isNaN(Number(res.result.credit))
      ? Number(res.result.credit)
      : null;

  return {
    ok: res.ok,
    credit,
    summary: res.ok
      ? `เครดิตคงเหลือ: ${credit} (${res.result?.name ?? "-"})`
      : res.summary,
    raw: res.raw,
  };
}

export interface EstimateResult {
  ok: boolean;
  credit: number | null;
  estimated: number | null;
  summary: string;
  raw?: unknown;
}

export async function getEstimate(): Promise<EstimateResult> {
  if (missingCredentials()) {
    return { ok: false, credit: null, estimated: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ credit: string; estimated: string; name: string }>(
    BASE_URL,
    "/get-estimate",
    "GET"
  );

  const credit = res.result ? Number(res.result.credit) : null;
  const estimated = res.result ? Number(res.result.estimated) : null;

  return {
    ok: res.ok,
    credit,
    estimated,
    summary: res.ok ? `เครดิต: ${credit} / ประเมินส่งได้: ${estimated} ข้อความ` : res.summary,
    raw: res.raw,
  };
}

// ---------- SMS ----------

export interface SendSmsParams {
  phone: string;
  message: string;
  sender: string;
  sendDate?: string;
  url?: string;
  expire?: string;
  campaignName?: string;
  projectId?: string;
}

export interface SendSmsResult {
  ok: boolean;
  transactionId: string | null;
  summary: string;
  latencyMs: number;
  raw?: unknown;
}

export async function sendSmsViaSmsmkt({
  phone,
  message,
  sender,
  sendDate,
  url,
  expire,
  campaignName,
  projectId,
}: SendSmsParams): Promise<SendSmsResult> {
  if (missingCredentials()) {
    return { ok: false, transactionId: null, summary: credentialErrorResult().summary, latencyMs: 0 };
  }

  const start = Date.now();
  const res = await callApi<{ transaction_id: string; usedcredit: number }>(
    BASE_URL,
    "/send-message",
    "POST",
    {
      message,
      phone,
      sender,
      ...(sendDate ? { send_date: sendDate } : {}),
      ...(url ? { url } : {}),
      ...(expire ? { expire } : {}),
      ...(campaignName ? { campaign_name: campaignName } : {}),
      ...(projectId ? { project_id: projectId } : {}),
    }
  );
  const latencyMs = Date.now() - start;
  const transactionId = res.result?.transaction_id ?? null;

  return {
    ok: res.ok && Boolean(transactionId),
    transactionId,
    summary: transactionId
      ? `ส่งเข้าคิวแล้ว transaction_id=${transactionId} (ใช้เครดิต ${res.result?.usedcredit ?? "-"})`
      : res.summary,
    latencyMs,
    raw: res.raw,
  };
}

export interface SmsFileParams {
  fileDataBase64: string;
  fileName: string;
  senderName: string;
  schedule?: string;
  expire?: string;
  campaignName?: string;
}

export interface SmsFileResult {
  ok: boolean;
  transactionId: string | null;
  summary: string;
  raw?: unknown;
}

export async function sendSmsFile({
  fileDataBase64,
  fileName,
  senderName,
  schedule,
  expire,
  campaignName,
}: SmsFileParams): Promise<SmsFileResult> {
  if (missingCredentials()) {
    return { ok: false, transactionId: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ transaction_id?: string; properties?: { transaction_id?: string } }>(
    BASE_URL,
    "/sms-file",
    "POST",
    {
      file_data: fileDataBase64,
      file_name: fileName,
      sender_name: senderName,
      ...(schedule ? { schedule } : {}),
      ...(expire ? { expire } : {}),
      ...(campaignName ? { campaign_name: campaignName } : {}),
    }
  );

  const transactionId =
    res.result?.transaction_id ?? res.result?.properties?.transaction_id ?? null;

  return {
    ok: res.ok,
    transactionId,
    summary: res.ok
      ? `อัปโหลดสำเร็จ transaction_id=${transactionId ?? "-"}`
      : res.summary,
    raw: res.raw,
  };
}

export interface ScheduleDetailResult {
  ok: boolean;
  summary: string;
  raw?: unknown;
}

export async function getScheduleDetail(transactionId: string): Promise<ScheduleDetailResult> {
  if (missingCredentials()) {
    return { ok: false, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{
    transaction_id: string;
    data: { credit: number; fail: string; phone: string; processing: string; success: string }[];
  }>(BASE_URL, "/get-schedule-detail", "POST", { transaction_id: transactionId });

  return { ok: res.ok, summary: res.summary, raw: res.raw };
}

export interface DeliveryNotifyResult {
  ok: boolean;
  summary: string;
  raw?: unknown;
}

export async function getDeliveryNotify(transactionId: string): Promise<DeliveryNotifyResult> {
  if (missingCredentials()) {
    return { ok: false, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ credit: number; fail: number; phone: string; success: number }[]>(
    BASE_URL,
    "/get-delivery-notify",
    "POST",
    { transaction_id: transactionId }
  );

  return { ok: res.ok, summary: res.summary, raw: res.raw };
}

export interface DeliveryReportResult {
  ok: boolean;
  status: SmsmktStatus | null;
  summary: string;
  raw?: unknown;
}

export async function getDeliveryReport(transactionId: string): Promise<DeliveryReportResult> {
  if (missingCredentials()) {
    return { ok: false, status: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<
    { status: string; status_detail: string; phone: string; credit: number }[]
  >(BASE_URL, "/get-delivery-report", "POST", { transaction_id: transactionId });

  const item = Array.isArray(res.result) ? res.result[0] : null;
  const status = normalizeStatus(item?.status);

  return {
    ok: res.ok,
    status,
    summary: status
      ? `สถานะล่าสุด: ${status}${item?.status_detail ? ` (${item.status_detail})` : ""}`
      : res.summary,
    raw: res.raw,
  };
}

export interface DeleteScheduleResult {
  ok: boolean;
  summary: string;
  raw?: unknown;
}

export async function deleteSchedule(transactionId: string): Promise<DeleteScheduleResult> {
  if (missingCredentials()) {
    return { ok: false, summary: credentialErrorResult().summary };
  }

  const res = await callApi<string>(BASE_URL, "/delete-schedule", "POST", {
    transaction_id: transactionId,
  });

  return { ok: res.ok, summary: res.ok ? String(res.result) : res.summary, raw: res.raw };
}

// ---------- OTP ----------

export interface OtpSendResult {
  ok: boolean;
  token: string | null;
  refCode: string | null;
  summary: string;
  raw?: unknown;
}

export async function sendOtp(params: {
  projectKey: string;
  phone: string;
  refCode?: string;
}): Promise<OtpSendResult> {
  if (missingCredentials()) {
    return { ok: false, token: null, refCode: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ token: string; ref_code: string }>(
    BASE_URL,
    "/otp-send",
    "POST",
    {
      project_key: params.projectKey,
      phone: params.phone,
      ...(params.refCode ? { ref_code: params.refCode } : {}),
    }
  );

  return {
    ok: res.ok,
    token: res.result?.token ?? null,
    refCode: res.result?.ref_code ?? null,
    summary: res.ok ? `ส่ง OTP แล้ว token=${res.result?.token}` : res.summary,
    raw: res.raw,
  };
}

export interface OtpValidateResult {
  ok: boolean;
  valid: boolean | null;
  summary: string;
  raw?: unknown;
}

export async function validateOtp(params: {
  token: string;
  otpCode: string;
  refCode?: string;
}): Promise<OtpValidateResult> {
  if (missingCredentials()) {
    return { ok: false, valid: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ status: boolean }>(BASE_URL, "/otp-validate", "POST", {
    token: params.token,
    otp_code: params.otpCode,
    ...(params.refCode ? { ref_code: params.refCode } : {}),
  });

  return {
    ok: res.ok,
    valid: res.result?.status ?? null,
    summary: res.ok
      ? res.result?.status
        ? "OTP ถูกต้อง"
        : "OTP ไม่ถูกต้อง"
      : res.summary,
    raw: res.raw,
  };
}

// ---------- International SMS ----------

export interface InterSendSmsParams {
  phone: string;
  message: string;
  sender: string;
  sendDate?: string;
  url?: string;
}

export async function sendInterSms(params: InterSendSmsParams): Promise<SendSmsResult> {
  if (missingCredentials()) {
    return { ok: false, transactionId: null, summary: credentialErrorResult().summary, latencyMs: 0 };
  }

  const start = Date.now();
  const res = await callApi<{ transaction_id: string; usedcredit: number }>(
    INTER_BASE_URL,
    "/inter/send/message",
    "POST",
    {
      message: params.message,
      phone: params.phone,
      sender: params.sender,
      ...(params.sendDate ? { send_date: params.sendDate } : {}),
      ...(params.url ? { url: params.url } : {}),
    }
  );
  const latencyMs = Date.now() - start;
  const transactionId = res.result?.transaction_id ?? null;

  return {
    ok: res.ok && Boolean(transactionId),
    transactionId,
    summary: transactionId
      ? `ส่งเข้าคิวแล้ว transaction_id=${transactionId} (ใช้เครดิต ${res.result?.usedcredit ?? "-"})`
      : res.summary,
    latencyMs,
    raw: res.raw,
  };
}

export async function sendInterOtp(params: {
  projectKey: string;
  phone: string;
  refCode?: string;
}): Promise<OtpSendResult> {
  if (missingCredentials()) {
    return { ok: false, token: null, refCode: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{ token: string; ref_code: string }>(
    INTER_BASE_URL,
    "/inter/send/otp",
    "POST",
    {
      project_key: params.projectKey,
      phone: params.phone,
      ...(params.refCode ? { ref_code: params.refCode } : {}),
    }
  );

  return {
    ok: res.ok,
    token: res.result?.token ?? null,
    refCode: res.result?.ref_code ?? null,
    summary: res.ok ? `ส่ง OTP (inter) แล้ว token=${res.result?.token}` : res.summary,
    raw: res.raw,
  };
}

// ---------- MID / File พิเศษ ----------

export interface MidSendFileParams {
  fileDataBase64: string;
  fileName: string;
  senderName: string;
  schedule?: string;
  expire?: string;
  campaignName?: string;
}

export interface MidSendFileResult {
  ok: boolean;
  transactionId: string | null;
  summary: string;
  raw?: unknown;
}

export async function sendMidFile({
  fileDataBase64,
  fileName,
  senderName,
  schedule,
  expire,
  campaignName,
}: MidSendFileParams): Promise<MidSendFileResult> {
  if (missingCredentials()) {
    return { ok: false, transactionId: null, summary: credentialErrorResult().summary };
  }

  const res = await callApi<{
    transaction_id: string;
    credit: number;
    phone_total: number;
    phone_valid: number;
    phone_invalid: number;
    phone_blacklist: number;
    phone_duplicate: number;
  }>(BASE_URL, "/mid/send-file", "POST", {
    file_data: fileDataBase64,
    file_name: fileName,
    sender_name: senderName,
    ...(schedule ? { schedule } : {}),
    ...(expire ? { expire } : {}),
    ...(campaignName ? { campaign_name: campaignName } : {}),
  });

  return {
    ok: res.ok,
    transactionId: res.result?.transaction_id ?? null,
    summary: res.ok
      ? `อัปโหลดสำเร็จ transaction_id=${res.result?.transaction_id} (เบอร์ถูกต้อง ${res.result?.phone_valid}/${res.result?.phone_total})`
      : res.summary,
    raw: res.raw,
  };
}

export interface MidDeliveryReportResult {
  ok: boolean;
  summary: string;
  raw?: unknown;
}

export async function getMidDeliveryReport(transactionId: string): Promise<MidDeliveryReportResult> {
  if (missingCredentials()) {
    return { ok: false, summary: credentialErrorResult().summary };
  }

  const res = await callApi<unknown>(BASE_URL, "/mid/get-delivery-report", "POST", {
    transaction_id: transactionId,
  });

  return { ok: res.ok, summary: res.summary, raw: res.raw };
}

// ---------- Utils ----------

function normalizeStatus(raw: string | undefined): SmsmktStatus | null {
  if (!raw) return null;
  const upper = raw.toUpperCase();
  const known: SmsmktStatus[] = ["PROCESSING", "SUCCESS", "FAILED", "EXPIRED", "BLOCKED"];
  return known.includes(upper as SmsmktStatus) ? (upper as SmsmktStatus) : null;
}
