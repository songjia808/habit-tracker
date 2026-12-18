"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const NAV = [
  { href: "/dashboard", label: "看板" },
  { href: "/history", label: "打卡历史" },
  { href: "/settings", label: "账号设置" },
];

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-900/5 bg-white/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm shadow-emerald-500/30">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12.5 9 17.5 20 6.5" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold text-slate-900">习惯打卡</span>
        </Link>

        <nav className="flex items-center gap-1">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "rounded-full bg-emerald-50 px-3 py-1.5 text-[13px] font-medium text-emerald-700"
                    : "rounded-full px-3 py-1.5 text-[13px] text-slate-600 transition hover:bg-slate-100"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={pending}
          className="ml-auto rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[13px] text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {pending ? "退出中…" : "退出登录"}
        </button>
      </div>
    </header>
  );
}
