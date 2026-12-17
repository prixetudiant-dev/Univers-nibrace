import { rpcServeur } from '../../../../lib/supabase.mjs';
import { corpsAvecJeton, depuisLeSite, refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// Confirmation de l'adresse email (bouton de la page « Mes rappels », jamais par simple ouverture du lien).
export async function POST(req) {
  if (!depuisLeSite(req)) return refus('Demande invalide.', 403);
  const b = await corpsAvecJeton(req);
  if (!b) return refus('Lien invalide.');
  try { return (await rpcServeur('rappels_confirmer', { p_jeton: b.jeton })) ? reponse({ ok: true }) : refus('Lien expiré ou déjà utilisé pour une désinscription.', 404); }
  catch (e) { console.error('rappels confirmer', e.message); return refus('Indisponible pour le moment.', 500); }
}
