"use client";

import { useCallback, useEffect, useState } from "react";
import ApiActionCard from "./ApiActionCard";

interface OtpLogEntry {
  id: string;
  phone: string;
  token: string | null;
  refCode: string | null;
  valid: boolean | null;
  createdAt: string;
}

const TABS = [
  { key: "account", label: "บัญชี" },
  { key: "sms-tools", label: "เครื่องมือ SMS" },
  { key: "otp", label: "OTP" },
  { key: "inter", label: "ต่างประเทศ" },
  { key: "file", label: "ส่งไฟล์ (Bulk)" },
  { key: "mid", label: "MID" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function ApiTools() {
  const [tab, setTab] = useState<TabKey>("account");
  const [otpToken, setOtpToken] = useState("");
  const [otpLogs, setOtpLogs] = useState<OtpLogEntry[]>([]);
  const [otpLogsLoading, setOtpLogsLoading] = useState(false);

  const loadOtpLogs = useCallback(async () => {
    setOtpLogsLoading(true);
    try {
      const res = await fetch("/api/otp-logs");
      const data = await res.json();
      setOtpLogs(data.logs || []);
    } finally {
      setOtpLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOtpLogs();
  }, [loadOtpLogs]);

  return (
    <section className="mt-8">
      <h2 className="mb-2 text-xl font-semibold text-gray-900">เครื่องมือ API เพิ่มเติม</h2>
      <p className="mb-4 text-sm text-gray-500">
        endpoint ที่เหลือจากเอกสาร SMSMKT ทั้งหมด — เรียกทดสอบตรงนี้ได้เลย
      </p>

      <div className="mb-4 flex flex-wrap gap-2 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-t-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key
                ? "border-b-2 border-indigo-600 text-indigo-600"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "account" && (
        <div className="grid gap-4 md:grid-cols-2">
          <ApiActionCard
            title="เช็คเครดิต"
            description="GET /api/get-credit"
            endpoint="/api/credit"
            method="GET"
            submitLabel="เช็คเครดิต"
          />
          <ApiActionCard
            title="ประเมินจำนวนเครดิต"
            description="GET /api/get-estimate — ประเมินว่าเครดิตที่มีส่งได้กี่ข้อความ"
            endpoint="/api/estimate"
            method="GET"
            submitLabel="ประเมินเครดิต"
          />
        </div>
      )}

      {tab === "sms-tools" && (
        <div className="grid gap-4 md:grid-cols-2">
          <ApiActionCard
            title="เช็คสถานะจาก Transaction ID"
            description="POST /api/get-delivery-report — เช็คได้แม้ไม่มีอยู่ในตารางประวัติด้านบน"
            endpoint="/api/delivery-report"
            fields={[{ name: "transactionId", label: "Transaction ID", type: "text", required: true }]}
            submitLabel="เช็คสถานะ"
          />
          <ApiActionCard
            title="ดูรายละเอียด SMS ตั้งเวลา"
            description="POST /api/get-schedule-detail"
            endpoint="/api/schedule-detail"
            fields={[{ name: "transactionId", label: "Transaction ID", type: "text", required: true }]}
            submitLabel="ดูรายละเอียด"
          />
          <ApiActionCard
            title="แจ้งการรับส่งข้อความ"
            description="POST /api/get-delivery-notify"
            endpoint="/api/delivery-notify"
            fields={[{ name: "transactionId", label: "Transaction ID", type: "text", required: true }]}
            submitLabel="ดูผลรับส่ง"
          />
          <ApiActionCard
            title="ลบการตั้งเวลาส่ง"
            description="POST /api/delete-schedule"
            endpoint="/api/delete-schedule"
            fields={[{ name: "transactionId", label: "Transaction ID", type: "text", required: true }]}
            submitLabel="ลบตั้งเวลา"
          />
        </div>
      )}

      {tab === "otp" && (
        <div>
          <div className="grid gap-4 md:grid-cols-2">
            <ApiActionCard
              title="ส่ง OTP"
              description="POST /api/otp-send (project_key ตั้งค่าคงที่ไว้ใน .env.local แล้ว)"
              endpoint="/api/otp/send"
              fields={[
                { name: "phone", label: "เบอร์โทรศัพท์ (08xxxxxxxx)", type: "tel", required: true },
                { name: "refCode", label: "Ref Code (ถ้ามี)", type: "text" },
              ]}
              submitLabel="ส่ง OTP"
              onSuccess={(data) => {
                if (typeof data.token === "string") setOtpToken(data.token);
                loadOtpLogs();
              }}
            />
            <ApiActionCard
              title="ตรวจสอบ OTP"
              description="POST /api/otp-validate — token เติมให้อัตโนมัติจากการ์ดส่ง OTP ล่าสุด"
              endpoint="/api/otp/validate"
              fields={[
                { name: "token", label: "Token", type: "text", required: true },
                { name: "otpCode", label: "รหัส OTP", type: "text", required: true },
                { name: "refCode", label: "Ref Code (ถ้ามี)", type: "text" },
              ]}
              submitLabel="ตรวจสอบ"
              presetValues={otpToken ? { token: otpToken } : undefined}
              onSuccess={() => loadOtpLogs()}
            />
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">ประวัติการส่ง OTP</h3>
              <button onClick={loadOtpLogs} className="text-base text-indigo-600 hover:underline">
                รีเฟรช
              </button>
            </div>
            <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
              <table className="w-full divide-y divide-gray-100 text-base">
                <thead className="bg-gray-50 text-left">
                  <tr>
                    <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">เวลา</th>
                    <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">เบอร์</th>
                    <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Token</th>
                    <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Ref Code</th>
                    <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">ผลตรวจสอบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {otpLogsLoading && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-gray-400">
                        กำลังโหลด...
                      </td>
                    </tr>
                  )}
                  {!otpLogsLoading && otpLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-gray-400">
                        ยังไม่มีประวัติการส่ง OTP
                      </td>
                    </tr>
                  )}
                  {otpLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                        {new Date(log.createdAt).toLocaleString("th-TH")}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-medium text-gray-900">{log.phone}</td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-sm text-gray-500">
                        {log.token || "-"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-gray-700">{log.refCode || "-"}</td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-sm font-medium ${
                            log.valid === null
                              ? "bg-gray-200 text-gray-600"
                              : log.valid
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {log.valid === null ? "ยังไม่ตรวจสอบ" : log.valid ? "ถูกต้อง" : "ไม่ถูกต้อง"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "inter" && (
        <div className="grid gap-4 md:grid-cols-2">
          <ApiActionCard
            title="ส่ง SMS ต่างประเทศ"
            description="POST /api/inter/send/message"
            endpoint="/api/inter/send-message"
            fields={[
              { name: "phone", label: "เบอร์โทร (+668xxxxxxxx)", type: "tel", required: true },
              { name: "message", label: "ข้อความ", type: "textarea", required: true },
              { name: "sender", label: "Sender", type: "text", required: true },
              { name: "sendDate", label: "ตั้งเวลาส่ง (YYYY-MM-DD HH:mm:ss)", type: "text" },
              { name: "url", label: "URL ติดตามผล", type: "text" },
            ]}
            submitLabel="ส่ง SMS"
          />
          <ApiActionCard
            title="ส่ง OTP ต่างประเทศ"
            description="POST /api/inter/send/otp"
            endpoint="/api/inter/send-otp"
            fields={[
              { name: "projectKey", label: "Project Key", type: "text", required: true },
              { name: "phone", label: "เบอร์โทร (+668xxxxxxxx)", type: "tel", required: true },
              { name: "refCode", label: "Ref Code (ถ้ามี)", type: "text" },
            ]}
            submitLabel="ส่ง OTP"
          />
        </div>
      )}

      {tab === "file" && (
        <div className="grid gap-4">
          <ApiActionCard
            title="ส่ง SMS จากไฟล์ (Bulk)"
            description="POST /api/sms-file — ไฟล์ .txt 2 คอลัมน์: PHONE, MESSAGE (UTF-8)"
            endpoint="/api/sms-file"
            fields={[
              { name: "fileDataBase64", label: "ไฟล์ (.txt)", type: "file", required: true },
              { name: "fileName", label: "ชื่อไฟล์", type: "text", required: true },
              { name: "senderName", label: "Sender Name", type: "text", required: true },
              { name: "schedule", label: "ตั้งเวลาส่ง (YYYY-MM-DD HH:mm:ss)", type: "text" },
              { name: "expire", label: "หมดอายุ (HH:mm)", type: "text" },
              { name: "campaignName", label: "ชื่อแคมเปญ", type: "text" },
            ]}
            submitLabel="อัปโหลดและส่ง"
          />
        </div>
      )}

      {tab === "mid" && (
        <div className="grid gap-4 md:grid-cols-2">
          <ApiActionCard
            title="ส่งไฟล์แบบ MID"
            description="POST /api/mid/send-file — ไฟล์ .txt 3 คอลัมน์: MID, PHONE, MESSAGE (UTF-8)"
            endpoint="/api/mid/send-file"
            fields={[
              { name: "fileDataBase64", label: "ไฟล์ (.txt)", type: "file", required: true },
              { name: "fileName", label: "ชื่อไฟล์", type: "text", required: true },
              { name: "senderName", label: "Sender Name", type: "text", required: true },
              { name: "schedule", label: "ตั้งเวลาส่ง (YYYY-MM-DD HH:mm:ss)", type: "text" },
              { name: "expire", label: "หมดอายุ (HH:mm)", type: "text" },
              { name: "campaignName", label: "ชื่อแคมเปญ", type: "text" },
            ]}
            submitLabel="อัปโหลดและส่ง"
          />
          <ApiActionCard
            title="เช็คสถานะไฟล์ MID"
            description="POST /api/mid/get-delivery-report"
            endpoint="/api/mid/delivery-report"
            fields={[{ name: "transactionId", label: "Transaction ID", type: "text", required: true }]}
            submitLabel="เช็คสถานะ"
          />
        </div>
      )}
    </section>
  );
}
