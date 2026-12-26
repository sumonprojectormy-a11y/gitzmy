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
    }, {
      source: "/product/cmf-watch-pro-3-ref-8a08f03b6eff",
      destination: "/product/cmf-watch-3-pro-ref-8a08f03b6eff",
      permanent: true,
    }, {
      source: "/product/lenovo-yoga-tab-gen-2-11-wi-fi-12-gb-ram-256-gb-ref-a35e6288fd7c",
      destination: "/product/lenovo-yoga-tab-gen-2-11-1-wi-fi-12-gb-ram-256-gb-ref-a35e6288fd7c",
      permanent: true,
    }, {
      source: "/product/oppo-enco-buds-air-4-ref-2e8104f59a7f",
      destination: "/product/oppo-enco-air4-ref-2e8104f59a7f",
      permanent: true,
    }];
  },
  outputFileTracingIncludes: { "/*": ["./drizzle/*.sql"] },
};
export default nextConfig;
