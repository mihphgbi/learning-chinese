import type { NextConfig } from "next";
import { resolve } from "node:path";
import { DEFAULT_ADMIN_BACKEND_URL } from "./src/constants/backend";

const nextConfig: NextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  outputFileTracingRoot: resolve(__dirname, ".."),
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    const backend = process.env.ADMIN_BACKEND_URL || DEFAULT_ADMIN_BACKEND_URL;
    return [
      "/api/admin/auth/login",
      "/api/admin/auth/me",
      "/api/admin/vocabulary",
      "/api/admin/vocabulary/lessons",
      "/api/admin/vocabulary/preview",
      "/api/admin/vocabulary/import",
      "/api/admin/vocabulary/:wordId",
      "/api/admin/vocabulary/:wordId/classification",
    ].map((source) => ({
      source,
      destination: new URL(source, backend).toString(),
    }));
  },
};

export default nextConfig;
