'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { campagneValide, clesValides, reglagesValides } from '../../../lib/rappels.mjs';

// Promo : préparée par la base au prochain passage (toutes les 10 minutes, entre 9 h et 20 h).
export async function envoyerPromo(_a, f) {
  const { jeton } = await exiger('promotions');
  const c = campagneValide({ titre: f.get('titre'), message: f.get('message'), lien: f.get('lien'), canaux: f.getAll('canaux') });
  if (c.erreur) return c;
  try { await base(jeton, 'rappel_campagnes', 'POST', c.valeur); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('rappels promo', e.message);
    return { erreur: e.statut === 403 ? 'Votre compte n’a pas ce droit.' : 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/equipe/rappels');
  return { ok: 'Promo enregistrée : elle part dans les 10 minutes (entre 9 h et 20 h).' };
}

// Réglages et clés. Une clé laissée vide n'est pas changée ; les clés ne sont jamais réaffichées.
export async function enregistrerReglages(_a, f) {
  const { jeton } = await exiger('parametres');
  const r = reglagesValides({ actif: f.get('actif') === 'on', panier_heures: f.get('panier_heures'), email_expediteur: f.get('envoi_depuis'),
    fournisseur: f.get('fournisseur'), whatsapp_url: f.get('whatsapp_url'), whatsapp_modele: f.get('whatsapp_modele') });
  if (r.erreur) return r;
  const c = clesValides(f.get('cle_brevo'), f.get('cle_whatsapp'));
  if (c.erreur) return c;
  try { await base(jeton, 'rpc/rappels_reglages_enregistrer', 'POST', { p: r.valeur, p_brevo: c.brevo, p_whatsapp: c.whatsapp }); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('rappels reglages', e.message);
    return { erreur: /INTERDIT/.test(e.message) ? 'Votre compte n’a pas ce droit (code de sécurité exigé).' : 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/', 'layout');
  return { ok: r.valeur.actif ? 'Enregistré. Les rappels sont actifs.' : 'Enregistré. Les rappels sont en pause : rien n’est envoyé.' };
}
