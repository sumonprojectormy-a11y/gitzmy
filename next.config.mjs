/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingExcludes: { "/*": ["./data/**/*"] },
  devIndicators: false,
  outputFileTracingIncludes: { "/*": ["./drizzle/*.sql"] },
};
export default nextConfig;
