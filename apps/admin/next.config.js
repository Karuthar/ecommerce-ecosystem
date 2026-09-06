/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // appDir is now enabled by default in Next.js 16+
  // Remove the experimental.appDir option
  output: 'standalone',
};

module.exports = nextConfig;