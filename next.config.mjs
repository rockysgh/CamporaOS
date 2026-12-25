/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
    serverComponentsExternalPackages: ['stripe', 'qrcode', 'firebase-admin', 'nodemailer'],
    outputFileTracingExcludes: {
      '*': [
        'node_modules/@swc/core*/**/*',
        'node_modules/@esbuild/**/*',
        'node_modules/webpack/**/*',
        'node_modules/eslint/**/*',
        'node_modules/eslint-config-next/**/*',
        'node_modules/@eslint/**/*',
        'node_modules/typescript/**/*',
        'node_modules/@types/**/*',
        'node_modules/@firebase/eslint-plugin-security-rules/**/*',
        'node_modules/sharp/**/*',
        '**/*.d.ts',
        '**/*.map',
        '.next-dev/**/*',
        '.git/**/*',
        'screenshots/**/*',
      ],
    },
  },
  async redirects() {
    return [
      { source: '/admin-dashboard', destination: '/dashboard/admin', permanent: false },
      { source: '/admin-dashboard/univdetails', destination: '/admin/university', permanent: false },
      { source: '/admin-dashboard/announcements', destination: '/announcements', permanent: false },
      { source: '/admin-dashboard/profile', destination: '/profile', permanent: false },
      { source: '/admin-dashboard/:path*', destination: '/admin/:path*', permanent: false },

      { source: '/super-admin-dashboard', destination: '/dashboard/super-admin', permanent: false },
      { source: '/super-admin-dashboard/univdetails', destination: '/admin/university', permanent: false },
      { source: '/super-admin-dashboard/announcements', destination: '/announcements', permanent: false },
      { source: '/super-admin-dashboard/profile', destination: '/profile', permanent: false },
      { source: '/super-admin-dashboard/:path*', destination: '/admin/:path*', permanent: false },

      { source: '/faculty-dashboard', destination: '/dashboard/faculty', permanent: false },
      { source: '/placement-officer-dashboard', destination: '/dashboard/placement', permanent: false },
      { source: '/society-head-dashboard', destination: '/dashboard/society', permanent: false },
      { source: '/events-organizer-dashboard', destination: '/dashboard/organizer', permanent: false },
      { source: '/library-head-dashboard', destination: '/dashboard/library', permanent: false },

      { source: '/faculty/announcements', destination: '/announcements', permanent: false },
      { source: '/faculty/events', destination: '/events', permanent: false },
      { source: '/faculty/resources', destination: '/resources', permanent: false },
      { source: '/faculty/support', destination: '/support', permanent: false },

      { source: '/admin/announcements', destination: '/announcements', permanent: false },
      { source: '/admin/profile', destination: '/profile', permanent: false },
      { source: '/common/announcements', destination: '/announcements', permanent: false },
      { source: '/verify-login', destination: '/login', permanent: false },
    ];
  },
};

if (process.env.NEXT_DIST_DIR) {
  nextConfig.distDir = process.env.NEXT_DIST_DIR;
}

export default nextConfig;
