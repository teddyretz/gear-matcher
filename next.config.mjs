/** @type {import('next').NextConfig} */
const nextConfig = {
  // Bundle per-item JSON catalogs and feeds with serverless functions so API routes
  // and on-demand server renders can read both kite and foil datasets at runtime.
  outputFileTracingIncludes: {
    '/**': [
      './data/kites/**/*.json',
      './data/deals.json',
      './data/foils/**/*.json',
      './data/ecosystems.json',
    ],
  },
  async redirects() {
    return [
      // Retired FindMyKite slugs: keep old links and search results pointing somewhere real.
      {
        source: '/kite/north-orbit-pro-2026',
        destination: '/kite/north-orbit-2026',
        permanent: true,
      },
      {
        source: '/kite/flysurfer-era-2-2026',
        destination: '/kite/flysurfer-era-2025',
        permanent: true,
      },
      // Alias /brands/:brand to canonical /brand/:brand hub pages across all sports.
      {
        source: '/brands/:brand',
        destination: '/brand/:brand',
        permanent: true,
      },
      // Singular index aliases observed in analytics and crawler traffic.
      {
        source: '/kite',
        destination: '/kites',
        permanent: true,
      },
      {
        source: '/foil',
        destination: '/foils',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
