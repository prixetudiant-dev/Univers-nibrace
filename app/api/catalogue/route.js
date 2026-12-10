import { photos } from '../../../components/Photo';
import { categories, produits } from '../../../lib/supabase.mjs';
import { SITE } from '../../../lib/config.mjs';
import { csvCatalogue, raisons } from '../../../lib/publicite.mjs';

// Flux catalogue lu par Meta (et TikTok) : produits publiés, en stock, complets. Toujours à jour.
export async function GET() {
  try {
    const [liste, cats] = await Promise.all([produits(), categories().catch(() => [])]);
    const nom = new Map(cats.map((c) => [c.id, c.name]));
    const lignes = liste.map((p) => ({ p, images: photos(p).map((i) => new URL(i.src, SITE).href) }))
      .filter(({ p, images }) => raisons(p, images.length).length === 0)
      .map(({ p, images }) => ({ p, images, categorie: nom.get(p.category_id),
        lien: `${SITE}/produit/${p.slug}?utm_source=catalogue&utm_medium=publicite` }));
    return new Response(csvCatalogue(lignes), { headers: {
      'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'public, max-age=900, s-maxage=900',
      'Content-Disposition': 'inline; filename="catalogue-univers-nibrace.csv"' } });
  } catch (e) {
    console.error('catalogue', e.message);
    return new Response('Catalogue indisponible', { status: 503 });
  }
}
