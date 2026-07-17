"use client";

import { useEffect, useState } from "react";

export type FieldType = "text" | "tel" | "textarea" | "file";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
}

interface ApiActionCardProps {
  title: string;
  description?: string;
  endpoint: string;
  method?: "GET" | "POST";
  fields?: FieldDef[];
  submitLabel?: string;
  /** เติมค่าลงฟิลด์อัตโนมัติเมื่อ prop นี้เปลี่ยน (เช่น รับ token มาจากการ์ดอื่น) */
  presetValues?: Record<string, string>;
  /** เรียกหลังยิง API สำเร็จ (res.ok) พร้อมส่ง response body ทั้งก้อนกลับไป */
  onSuccess?: (data: Record<string, unknown>) => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function ApiActionCard({
  title,
  description,
  endpoint,
  method = "POST",
  fields = [],
  submitLabel = "เรียก API",
  presetValues,
  onSuccess,
}: ApiActionCardProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [fileNames, setFileNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    summary: string;
    raw?: unknown;
  } | null>(null);

  useEffect(() => {
    if (presetValues) {
      setValues((prev) => ({ ...prev, ...presetValues }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(presetValues)]);

  async function handleFileChange(fieldName: string, file: File | null) {
    if (!file) return;
    const base64 = await fileToBase64(file);
    setValues((prev) => {
      const next = { ...prev, [fieldName]: base64 };
      const fileNameField = fields.find((f) => f.name === "fileName");
      if (fileNameField && !prev.fileName) {
        next.fileName = file.name;
      }
      return next;
    });
    setFileNames((prev) => ({ ...prev, [fieldName]: file.name }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(endpoint, {
        method,
        headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
        body: method === "POST" ? JSON.stringify(values) : undefined,
      });
      const data = await res.json().catch(() => ({}));

      setResult({
        ok: res.ok,
        summary: data.summary || data.error || (res.ok ? "สำเร็จ" : `HTTP ${res.status}`),
        raw: data.raw ?? data,
      });

      if (res.ok) {
        onSuccess?.(data);
      }
    } catch (err) {
      setResult({
        ok: false,
        summary: err instanceof Error ? err.message : "เกิดข้อผิดพลาด",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
    >
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}

      {fields.length > 0 && (
        <div className="mt-4 grid gap-3">
          {fields.map((field) => (
            <div key={field.name}>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                {field.label}
                {field.required && <span className="text-red-500"> *</span>}
              </label>
              {field.type === "textarea" ? (
                <textarea
                  required={field.required}
                  rows={2}
                  placeholder={field.placeholder}
                  value={values[field.name] || ""}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              ) : field.type === "file" ? (
                <>
                  <input
                    type="file"
                    required={field.required}
                    accept=".txt,.csv"
                    onChange={(e) => handleFileChange(field.name, e.target.files?.[0] ?? null)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-indigo-700"
                  />
                  {fileNames[field.name] && (
                    <p className="mt-1 text-xs text-gray-400">เลือกไฟล์: {fileNames[field.name]}</p>
                  )}
                </>
              ) : (
                <input
                  type={field.type}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={values[field.name] || ""}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              )}
            </div>
          ))}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "กำลังเรียก..." : submitLabel}
      </button>

      {result && (
        <div
          className={`mt-4 rounded-lg p-3 text-sm ${
            result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
          }`}
        >
          <p>{result.summary}</p>
          {result.raw !== undefined && (
            <details className="mt-2">
              <summary className="cursor-pointer text-xs opacity-70">raw response</summary>
              <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded bg-black/5 p-2 text-xs">
                {JSON.stringify(result.raw, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}
    </form>
  );
}
