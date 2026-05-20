import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Move Next.js dev badge to bottom-right so it doesn't overlap
  // our bottom-left AUTO DEMO / HOW IT WORKS buttons.
  devIndicators: {
    position: 'bottom-right',
  },
};

export default nextConfig;
