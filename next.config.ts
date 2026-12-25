import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // A page visited moments ago opens instantly. Every action that changes data
    // calls revalidatePath, which drops this cache.
    staleTimes: { dynamic: 30 },
  },
  async redirects() {
    return [
      { source: "/atlas", destination: "/lessons/materials/atlas-formul", permanent: true },
      { source: "/materials", destination: "/lessons", permanent: true },
      { source: "/materials/:slug", destination: "/lessons/materials/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{
          key: "Content-Security-Policy",
          value: "frame-src 'self' https://www.youtube.com",
        }],
      },
      {
        source: "/math-content/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Content-Security-Policy",
            value: [
              "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads",
              "default-src 'none'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "frame-ancestors 'self'",
              "form-action 'none'",
              "base-uri 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
