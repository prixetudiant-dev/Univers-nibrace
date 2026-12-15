export default {
  // Photos produits stockées dans Supabase, allégées par l'optimiseur d'images (voir lib/images.mjs).
  images: { remotePatterns: [new URL('https://pqvsnvaqgkmxrdtcaquh.supabase.co/storage/v1/object/public/**')], formats: ['image/avif', 'image/webp'] },
  experimental: { serverActions: { bodySizeLimit: '4mb' } },
  async redirects() {
    return [{ source: '/favicon.ico', destination: '/icon.png', permanent: true }];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ] }];
  },
};
