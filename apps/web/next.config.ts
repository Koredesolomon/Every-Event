import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser talks to /api on the web origin, so the session cookie is first-party.
  // On Vercel, vercel.json routes /api to the API service before Next sees it.
  async rewrites() {
    if (process.env.VERCEL) return [];
    return [{ source: "/api/:path*", destination: `${process.env.API_URL ?? "http://localhost:4000"}/:path*` }];
  },
  // Vercel answers 404 for /_next/image in this multi-service setup, so images are served as they are.
  images: { unoptimized: true },
  cacheComponents: true,
  partialPrefetching: true,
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
