import type { NextConfig } from "next";

// The API in backend/. Leave BACKEND_URL unset to run the site as a front end demo.
const backend = process.env.BACKEND_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  env: { CONNECTED: backend ? "1" : "" },
  devIndicators: false,
  async rewrites() {
    return backend ? [{ source: "/api/:path*", destination: `${backend}/api/:path*` }] : [];
  },
  trailingSlash: true,
  // Merit Flow used to live at /admin-5/
  async redirects() {
    return [{ source: "/admin-5", destination: "/admin/", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
