const nextConfig = {
  // Keep production verification separate from the live preview's .next directory.
  distDir: process.env.NEXT_DIST_DIR || '.next'
};

export default nextConfig;
