// Vercel 自带构建与运行时，不需要 standalone 产物；本地与自托管（含当前预览环境）仍保留 standalone。
// Vercel 构建时会自动注入 VERCEL=1，据此做条件判断。
const isVercel = Boolean(process.env.VERCEL);

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(isVercel ? {} : { output: "standalone" }),
};

export default nextConfig;
