import type { NextConfig } from "next";
import { DEFAULT_BACKEND_URL } from "./src/constants/backend";

const nextConfig: NextConfig = {
  output: process.env.NEXT_STANDALONE === "1" ? "standalone" : undefined,
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL || DEFAULT_BACKEND_URL;
    return [
      "/api/users/login",
      "/api/users/register",
      "/api/users/refresh",
      "/api/users/logout",
      "/api/users/me",
      "/api/users/me/level",
      "/api/users/levels",
      "/api/lessons",
      "/api/lessons/:lessonId/vocabulary",
      "/api/practice/sessions",
      "/api/practice/sessions/:sessionId",
      "/api/practice/sessions/:sessionId/answers",
    ].map((source) => ({ source, destination: new URL(source, backendUrl).toString() }));
  },
};

export default nextConfig;
