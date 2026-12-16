import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// .env.local 未填写时应用仍可启动，只是无法读写数据。
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export function createClient() {
  return createBrowserClient(
    supabaseUrl || "http://127.0.0.1:54321",
    supabaseAnonKey || "unconfigured-anon-key"
  );
}
