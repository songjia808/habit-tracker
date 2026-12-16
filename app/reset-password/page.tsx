"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const [hasSession, setHasSession] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function checkSession() {
      if (!isSupabaseConfigured) {
        setChecked(true);
        return;
      }
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        setHasSession(true);
        setChecked(true);
        return;
      }

      // 邮件链接带回 code 时手动换取会话，兼容同一浏览器之外的打开方式。
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
          code
        );
        if (!exchangeError) {
          const { data } = await supabase.auth.getSession();
          setHasSession(Boolean(data.session));
          setChecked(true);
          return;
        }
      }

      setHasSession(false);
      setChecked(true);
    }
    checkSession();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 6) {
      setError("密码至少 6 位");
      return;
    }
    if (password !== confirm) {
      setError("两次输入的密码不一致");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (updateError) {
      setError("密码更新失败，请重新打开重置链接");
      return;
    }
    await supabase.auth.signOut();
    setPassword("");
    setConfirm("");
    setHasSession(false);
    setMessage("密码已更新，请用新密码登录");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <h1 className="text-2xl font-semibold text-neutral-900">重置密码</h1>

      <div className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        {!checked ? (
          <p className="text-sm text-neutral-500">加载中…</p>
        ) : !hasSession ? (
          <p className="text-sm text-red-600">
            重置链接无效或已过期，请重新申请找回密码
          </p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label className="block text-sm text-neutral-700" htmlFor="password">
              新密码
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand"
            />

            <label
              className="mt-3 block text-sm text-neutral-700"
              htmlFor="confirm"
            >
              确认新密码
            </label>
            <input
              id="confirm"
              type="password"
              required
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-brand"
            />

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              更新密码
            </button>
          </form>
        )}

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {message ? <p className="mt-3 text-sm text-brand">{message}</p> : null}

        <Link href="/login" className="mt-5 block text-sm text-brand">
          返回登录
        </Link>
      </div>
    </main>
  );
}
