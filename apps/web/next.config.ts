import type { NextConfig } from "next";

// The API is plain HTTP, and a page served over HTTPS cannot call it from the browser. So the site
// forwards /api/* to the API on the server side. The browser then only talks to its own origin.
const API_ORIGIN = process.env["API_ORIGIN"] ?? "http://architect-dev-1515995349.us-east-1.elb.amazonaws.com";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_ORIGIN}/:path*` }];
  },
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
