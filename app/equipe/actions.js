'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { codeActif, connexion, deciderCarte, fermerSession, moi, preparerCode, verifierCode } from '../../lib/supabase.mjs';
import { avecCode, jetonBrut, jetonEquipe, ouvrirSession } from '../../lib/session.mjs';
import { estUuid, texte } from '../../lib/outils.mjs';
import { codeValide } from '../../lib/equipe.mjs';

export async function seConnecter(_avant, f) {
  let s;
  try { s = await connexion(texte(f.get('email'), 200), String(f.get('motdepasse') || '')); }
  catch { return 'E-mail ou mot de passe incorrect.'; }
  const code = !!codeActif(s.user);
  await ouvrirSession(s, { nouvelle: true, code });
  redirect(code ? '/equipe/code' : '/equipe/commandes');
}

export async function seDeconnecter() {
  const c = await cookies();
  const j = c.get('equipe')?.value;
  if (j) await fermerSession(j).catch(() => {});
  for (const name of ['equipe', 'equipe_r', 'equipe_code']) c.delete({ name, path: '/equipe' });
  redirect('/equipe/connexion');
}

const CODE_FAUX = 'Code incorrect ou expiré. Essayez le code suivant.';

async function valider(jeton, facteur, saisi) {
  const code = codeValide(saisi);
  if (!code) return 'Saisissez les 6 chiffres.';
  try { await ouvrirSession(await verifierCode(jeton, facteur, code)); } catch (e) {
    if (e.statut === 429) return 'Trop d’essais. Attendez quelques minutes.';
    return CODE_FAUX;
  }
  return null;
}

// À la connexion, quand le code est déjà activé.
export async function entrerCode(_avant, f) {
  const jeton = await jetonBrut();
  let u;
  try { u = await moi(jeton); } catch { redirect('/equipe/connexion'); }
  const actif = codeActif(u);
  if (!actif) redirect('/equipe/securite');
  const erreur = await valider(jeton, actif.id, f.get('code'));
  if (erreur) return erreur;
  redirect('/equipe/commandes');
}

// Première activation : crée la clé, que l'application de codes enregistre.
export async function activerCode() {
  const jeton = await jetonEquipe();
  try {
    const u = await moi(jeton);
    if (codeActif(u)) return { erreur: 'Le code est déjà activé. Déconnectez-vous puis reconnectez-vous.' };
    const f = await preparerCode(jeton, u);
    return { id: f.id, qr: f.totp.qr_code, cle: f.totp.secret, lien: f.totp.uri };
  } catch (e) { console.error('code', e.message); return { erreur: 'Activation impossible pour le moment. Réessayez.' }; }
}

export async function confirmerCode(_avant, f) {
  const jeton = await jetonEquipe();
  if (avecCode(jeton)) redirect('/equipe/securite');
  const id = f.get('id');
  if (!estUuid(id)) return 'Recommencez l’activation.';
  const erreur = await valider(jeton, id, f.get('code'));
  if (erreur) return erreur;
  redirect('/equipe/securite');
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
