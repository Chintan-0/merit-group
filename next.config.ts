import type { NextConfig } from "next";

// Built as static files. Once forms and the portal get a real backend, drop `output: "export"` and run it as a server app.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
