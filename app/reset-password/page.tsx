"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type OtpType = "recovery" | "signup" | "invite" | "magiclink" | "email_change" | "email";

function parseHash(hash: string) {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  return new URLSearchParams(raw);
}

export default function ResetPasswordPage() {
  const [hasSession, setHasSession] = useState(false);
  const [checked, setChecked] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const passwordChecks = [
    { label: "至少 8 位", ok: password.length >= 8 },
    { label: "包含字母", ok: /[a-zA-Z]/.test(password) },
    { label: "包含数字", ok: /\d/.test(password) },
  ];

  useEffect(() => {
    async function checkSession() {
      if (!isSupabaseConfigured) {
        setLinkError("本地未配置 Supabase，无法完成重置");
        setChecked(true);
        return;
      }

      const supabase = createClient();
      const query = new URLSearchParams(window.location.search);
      const hash = parseHash(window.location.hash);

      // 1. 已经处于登录态时优先给表单，避免旧链接残留的错误参数被误判为失效
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        setHasSession(true);
        setChecked(true);
        return;
      }

      // 2. 邮件链接本身带回了错误（过期 / 已被使用 / 被拒绝）
      const hashError = hash.get("error") || query.get("error");
      const hashErrorCode = hash.get("error_code") || query.get("error_code");
      if (hashErrorCode || hashError) {
        setLinkError(
          hashErrorCode === "otp_expired"
            ? "这个重置链接已失效或已被使用过，请重新申请找回密码"
            : "重置链接验证未通过，请重新申请找回密码"
        );
        setChecked(true);
        return;
      }

      // 3. 兼容 {{ .ConfirmationURL }} 模板：query 带 code（PKCE）
      const code = query.get("code");
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setLinkError(
            "这个链接需要在申请重置的同一浏览器中打开，请重新申请找回密码"
          );
          setChecked(true);
          return;
        }
        const { data } = await supabase.auth.getSession();
        setHasSession(Boolean(data.session));
        setChecked(true);
        return;
      }

      // 4. 兼容 implicit 流程：hash 里直接带 access_token / refresh_token
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          setLinkError("这个重置链接已失效，请重新申请找回密码");
          setChecked(true);
          return;
        }
        setHasSession(true);
        setChecked(true);
        return;
      }

      // 5. 直接带 token_hash（/auth/confirm 之外的兜底）
      const tokenHash = query.get("token_hash");
      if (tokenHash) {
        const type = (query.get("type") ?? "recovery") as OtpType;
        const { error: otpError } = await supabase.auth.verifyOtp({
          type,
          token_hash: tokenHash,
        });
        if (otpError) {
          setLinkError("这个重置链接已失效或已被使用过，请重新申请找回密码");
          setChecked(true);
          return;
        }
        setHasSession(true);
        setChecked(true);
        return;
      }

      setLinkError("请从重置密码邮件中的链接进入本页");
      setChecked(true);
    }
    checkSession();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!passwordChecks.every((item) => item.ok)) {
      setError("密码需 8 位以上，且同时包含字母和数字");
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
      const detail = updateError.message.toLowerCase();
      setError(
        detail.includes("different from the old password")
          ? "新密码不能与当前密码相同，请换一个"
          : detail.includes("should be at least")
            ? "密码长度不符合要求，请至少输入 8 位"
            : "密码更新失败，请重新打开重置链接"
      );
      return;
    }
    await supabase.auth.signOut();
    setPassword("");
    setConfirm("");
    setHasSession(false);
    setLinkError("");
    setUpdated(true);
    // 清掉地址栏里的 code / token，刷新后不会再把已用过的链接判成失效
    window.history.replaceState({}, "", "/reset-password");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fbfaf5] px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/login-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#fffdf8]/70 via-[#eefaf3]/40 to-[#eaf6ff]/70" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-[28px] border border-white/80 bg-white/90 p-7 shadow-[0_28px_70px_-38px_rgba(16,94,72,0.55)] backdrop-blur-md sm:p-9">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 text-emerald-600 ring-1 ring-white/90">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4.5" y="10" width="15" height="10.5" rx="3" />
                <path d="M8 10V7.5a4 4 0 018 0V10" />
                <path d="M12 14.2v2.6" />
              </svg>
            </span>
            <h1 className="mt-4 text-[19px] font-semibold leading-snug text-emerald-950">
              设置新密码，继续你的打卡
            </h1>
            <p className="mt-1.5 text-sm text-emerald-900/55">
              {updated
                ? "密码已经更新完成"
                : hasSession
                  ? "输入两次新密码即可完成重置"
                  : "校验邮件链接后即可设置新密码"}
            </p>
          </div>

          {!checked ? (
            <p className="mt-7 text-center text-sm text-emerald-900/50">正在校验链接…</p>
          ) : updated ? (
            <div className="mt-6">
              <p className="rounded-xl bg-emerald-50/90 px-3 py-2.5 text-sm text-emerald-700">
                密码已更新，请用新密码登录
              </p>
              <Link
                href="/login"
                className="mt-4 block w-full rounded-2xl bg-emerald-600 px-4 py-3 text-center text-sm font-medium text-white shadow-[0_14px_30px_-16px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700"
              >
                去登录
              </Link>
            </div>
          ) : !hasSession ? (
            <div className="mt-6">
              <p className="rounded-xl bg-rose-50/90 px-3 py-2 text-sm text-rose-600">
                {linkError || "重置链接无效或已过期，请重新申请找回密码"}
              </p>
              <Link
                href="/login"
                className="mt-4 block w-full rounded-2xl bg-emerald-600 px-4 py-3 text-center text-sm font-medium text-white shadow-[0_14px_30px_-16px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700"
              >
                返回登录页重新申请
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7">
              <label className="block text-sm font-medium text-emerald-900/80" htmlFor="password">
                新密码
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-2xl border border-emerald-900/10 bg-white/90 px-4 py-2.5 pr-12 text-sm text-emerald-950 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "隐藏密码" : "显示密码"}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-emerald-900/45 transition hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12s3.2-5.5 9-5.5S21 12 21 12s-3.2 5.5-9 5.5S3 12 3 12z" />
                    <circle cx="12" cy="12" r="2.6" />
                  </svg>
                </button>
              </div>

              <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
                {passwordChecks.map((item) => (
                  <li
                    key={item.label}
                    className={
                      item.ok
                        ? "inline-flex items-center gap-1 text-xs text-emerald-600"
                        : "inline-flex items-center gap-1 text-xs text-emerald-900/35"
                    }
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12.5 9 17.5 20 6.5" />
                    </svg>
                    {item.label}
                  </li>
                ))}
              </ul>

              <label className="mt-4 block text-sm font-medium text-emerald-900/80" htmlFor="confirm">
                确认新密码
              </label>
              <div className="relative mt-1.5">
                <input
                  id="confirm"
                  type={showConfirm ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className="w-full rounded-2xl border border-emerald-900/10 bg-white/90 px-4 py-2.5 pr-12 text-sm text-emerald-950 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? "隐藏密码" : "显示密码"}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-emerald-900/45 transition hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12s3.2-5.5 9-5.5S21 12 21 12s-3.2 5.5-9 5.5S3 12 3 12z" />
                    <circle cx="12" cy="12" r="2.6" />
                  </svg>
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-[0_14px_30px_-16px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
              >
                {submitting ? "请稍候…" : "保存新密码"}
              </button>

              {error ? (
                <p className="mt-3 rounded-xl bg-rose-50/90 px-3 py-2 text-sm text-rose-600">{error}</p>
              ) : null}
            </form>
          )}

          {updated ? null : (
            <div className="mt-6 border-t border-emerald-900/10 pt-4 text-center text-sm">
              <Link
                href="/login"
                className="font-medium text-emerald-700 transition hover:text-emerald-800"
              >
                返回登录
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
