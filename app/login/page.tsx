"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "forgot";

const TITLES: Record<Mode, string> = {
  signin: "登录",
  signup: "注册",
  forgot: "找回密码",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (window.location.search.includes("reason=auth")) {
      setNotice("请先登录");
    }
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setMessage("");
    setPassword("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!isSupabaseConfigured) {
      setError(
        "本地未配置 Supabase：请在 .env.local 填写 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY，并在 Supabase 执行 supabase/schema.sql"
      );
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const origin = window.location.origin;

    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setSubmitting(false);
      if (signInError) {
        setError("邮箱或密码不正确");
        return;
      }
      router.replace("/dashboard");
      return;
    }

    if (mode === "signup") {
      if (password.length < 6) {
        setSubmitting(false);
        setError("密码至少 6 位");
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${origin}/login` },
      });
      setSubmitting(false);
      if (signUpError) {
        setError("注册失败，请稍后重试");
        return;
      }
      if (data.session) {
        router.replace("/dashboard");
        return;
      }
      setMessage("注册成功，请查收邮箱完成验证");
      return;
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${origin}/reset-password` }
    );
    setSubmitting(false);
    if (resetError) {
      setError("发送失败，请稍后重试");
      return;
    }
    setMessage("如果该邮箱已注册，重置链接已发送");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-emerald-50 px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/login-bg.jpg')" }}
        />
        {/* 柔化遮罩：上淡下淡、中间透，既压住高光又保证文字与输入框清晰 */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-white/15 to-white/55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.18),rgba(255,255,255,0.55))]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        <h1 className="text-center text-2xl font-semibold text-neutral-900">
          打卡系统
        </h1>
        <p className="mt-1 text-center text-sm text-neutral-600">
          {notice || (mode === "forgot" ? "输入注册邮箱获取重置链接" : "使用邮箱登录或注册")}
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl border border-white/80 bg-white/95 p-6 shadow-xl shadow-emerald-900/10 backdrop-blur-sm"
        >
        <h2 className="text-base font-medium text-neutral-900">{TITLES[mode]}</h2>

        <label className="mt-4 block text-sm text-neutral-700" htmlFor="email">
          邮箱
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mt-1 w-full rounded-xl border border-neutral-300 bg-white/95 px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-brand focus:bg-white"
        />

        {mode !== "forgot" ? (
          <>
            <label
              className="mt-3 block text-sm text-neutral-700"
              htmlFor="password"
            >
              密码
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white/95 px-3 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-brand focus:bg-white"
            />
          </>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 w-full rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {mode === "signin"
            ? "登录"
            : mode === "signup"
              ? "注册"
              : "发送重置链接"}
        </button>

        {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
        {message ? <p className="mt-3 text-sm text-brand">{message}</p> : null}

        <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
          {mode === "signin" ? (
            <>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="text-brand"
              >
                注册新账号
              </button>
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-neutral-500"
              >
                忘记密码
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="text-brand"
            >
              返回登录
            </button>
          )}
        </div>
      </form>
      </div>
    </main>
  );
}
