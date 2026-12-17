import { rpcServeur } from '../../../../lib/supabase.mjs';
import { corpsAvecJeton, depuisLeSite, refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// Ce que le contact a choisi (adresses masquées), pour la page « Mes rappels ».
export async function POST(req) {
  if (!depuisLeSite(req)) return refus('Demande invalide.', 403);
  const b = await corpsAvecJeton(req);
  if (!b) return refus('Lien invalide.');
  try { return reponse({ etat: (await rpcServeur('rappels_etat', { p_jeton: b.jeton })) || null }); } catch (e) { console.error('rappels etat', e.message); return refus('Indisponible pour le moment.', 500); }
}
