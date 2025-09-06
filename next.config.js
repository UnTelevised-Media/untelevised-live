/** @type {import('next').NextConfig} */
const nextConfig = {
  // External packages for server components
  serverExternalPackages: ["ws"],

  // Cloudflare Pages static export (API routes handled by Functions)
  output: "export",
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  distDir: "dist",

  // Exclude large files from static export
  assetPrefix: process.env.CF_PAGES ? undefined : "",

  // Configure cache directory outside of dist for Cloudflare Pages
  cacheHandler: process.env.CF_PAGES
    ? undefined
    : require.resolve("./cache-handler.js"),
  cacheMaxMemorySize: process.env.CF_PAGES ? 0 : 50 * 1024 * 1024, // 50MB

  // Image optimization for Cloudflare
  images: {
    unoptimized: true,
    domains: [
      "live.woke.net",
      "live2.woke.net",
      "i.ytimg.com",
      "static-cdn.jtvnw.net",
      "vod-secure.twitch.tv",
    ],
  },

  // Webpack configuration for HLS.js and WebSocket support
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }

    // Configure cache for Cloudflare Pages compatibility
    // Disable filesystem cache to prevent large cache files
    if (process.env.CF_PAGES) {
      config.cache = false;
    } else {
      // Use memory cache for local development
      config.cache = {
        type: "memory",
      };
    }

    // Handle video files
    config.module.rules.push({
      test: /\.(mp4|webm|ogg|swf|ogv)$/,
      use: {
        loader: "file-loader",
        options: {
          publicPath: "/_next/static/videos/",
          outputPath: "static/videos/",
        },
      },
    });

    return config;
  },

  // Headers for CORS and security
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,POST,PUT,DELETE,OPTIONS",
          },
          {
            key: "Access-Control-Allow-Headers",
            value: "Content-Type, Authorization",
          },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },

  // Redirects for legacy URLs
  async redirects() {
    return [
      {
        source: "/streams",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
