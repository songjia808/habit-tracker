import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// .env.local 未填写时应用仍可启动，只是无法读写数据。
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function createClient() {
  // 「记住我」为关闭状态时使用会话级 Cookie，关闭浏览器即失效。
  const remember =
    typeof window === "undefined"
      ? true
      : window.localStorage.getItem("habit:remember") !== "0";

  return createBrowserClient(
    supabaseUrl || "http://127.0.0.1:54321",
    supabaseAnonKey || "unconfigured-anon-key",
    { cookieOptions: remember ? { maxAge: 60 * 60 * 24 * 30 } : { maxAge: undefined } }
  );
}
