import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false as any,
  turbopack: {},
  experimental: {
    viewTransition: true,
  },
};

export default nextConfig;
