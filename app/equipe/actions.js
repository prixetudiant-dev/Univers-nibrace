'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { changerMotDePasse, codeActif, connexion, deciderCarte, fermerSession, moi, preparerCode, verifierCode } from '../../lib/supabase.mjs';
import { avecCode, jetonBrut, jetonEquipe, mesDroits, ouvrirSession } from '../../lib/session.mjs';
import { estUuid, texte } from '../../lib/outils.mjs';
import { accueil, codeValide, messageCode } from '../../lib/equipe.mjs';

export async function seConnecter(_avant, f) {
  let s;
  try { s = await connexion(texte(f.get('email'), 200), String(f.get('motdepasse') || '')); }
  catch { return 'E-mail ou mot de passe incorrect.'; }
  const code = !!codeActif(s.user);
  await ouvrirSession(s, { nouvelle: true, code });
  redirect(code ? '/equipe/code' : accueil(await mesDroits(s.access_token)));
}

export async function seDeconnecter() {
  const c = await cookies();
  const j = c.get('equipe')?.value;
  if (j) await fermerSession(j).catch(() => {});
  for (const name of ['equipe', 'equipe_r', 'equipe_code']) c.delete({ name, path: '/equipe' });
  redirect('/equipe/connexion');
}

async function valider(jeton, facteur, saisi) {
  const code = codeValide(saisi);
  if (!code) return 'Saisissez les 6 chiffres.';
  try { await ouvrirSession(await verifierCode(jeton, facteur, code)); } catch (e) {
    if (e.statut !== 422) console.error('code', e.statut, e.message);
    return messageCode(e.statut);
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
  redirect(accueil(await mesDroits(await jetonBrut())));
}

// Première activation : crée la clé, que l'application de codes enregistre.
export async function activerCode() {
  const jeton = await jetonEquipe();
  try {
    const u = await moi(jeton);
    if (codeActif(u)) return { erreur: 'Le code est déjà activé. Déconnectez-vous puis reconnectez-vous.' };
    // Une clé non confirmée existait : elle va être effacée, celle du téléphone ne marchera plus.
    const remplacee = (u.factors || []).some((x) => x.status !== 'verified');
    const f = await preparerCode(jeton, u);
    return { id: f.id, qr: f.totp.qr_code, cle: f.totp.secret, lien: f.totp.uri, remplacee };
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

export async function nouveauMotDePasse(_avant, f) {
  const jeton = await jetonEquipe();
  const nouveau = String(f.get('nouveau') || '');
  if (nouveau.length < 10 || nouveau.length > 72) return { erreur: 'Choisissez au moins 10 caractères.' };
  try {
    const s = await connexion((await moi(jeton)).email, String(f.get('actuel') || ''));
    await fermerSession(s.access_token).catch(() => {});
  } catch { return { erreur: 'Mot de passe actuel incorrect.' }; }
  try { await changerMotDePasse(jeton, nouveau); } catch (e) {
    console.error('mot de passe', e.message);
    return { erreur: 'Mot de passe refusé. Choisissez-en un autre, plus difficile à deviner.' };
  }
  return { ok: 'Mot de passe changé.' };
}
