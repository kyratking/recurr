import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@subtracker/core",
    "@subtracker/store",
    "@subtracker/catalog",
    "@subtracker/fx",
  ],
};

export default nextConfig;
