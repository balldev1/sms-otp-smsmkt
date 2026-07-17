"use client";

import { useEffect, useState, useCallback } from "react";
import ApiTools from "./components/ApiTools";

type SmsLogStatus = "PROCESSING" | "SUCCESS" | "FAILED" | "EXPIRED" | "BLOCKED";

interface SmsLogEntry {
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

const STATUS_STYLES: Record<SmsLogStatus, string> = {
  PROCESSING: "bg-yellow-100 text-yellow-700",
  SUCCESS: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  EXPIRED: "bg-gray-200 text-gray-600",
  BLOCKED: "bg-red-100 text-red-700",
};

const STATUS_LABELS: Record<SmsLogStatus, string> = {
  PROCESSING: "กำลังส่ง",
  SUCCESS: "สำเร็จ",
  FAILED: "ล้มเหลว",
  EXPIRED: "หมดอายุ",
  BLOCKED: "ถูกบล็อก",
};

export default function Home() {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sendDate, setSendDate] = useState("");
  const [url, setUrl] = useState("");
  const [expire, setExpire] = useState("");
  const [campaignName, setCampaignName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<
    { type: "success" | "error"; text: string } | null
  >(null);
  const [logs, setLogs] = useState<SmsLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const [credit, setCredit] = useState<number | null>(null);
  const [creditError, setCreditError] = useState<string | null>(null);
  const [creditLoading, setCreditLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch("/api/logs");
      const data = await res.json();
      setLogs(data.logs || []);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const loadCredit = useCallback(async () => {
    setCreditLoading(true);
    setCreditError(null);
    try {
      const res = await fetch("/api/credit");
      const data = await res.json();
      if (!res.ok) {
        setCreditError(data.error || "เช็คเครดิตไม่สำเร็จ");
        setCredit(null);
      } else {
        setCredit(data.credit);
      }
    } catch (err) {
      setCreditError(err instanceof Error ? err.message : "เช็คเครดิตไม่สำเร็จ");
    } finally {
      setCreditLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
    loadCredit();
  }, [loadLogs, loadCredit]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          message,
          sendDate: sendDate || undefined,
          url: url || undefined,
          expire: expire || undefined,
          campaignName: campaignName || undefined,
          projectId: projectId || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "ส่งไม่สำเร็จ" });
      } else {
        setFeedback({ type: "success", text: data.summary || "ส่งเข้าคิวแล้ว" });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "เกิดข้อผิดพลาด",
      });
    } finally {
      setLoading(false);
      loadLogs();
    }
  }

  async function handleCheckStatus(id: string) {
    setCheckingId(id);
    try {
      await fetch("/api/check-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } finally {
      setCheckingId(null);
      loadLogs();
    }
  }

  return (
    <main className="min-h-screen w-full bg-gray-50 px-4 py-6 sm:px-8 lg:px-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Konsaikub 888 API Testing Dashboard
          </h1>
          <p className="mt-1 text-base text-gray-500">
            ส่ง SMS → เช็คสถานะ → เก็บ log ลง{" "}
            <code className="rounded bg-gray-100 px-1 py-0.5">
              data/sms-logs.json
            </code>
          </p>
        </div>

        <div className="shrink-0 rounded-xl bg-white px-5 py-3 text-right shadow-sm ring-1 ring-gray-100">
          <p className="text-sm text-gray-400">เครดิตคงเหลือ</p>
          {creditLoading ? (
            <p className="text-base text-gray-400">กำลังเช็ค...</p>
          ) : creditError ? (
            <p className="max-w-[180px] text-sm text-red-600">{creditError}</p>
          ) : (
            <p className="text-2xl font-semibold text-gray-900">
              {credit ?? "-"}
            </p>
          )}
          <button
            onClick={loadCredit}
            className="mt-1 text-sm text-indigo-600 hover:underline"
          >
            รีเฟรช
          </button>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-base font-medium text-gray-700">
              เบอร์โทรศัพท์
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812345678"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-base font-medium text-gray-700">
              ข้อความ
            </label>
            <textarea
              required
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="ข้อความทดสอบ"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>
        </div>

        <details className="mt-4">
          <summary className="cursor-pointer text-base font-medium text-gray-600">
            ตัวเลือกเพิ่มเติม (ตั้งเวลาส่ง, tracking URL, แคมเปญ)
          </summary>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-base font-medium text-gray-700">
                ตั้งเวลาส่ง (YYYY-MM-DD HH:mm:ss)
              </label>
              <input
                type="text"
                value={sendDate}
                onChange={(e) => setSendDate(e.target.value)}
                placeholder="2026-07-20 09:00:00"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-base font-medium text-gray-700">
                URL ติดตามผล
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-base font-medium text-gray-700">
                หมดอายุ (HH:mm)
              </label>
              <input
                type="text"
                value={expire}
                onChange={(e) => setExpire(e.target.value)}
                placeholder="10:00"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-base font-medium text-gray-700">
                ชื่อแคมเปญ
              </label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <div>
              <label className="mb-1 block text-base font-medium text-gray-700">
                Project ID
              </label>
              <input
                type="text"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </div>
        </details>

        <button
          type="submit"
          disabled={loading}
          className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
        >
          {loading ? "กำลังส่ง..." : "ส่ง SMS ทดสอบ"}
        </button>

        {feedback && (
          <div
            className={`mt-4 rounded-lg p-3 text-base ${
              feedback.type === "success"
                ? "bg-green-50 text-green-800"
                : "bg-red-50 text-red-800"
            }`}
          >
            {feedback.text}
          </div>
        )}
      </form>

      <section className="mt-8">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            ประวัติการส่ง
          </h2>
          <button
            onClick={loadLogs}
            className="text-base text-indigo-600 hover:underline"
          >
            รีเฟรช
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
          <table className="w-full divide-y divide-gray-100 text-base">
            <thead className="bg-gray-50 text-left">
              <tr>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">เวลา</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">เบอร์</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">ข้อความ</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Sender</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Transaction ID</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Latency</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500">สถานะ</th>
                <th className="px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-500"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logsLoading && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-gray-400">
                    กำลังโหลด...
                  </td>
                </tr>
              )}
              {!logsLoading && logs.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-gray-400">
                    ยังไม่มีประวัติการส่ง
                  </td>
                </tr>
              )}
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                    {new Date(log.createdAt).toLocaleString("th-TH")}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-gray-900">
                    {log.phone}
                  </td>
                  <td className="max-w-xs truncate px-5 py-3 text-gray-700" title={log.message}>
                    {log.message}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-gray-700">
                    {log.sender || "-"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-sm text-gray-500">
                    {log.transactionId || "-"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-gray-500">
                    {log.latencyMs !== null ? `${(log.latencyMs / 1000).toFixed(1)}s` : "-"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-sm font-medium ${STATUS_STYLES[log.status]}`}
                    >
                      {STATUS_LABELS[log.status]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    {log.transactionId && (
                      <button
                        onClick={() => handleCheckStatus(log.id)}
                        disabled={checkingId === log.id}
                        className="text-sm text-indigo-600 hover:underline disabled:opacity-50"
                      >
                        {checkingId === log.id ? "กำลังเช็ค..." : "เช็คสถานะ"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ApiTools />
    </main>
  );
}
