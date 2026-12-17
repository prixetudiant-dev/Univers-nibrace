import { rpcServeur } from '../../../../lib/supabase.mjs';
import { estUuid } from '../../../../lib/outils.mjs';
import { corpsAvecJeton, depuisLeSite, refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// « Me prévenir » : baisse de prix ou retour en stock d'un produit.
export async function POST(req) {
  if (!depuisLeSite(req)) return refus('Demande invalide.', 403);
  const b = await corpsAvecJeton(req);
  if (!b || !estUuid(b.produit)) return refus('Demande invalide.');
  try {
    const ok = await rpcServeur('rappels_suivre', { p_jeton: b.jeton, p_produit: b.produit });
    return ok ? reponse({ ok: true }) : refus('Inscription introuvable. Inscrivez-vous à nouveau.', 404);
  } catch (e) {
    if (e.message === 'TROP_DE_SUIVIS') return refus('Vous suivez déjà 30 produits.', 409);
    console.error('rappels suivi', e.message);
    return refus('Impossible pour le moment. Réessayez.', 500);
  }
}
