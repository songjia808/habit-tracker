import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "打卡系统",
  description: "习惯打卡应用",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-white text-neutral-900 antialiased">
        {children}
      </body>
    </html>
  );
}
