import { SITE } from '../lib/config.mjs';

export default function robots() {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/equipe', '/revendeur', '/api/', '/panier'] }, sitemap: SITE + '/sitemap.xml' };
}
