import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  async redirects() {
    return [
      { source: "/inregistrare", destination: "/turnee", permanent: true },
    ];
  },
};

export default nextConfig;
