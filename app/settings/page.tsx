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
    <main className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-neutral-900">账号设置</h1>
        <Link
          href="/dashboard"
          className="rounded-xl border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600"
        >
          返回看板
        </Link>
      </header>

      <ProfileForm />

      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="w-fit rounded-xl border border-neutral-300 px-4 py-2 text-sm text-red-600 disabled:opacity-60"
      >
        退出登录
      </button>
    </main>
  );
}
