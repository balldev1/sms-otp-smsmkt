import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SMSMKT API Testing Dashboard",
  description: "ทดสอบส่ง SMS ผ่าน SMSMKT API และเก็บ log ลง JSON file",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  );
}
