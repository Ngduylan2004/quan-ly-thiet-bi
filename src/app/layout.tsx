import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quản lý thiết bị — 24HCV",
  description:
    "Ứng dụng quản lý thiết bị, vị trí dự án và lịch sử luân chuyển đơn giản, nhanh gọn.",
  icons: {
    icon: "/logo-24hcv.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
