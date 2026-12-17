import { rpcServeur } from '../../../../lib/supabase.mjs';
import { estJeton } from '../../../../lib/rappels.mjs';
import { refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// Désinscription : bouton du site, ou désinscription en un clic des messageries (?j=… dans l'adresse).
export async function POST(req) {
  const b = await req.json().catch(() => null);
  const jeton = new URL(req.url).searchParams.get('j') || b?.jeton;
  if (!estJeton(jeton)) return refus('Lien invalide.');
  try { await rpcServeur('rappels_desinscrire', { p_jeton: jeton }); return reponse({ ok: true }); }
  catch (e) { console.error('rappels desinscription', e.message); return refus('Indisponible pour le moment. Réessayez.', 500); }
}
