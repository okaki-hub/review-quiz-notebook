import type { NextConfig } from "next";

// スマホなど別の端末から開発サーバーを開くときに許可するアドレス(カンマ区切り)。
// 例: ALLOWED_DEV_ORIGINS=192.168.0.10,100.64.0.1(.env.local に書いてもよい)
const allowedDevOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins,
};

export default nextConfig;
