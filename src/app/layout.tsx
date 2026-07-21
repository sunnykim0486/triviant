import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TRIVIAN Global Meeting Copilot",
  description: "AI 기반 실시간 통역 및 질문 추천 비즈니스 미팅 코파일럿",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-indigo-700">TRIVIAN</span>
              <span className="hidden text-sm text-slate-500 sm:inline">Global Meeting Copilot</span>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">MVP · KO ↔ ES</span>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
