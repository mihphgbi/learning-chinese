import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || "http://127.0.0.1:8080";
    return [
      {
        source: "/api/auth/:path*",
        destination: new URL("/api/auth/:path*", backendUrl).toString(),
      },
    ];
  },
};

export default nextConfig;
