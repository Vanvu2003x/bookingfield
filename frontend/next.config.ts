import type { NextConfig } from "next";

import { join } from "path";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    root: join(process.cwd(), "..")
  }
};

export default nextConfig;
