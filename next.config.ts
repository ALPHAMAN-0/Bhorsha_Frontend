import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only for the Docker image: a folder that runs without node_modules. `pnpm start` and Vercel do not use it.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  // The address of the driver's sign-up before it had a page of its own.
  redirects: () => [
    { source: "/register", has: [{ type: "query", key: "role", value: "DRIVER" }], destination: "/register/driver", permanent: true },
  ],
  // No other site may show this app in a frame, where someone could be tricked into pressing its buttons.
  headers: () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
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
