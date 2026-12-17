import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], display: "swap" });

export const metadata: Metadata = {
  title: "CoachGrid — لوحة تحكم مدرب البرمجة التنافسية",
  description: "تحليل نادي ICPC من بيانات Codeforces العامة: نقاط الضعف، خطط التدريب، وتكوين الفرق.",
};

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="ar" dir="rtl">
      <body className={`${cairo.className} flex min-h-screen flex-col text-slate-100`}>
        <header className="border-b border-ink-700 bg-ink-950/70 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <Image src="/logo.png" alt="CoachGrid" width={36} height={36} className="rounded-lg" priority />
              <span>CoachGrid</span>
            </Link>
            <nav className="flex gap-4 text-sm text-slate-300">
              <Link href="/" className="hover:text-brand">الرئيسية</Link>
              <Link href="/teams" className="hover:text-brand">الفرق</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-ink-700 py-4 text-center text-sm text-slate-400">
          <a href="https://kareem-mohamed-rust.vercel.app/" target="_blank" rel="noopener noreferrer" className="hover:text-brand">
            Developed by Kareem Mohamed
          </a>
        </footer>
      </body>
    </html>
  );
}
