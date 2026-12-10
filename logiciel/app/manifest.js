export default function manifest() {
  return {
    name: 'UN Gestion', short_name: 'UN Gestion', description: 'Stock, factures, devis et dettes de votre boutique',
    start_url: '/b', scope: '/', display: 'standalone', background_color: '#F5F7FB', theme_color: '#0B1F44', lang: 'fr',
    icons: [{ src: '/icone-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
  };
}
