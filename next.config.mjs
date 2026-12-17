/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  experimental: { outputFileTracingIncludes: { "/api/**/*": ["./data/snapshot.json"] } },
};
export default nextConfig;
