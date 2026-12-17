const createNextIntlPlugin = require("next-intl/plugin");

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "https://luxuscarrental.com",
  },

  poweredByHeader: false,

  // Redirects are managed in the admin (/admin/redirects) and applied by
  // proxy.ts. The old hard-coded list was moved into the database by
  // prisma/seed-cms.ts so editors can change it without a deploy.

  images: {
    // Car photos are served through Next's optimiser (resized WebP) instead
    // of the original multi-megabyte uploads.
    formats: ["image/webp"],
    deviceSizes: [420, 640, 828, 1080, 1280, 1600, 1920],
    imageSizes: [48, 96, 160, 256, 360],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "luxuscarrental.com", pathname: "/uploads/**" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },

  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      {
        source: "/uploads/:all*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, immutable" },
          // Uploaded files are only ever images: never let one run as a page.
          { key: "Content-Security-Policy", value: "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
