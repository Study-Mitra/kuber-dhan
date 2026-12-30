import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Live URLs end in "/" (/about/, /scheme/fd/); match them so links and canonical paths line up.
  trailingSlash: true,
  // The dev indicator overlays the viewport and corrupts screenshot comparisons.
  devIndicators: false,
};

export default nextConfig;
