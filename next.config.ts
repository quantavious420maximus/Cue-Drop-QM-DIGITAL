import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The QR remote loads Next dev assets through this Mac's private LAN address.
  allowedDevOrigins: Object.values(networkInterfaces()).flatMap(list => list ?? [])
    .filter(ip => ip.family === 'IPv4' && !ip.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip.address))
    .map(ip => ip.address),
  // Apply the same Tailwind compiler when building with next build --webpack.
  webpack(config) {
    config.module.rules.push({
      test: /globals\.css$/,
      enforce: 'pre',
      use: ['@tailwindcss/turbopack'],
    })
    return config
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // only the app itself may frame its pages (the director's wall does); nobody else
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
    ]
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
