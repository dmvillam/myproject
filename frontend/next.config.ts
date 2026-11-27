import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La página es 100 % estática: `npm run build` genera el sitio en ./out.
  output: "export",
  images: {
    unoptimized: true,
  },
  devIndicators: false,
  allowedDevOrigins: ["my.project"],
};

export default nextConfig;
