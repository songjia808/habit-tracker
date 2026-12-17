"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ProfileForm from "@/components/ProfileForm";

export default function SettingsPage() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="habit-page-bg relative min-h-screen">
      <div aria-hidden className="habit-page-photo pointer-events-none fixed inset-0" />
      <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-14 pt-8">
        <header className="flex items-start justify-between gap-3">
          <h1 className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
            账号设置
          </h1>
          <Link
            href="/dashboard"
            className="rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-sm text-emerald-900/80 shadow-sm backdrop-blur transition hover:bg-white"
          >
            返回看板
          </Link>
        </header>

        <ProfileForm />

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-fit rounded-full border border-rose-200/80 bg-white/70 px-4 py-2 text-sm text-rose-500 backdrop-blur transition hover:bg-white disabled:opacity-60"
        >
          退出登录
        </button>
      </div>
    </main>
  );
}
