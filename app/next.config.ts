import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Monorepo root; stops Next from guessing it from stray lockfiles in parent directories.
  outputFileTracingRoot: path.join(__dirname, '..'),
};

export default nextConfig;
