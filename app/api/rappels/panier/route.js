import { rpcServeur } from '../../../../lib/supabase.mjs';
import { articlesPanier } from '../../../../lib/rappels.mjs';
import { corpsAvecJeton, depuisLeSite } from '../../../../lib/rappels-serveur.mjs';

// Copie du panier d'un contact inscrit, pour le rappel « panier abandonné ». Vide = plus de rappel.
export async function POST(req) {
  if (!depuisLeSite(req)) return new Response(null, { status: 403 });
  const b = await corpsAvecJeton(req);
  if (!b) return new Response(null, { status: 400 });
  try { await rpcServeur('rappels_panier', { p_jeton: b.jeton, p_articles: articlesPanier(b.articles) }); } catch (e) { console.error('rappels panier', e.message); return new Response(null, { status: 503 }); }
  return new Response(null, { status: 204 });
}
