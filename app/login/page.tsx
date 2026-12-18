"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Mode = "signin" | "signup" | "forgot";

const HEADLINES: Record<Mode, string> = {
  signin: "欢迎回来，继续坚持你的习惯 ✅",
  signup: "创建账号，从今天开始打卡",
  forgot: "找回密码，接着打卡",
};

const SUBTITLES: Record<Mode, string> = {
  signin: "登录后看看今天的打卡进度",
  signup: "注册后就能添加习惯并每天打卡",
  forgot: "输入注册邮箱获取重置链接",
};

type AuthErrorLike = {
  name?: string;
  message?: string;
  status?: number;
  code?: string;
} | null;

/** 区分网络不可达、限流与真实凭据错误，避免网络问题被误报成密码错误 */
function signInErrorMessage(error: AuthErrorLike): string {
  if (!error) return "";
  const name = error.name ?? "";
  const message = error.message ?? "";

  if (
    name === "AuthRetryableFetchError" ||
    error.status === 0 ||
    /failed to fetch|network|fetch|timeout|load failed/i.test(message)
  ) {
    return "连不上服务器，请检查手机网络后重试（可换 Wi-Fi 或流量再试）";
  }
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    /rate limit/i.test(message)
  ) {
    return "尝试次数太频繁，请等几分钟再试，或换一个网络再试";
  }
  if (error.code === "email_not_confirmed") {
    return "邮箱还没有验证，请先到邮箱里点验证链接";
  }
  return "邮箱或密码不正确";
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (window.location.search.includes("reason=auth")) {
      setNotice("请先登录");
    }
    if (window.localStorage.getItem("habit:remember") === "0") {
      setRemember(false);
    }
  }, []);

  // 密码限制：8 位以上，且同时包含字母与数字
  const passwordChecks = [
    { label: "至少 8 位", ok: password.length >= 8 },
    { label: "包含字母", ok: /[a-zA-Z]/.test(password) },
    { label: "包含数字", ok: /\d/.test(password) },
  ];

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setMessage("");
    setPassword("");
    setShowPassword(false);
  }

  function handleRemember(next: boolean) {
    setRemember(next);
    window.localStorage.setItem("habit:remember", next ? "1" : "0");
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

      // 手机键盘/密码管理器偶尔会在首尾留下不可见空格：失败后用去空格版本再试一次
      if (signInError && password !== password.trim()) {
        const { error: retryError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password.trim(),
        });
        setSubmitting(false);
        if (retryError) {
          setError(signInErrorMessage(retryError));
          return;
        }
        router.replace("/dashboard");
        return;
      }

      setSubmitting(false);
      if (signInError) {
        setError(signInErrorMessage(signInError));
        return;
      }
      router.replace("/dashboard");
      return;
    }

    if (mode === "signup") {
      if (!passwordChecks.every((item) => item.ok)) {
        setSubmitting(false);
        setError("密码需 8 位以上，且同时包含字母和数字");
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
      const code = resetError.code ?? "";
      const status = resetError.status ?? 0;
      if (code === "email_address_invalid") {
        setError("这个邮箱地址无效，请换一个常用邮箱");
      } else if (code === "over_email_send_rate_limit" || status === 429) {
        setError("发送太频繁了，请稍等一分钟再试");
      } else {
        setError("发送失败，请稍后重试");
      }
      return;
    }
    setMessage("如果该邮箱已注册，重置链接已发送");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fbfaf5] px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/login-bg.jpg')" }}
        />
        {/* 米白 + 浅薄荷的低饱和遮罩，压住高光又保留照片的柔和感 */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#fffdf8]/70 via-[#eefaf3]/40 to-[#eaf6ff]/70" />
      </div>

      {/* 打卡对勾小装饰 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        <span className="absolute left-[12%] top-[20%] flex h-11 w-11 rotate-[-8deg] items-center justify-center rounded-2xl bg-white/70 text-emerald-500 shadow-[0_10px_24px_-14px_rgba(16,94,72,0.6)] backdrop-blur">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5 9 17.5 20 6.5" />
          </svg>
        </span>
        <span className="absolute right-[14%] top-[30%] flex h-9 w-9 rotate-[10deg] items-center justify-center rounded-full bg-sky-100/80 text-sky-500 shadow-[0_10px_24px_-14px_rgba(2,132,199,0.5)] backdrop-blur">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5 9 17.5 20 6.5" />
          </svg>
        </span>
        <span className="absolute bottom-[16%] left-[18%] flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-500 backdrop-blur">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12.5 9 17.5 20 6.5" />
          </svg>
        </span>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-[28px] border border-white/80 bg-white/90 p-7 shadow-[0_28px_70px_-38px_rgba(16,94,72,0.55)] backdrop-blur-md sm:p-9">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 text-emerald-600 ring-1 ring-white/90">
              {/* 打卡图标：日历 + 对勾 */}
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" />
                <path d="M8 3.2v3.4M16 3.2v3.4M3.5 10h17" />
                <path d="M8.8 14.6l2.2 2.2 4.2-4.4" />
              </svg>
            </span>
            <h1 className="mt-4 text-[19px] font-semibold leading-snug text-emerald-950">
              {HEADLINES[mode]}
            </h1>
            <p className="mt-1.5 text-sm text-emerald-900/55">
              {notice || SUBTITLES[mode]}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7">
            <label className="block text-sm font-medium text-emerald-900/80" htmlFor="email">
              邮箱
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-emerald-900/10 bg-white/90 px-4 py-2.5 text-sm text-emerald-950 outline-none transition placeholder:text-emerald-900/30 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
            />

            {mode !== "forgot" ? (
              <>
                <label className="mt-4 block text-sm font-medium text-emerald-900/80" htmlFor="password">
                  密码
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-2xl border border-emerald-900/10 bg-white/90 px-4 py-2.5 pr-12 text-sm text-emerald-950 outline-none transition placeholder:text-emerald-900/30 focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "隐藏密码" : "显示密码"}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-emerald-900/45 transition hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18" />
                        <path d="M10.6 6.3A9.5 9.5 0 0121 12s-1.5 2.4-4 4.2M6.4 7.9C4.2 9.4 3 12 3 12s3.2 5.5 9 5.5c1.4 0 2.6-.3 3.7-.8" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12s3.2-5.5 9-5.5S21 12 21 12s-3.2 5.5-9 5.5S3 12 3 12z" />
                        <circle cx="12" cy="12" r="2.6" />
                      </svg>
                    )}
                  </button>
                </div>

                {mode === "signup" ? (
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
                ) : null}
              </>
            ) : null}

            {mode === "signin" ? (
              <div className="mt-4 flex items-center justify-between gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-emerald-900/65">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => handleRemember(event.target.checked)}
                    className="h-4 w-4 rounded border-emerald-900/20 text-emerald-600 accent-emerald-600"
                  />
                  记住我
                </label>
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-sm text-emerald-900/55 transition hover:text-emerald-700"
                >
                  忘记密码
                </button>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white shadow-[0_14px_30px_-16px_rgba(5,150,105,0.9)] transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60"
            >
              {submitting
                ? "请稍候…"
                : mode === "signin"
                  ? "开始今天的打卡"
                  : mode === "signup"
                    ? "注册并开始打卡"
                    : "发送重置链接"}
            </button>

            {error ? (
              <p className="mt-3 rounded-xl bg-rose-50/90 px-3 py-2 text-sm text-rose-600">{error}</p>
            ) : null}
            {message ? (
              <p className="mt-3 rounded-xl bg-emerald-50/90 px-3 py-2 text-sm text-emerald-700">{message}</p>
            ) : null}
            {mode === "forgot" && message ? (
              <p className="mt-2 text-xs leading-relaxed text-emerald-900/50">
                小提示：收到邮件后，把重置链接复制到浏览器地址栏打开更稳妥；部分邮箱客户端会自动预览链接，可能让一次性的链接提前失效。
              </p>
            ) : null}

            <div className="mt-6 border-t border-emerald-900/10 pt-4 text-center text-sm">
              {mode === "signin" ? (
                <p className="text-emerald-900/55">
                  还没有账号？
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="ml-1 font-medium text-emerald-700 transition hover:text-emerald-800"
                  >
                    注册新账号
                  </button>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="font-medium text-emerald-700 transition hover:text-emerald-800"
                >
                  返回登录
                </button>
              )}
            </div>
          </form>
        </div>

        <p className="mt-4 text-center">
          <span className="inline-block rounded-full bg-white/65 px-3.5 py-1 text-xs text-emerald-900/60 backdrop-blur-sm">
            每一次打卡，都是在照顾未来的自己
          </span>
        </p>
      </div>
    </main>
  );
}
