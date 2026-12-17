import { rpcServeur } from '../../../../lib/supabase.mjs';
import { abonnementValide } from '../../../../lib/rappels.mjs';
import { depuisLeSite, refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// Inscription aux rappels (email, WhatsApp, notifications), ou changement des choix d'un contact déjà inscrit.
export async function POST(req) {
  if (!depuisLeSite(req)) return refus('Demande invalide.', 403);
  const a = abonnementValide(await req.json().catch(() => null));
  if (a.erreur) return refus(a.erreur);
  const v = a.valeur;
  try {
    const r = await rpcServeur('rappels_abonner', { p_jeton: v.jeton, p_nom: v.nom, p_email: v.email, p_whatsapp: v.whatsapp, p_push: v.push, p_nouveautes: v.nouveautes, p_promos: v.promos, p_source: v.source });
    const o = Array.isArray(r) ? r[0] : r;
    return reponse({ jeton: o.jeton, emailAConfirmer: o.email_a_confirmer });
  } catch (e) {
    if (e.message === 'TROP_DE_DEMANDES') return refus('Trop de demandes en ce moment. Réessayez plus tard.', 429);
    console.error('rappels abonnement', e.message);
    return refus('Inscription impossible pour le moment. Réessayez.', 500);
  }
}
