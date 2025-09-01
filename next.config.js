/** @type {import('next').NextConfig} */
const nextConfig = {
  // External packages for server components
  serverExternalPackages: ["ws"],

  // Cloudflare Workers compatibility
  // output: "export", // Temporarily disabled for development
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  distDir: "dist",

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
