import type { NextConfig } from "next";
import { resolve } from "node:path";

const nextConfig: NextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: resolve(__dirname, ".."),
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    const backend = process.env.ADMIN_BACKEND_URL || "http://127.0.0.1:8081";
    return ["/api/admin/auth/:path*", "/api/admin/vocabulary/:path*"].map((source) => ({
      source,
      destination: new URL(source, backend).toString(),
    }));
  },
};

export default nextConfig;
