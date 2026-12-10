'use server';
import { redirect } from 'next/navigation';
import { creerUtilisateur, rpc, seConnecter, seDeconnecter } from '../lib/base.mjs';
import { email, message, texte } from '../lib/outils.mjs';
import { fermerSession, ouvrirSession } from '../lib/session.mjs';
import { cookies } from 'next/headers';

export async function connexion(_, f) {
  const e = email(f.get('email')), p = String(f.get('motdepasse') || '');
  if (!e || !p) return { erreur: 'Indiquez votre e-mail et votre mot de passe.' };
  let s;
  try { s = await seConnecter(e, p); } catch { return { erreur: 'E-mail ou mot de passe incorrect.' }; }
  await ouvrirSession(s);
  redirect('/b');
}

export async function inscription(_, f) {
  const e = email(f.get('email')), p = String(f.get('motdepasse') || ''), nom = texte(f.get('nom'), 80);
  const boutique = texte(f.get('boutique'), 80), tel = texte(f.get('telephone'), 30), adresse = texte(f.get('adresse'), 200);
  if (f.get('site')) return { erreur: 'Demande invalide.' };
  if (nom.length < 2 || boutique.length < 2) return { erreur: 'Indiquez votre nom et le nom de la boutique.' };
  if (!e) return { erreur: 'Adresse e-mail invalide.' };
  if (p.length < 8) return { erreur: 'Le mot de passe doit avoir au moins 8 caractères.' };
  try {
    await creerUtilisateur(e, p, nom);
  } catch (err) {
    if (err.statut === 422 || /already|registered|exists/i.test(err.message)) return { erreur: 'Un compte existe déjà avec cet e-mail. Connectez-vous.' };
    console.error('inscription', err.message);
    return { erreur: 'Inscription impossible pour le moment. Réessayez.' };
  }
  const s = await seConnecter(e, p);
  await ouvrirSession(s);
  try { await rpc(s.access_token, 'creer_boutique', { p_nom: boutique, p_telephone: tel, p_adresse: adresse, p_gerant: nom }); } catch (err) { return { erreur: message(err) }; }
  redirect('/b');
}

export async function creerBoutique(_, f) {
  const j = (await cookies()).get('ung')?.value;
  if (!j) redirect('/connexion');
  const boutique = texte(f.get('boutique'), 80), nom = texte(f.get('nom'), 80);
  if (boutique.length < 2) return { erreur: 'Indiquez le nom de la boutique.' };
  try {
    await rpc(j, 'creer_boutique', { p_nom: boutique, p_telephone: texte(f.get('telephone'), 30), p_adresse: texte(f.get('adresse'), 200), p_gerant: nom });
  } catch (err) {
    return { erreur: err.message === 'DEJA_MEMBRE' ? 'Ce compte appartient à une boutique mais il a été désactivé. Contactez votre gérant.' : message(err) };
  }
  redirect('/b');
}

export async function deconnexion() {
  const j = (await cookies()).get('ung')?.value;
  if (j) await seDeconnecter(j).catch(() => {});
  await fermerSession();
  redirect('/connexion');
}
