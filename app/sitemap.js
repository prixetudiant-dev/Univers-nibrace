import { SITE } from '../lib/config.mjs';
import { produits } from '../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const liste = await produits().catch(() => []);
  return ['', '/conseil', '/etudiant', ...liste.map((p) => '/produit/' + p.slug)].map((c) => ({ url: SITE + c }));
}
