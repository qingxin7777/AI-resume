import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: "AI 简历优化",
  description: "智能分析 JD 并优化简历内容",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <Navbar />
        <div className="mx-auto flex max-w-7xl px-4">{children}</div>
      </body>
    </html>
  );
}
