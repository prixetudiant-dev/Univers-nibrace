import { SITE } from '../lib/config.mjs';
import { PAGES, produitsDe } from '../lib/pages.mjs';
import { produits } from '../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const liste = await produits().catch(() => []);
  const pages = Object.keys(PAGES).filter((n) => produitsDe(PAGES[n], liste).length).map((n) => '/ordinateurs/' + n);
  return ['', '/conseil', '/assistance', '/proforma', '/etudiant', '/conditions', '/confidentialite', '/devenir-revendeur', '/conditions-revendeur', ...pages, ...liste.map((p) => '/produit/' + p.slug)].map((c) => ({ url: SITE + c }));
}
