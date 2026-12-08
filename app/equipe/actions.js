'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connexion, deciderCarte } from '../../lib/supabase.mjs';
import { jetonEquipe } from '../../lib/session.mjs';
import { estUuid, texte } from '../../lib/outils.mjs';

export async function seConnecter(_avant, f) {
  let s;
  try { s = await connexion(texte(f.get('email'), 200), String(f.get('motdepasse') || '')); }
  catch { return 'E-mail ou mot de passe incorrect.'; }
  (await cookies()).set('equipe', s.access_token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/equipe', maxAge: s.expires_in || 3600,
  });
  redirect('/equipe/commandes');
}

export async function seDeconnecter() {
  (await cookies()).delete({ name: 'equipe', path: '/equipe' });
  redirect('/equipe/connexion');
}

const MESSAGES = {
  NON_AUTORISE: 'Votre compte n’a pas le droit de valider les cartes.',
  CARTE_DEJA_TRAITEE: 'Cette carte a déjà été traitée par un collègue.',
  CARTE_EXPIREE: 'La date choisie est déjà passée.',
  RAISON_OBLIGATOIRE: 'Choisissez une raison.',
};

export async function decider(_avant, f) {
  const jeton = await jetonEquipe();
  const id = f.get('id'), accord = f.get('decision') === 'valider', date = texte(f.get('date'), 10);
  if (!estUuid(id)) return 'Carte introuvable.';
  const raison = texte(f.get('raison'), 200);
  if (!accord && !raison) return MESSAGES.RAISON_OBLIGATOIRE;
  if (accord && !['nom', 'annee', 'photo'].every((c) => f.get(c) === 'on')) return 'Cochez les trois vérifications.';
  try {
    await deciderCarte(jeton, { p_card_id: id, p_approved: accord, p_reason: accord ? null : raison,
      p_valid_until: accord && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null });
  } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    return MESSAGES[e.message] || 'Décision non enregistrée. Réessayez.';
  }
  redirect('/equipe');
}
