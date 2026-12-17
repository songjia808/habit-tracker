"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type OtpType = "recovery" | "signup" | "invite" | "magiclink" | "email_change" | "email";

const OTP_TYPES: OtpType[] = [
  "recovery",
  "signup",
  "invite",
  "magiclink",
  "email_change",
  "email",
];

export default function AuthConfirmPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    async function confirm() {
      if (!isSupabaseConfigured) {
        setError("本地未配置 Supabase，无法完成验证");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const rawType = params.get("type") ?? "recovery";
      const code = params.get("code");
      const next = params.get("next") || "/reset-password";

      const supabase = createClient();

      // 优先用 token_hash 验证：不依赖发起请求那台浏览器的 PKCE 校验串，跨设备也能用
      if (tokenHash) {
        if (!OTP_TYPES.includes(rawType as OtpType)) {
          setError("邮件链接缺少必要的验证信息，请重新申请");
          return;
        }
        const { error: otpError } = await supabase.auth.verifyOtp({
          type: rawType as OtpType,
          token_hash: tokenHash,
        });
        if (otpError) {
          setError("邮件链接已失效或已被使用，请重新申请");
          return;
        }
        router.replace(next);
        return;
      }

      // 兼容仍在使用 {{ .ConfirmationURL }} 的邮件模板：回落为 code 换取会话
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError("链接需要在申请重置的同一浏览器中打开，请重新申请找回密码");
          return;
        }
        router.replace(next);
        return;
      }

      setError("邮件链接缺少必要的验证信息，请重新申请");
    }

    confirm();
  }, [router]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fbfaf5] px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/login-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#fffdf8]/70 via-[#eefaf3]/40 to-[#eaf6ff]/70" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[28px] border border-white/80 bg-white/90 p-8 text-center shadow-[0_28px_70px_-38px_rgba(16,94,72,0.55)] backdrop-blur-md">
        {error ? (
          <>
            <p className="text-base font-semibold text-emerald-950">验证未通过</p>
            <p className="mt-2 rounded-xl bg-rose-50/90 px-3 py-2 text-sm text-rose-600">{error}</p>
            <Link
              href="/login"
              className="mt-5 inline-block text-sm font-medium text-emerald-700 transition hover:text-emerald-800"
            >
              返回登录
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-sky-100 text-emerald-600">
              <svg viewBox="0 0 24 24" className="h-6 w-6 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12.5 9 17.5 20 6.5" />
              </svg>
            </span>
            <p className="mt-4 text-sm text-emerald-900/60">正在验证邮件链接…</p>
          </>
        )}
      </div>
    </main>
  );
}
