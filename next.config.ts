import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Product thumbnails / avatars — final host tracked by OPEN_QUESTIONS Q7
      { protocol: "https", hostname: "**" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
