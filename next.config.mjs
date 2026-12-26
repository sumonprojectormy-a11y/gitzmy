/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingExcludes: { "/*": ["./data/**/*"] },
  devIndicators: false,
  async redirects() {
    return [{
      source: "/product/realme-nexal-pad-lte-6-gb-ram-256-gb-ref-4aacab3f4aa5",
      destination: "/product/nexal-pad-lte-6-gb-ram-256-gb-ref-4aacab3f4aa5",
      permanent: true,
    }];
  },
  outputFileTracingIncludes: { "/*": ["./drizzle/*.sql"] },
};
export default nextConfig;
