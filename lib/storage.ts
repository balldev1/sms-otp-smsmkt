import { promises as fs } from "fs";
import path from "path";

// สถานะตามที่ SMSMKT ใช้จริง
export type SmsLogStatus =
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "EXPIRED"
  | "BLOCKED";

export interface SmsLogEntry {
  id: string;
  phone: string;
  message: string;
  sender: string;
  transactionId: string | null;
  status: SmsLogStatus;
  responseSummary: string;
  latencyMs: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface OtpLogEntry {
  id: string;
  phone: string;
  token: string | null;
  refCode: string | null;
  valid: boolean | null;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const SMS_DATA_FILE = path.join(DATA_DIR, "sms-logs.json");
const OTP_DATA_FILE = path.join(DATA_DIR, "otp-logs.json");

async function ensureDataFile(filePath: string): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, "[]", "utf-8");
  }
}

async function readJsonFile<T>(filePath: string): Promise<T[]> {
  await ensureDataFile(filePath);
  const raw = await fs.readFile(filePath, "utf-8");
  try {
    return JSON.parse(raw) as T[];
  } catch {
    // ไฟล์เสียหรือว่างผิดปกติ ให้เริ่มใหม่แบบ array ว่าง
    return [];
  }
}

async function writeJsonFile<T>(filePath: string, data: T[]): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// ---------- SMS logs ----------

export async function readLogs(): Promise<SmsLogEntry[]> {
  return readJsonFile<SmsLogEntry>(SMS_DATA_FILE);
}

export async function addLog(
  entry: Omit<SmsLogEntry, "id" | "createdAt" | "updatedAt">
): Promise<SmsLogEntry> {
  const logs = await readLogs();

  const now = new Date().toISOString();
  const newEntry: SmsLogEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  // เก็บล่าสุดไว้บนสุด จำกัดไว้ 200 รายการกันไฟล์บวม
  const updated = [newEntry, ...logs].slice(0, 200);
  await writeJsonFile(SMS_DATA_FILE, updated);

  return newEntry;
}

export async function updateLog(
  id: string,
  patch: Partial<Omit<SmsLogEntry, "id" | "createdAt">>
): Promise<SmsLogEntry | null> {
  const logs = await readLogs();

  const idx = logs.findIndex((l) => l.id === id);
  if (idx === -1) return null;

  const updatedEntry: SmsLogEntry = {
    ...logs[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  logs[idx] = updatedEntry;

  await writeJsonFile(SMS_DATA_FILE, logs);
  return updatedEntry;
}

// ---------- OTP logs ----------

export async function readOtpLogs(): Promise<OtpLogEntry[]> {
  return readJsonFile<OtpLogEntry>(OTP_DATA_FILE);
}

export async function addOtpLog(
  entry: Omit<OtpLogEntry, "id" | "valid" | "createdAt" | "updatedAt">
): Promise<OtpLogEntry> {
  const logs = await readOtpLogs();

  const now = new Date().toISOString();
  const newEntry: OtpLogEntry = {
    ...entry,
    valid: null,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  const updated = [newEntry, ...logs].slice(0, 200);
  await writeJsonFile(OTP_DATA_FILE, updated);

  return newEntry;
}

export async function updateOtpLogByToken(
  token: string,
  patch: Partial<Omit<OtpLogEntry, "id" | "token" | "createdAt">>
): Promise<OtpLogEntry | null> {
  const logs = await readOtpLogs();

  const idx = logs.findIndex((l) => l.token === token);
  if (idx === -1) return null;

  const updatedEntry: OtpLogEntry = {
    ...logs[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  logs[idx] = updatedEntry;

  await writeJsonFile(OTP_DATA_FILE, logs);
  return updatedEntry;
}
