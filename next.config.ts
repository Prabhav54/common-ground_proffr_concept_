import type { NextConfig } from "next";

// Cache Components is off on purpose: every screen here is per-session and
// dynamic, and the classic request/response model is easier to reason about.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
