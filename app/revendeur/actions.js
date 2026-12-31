'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base, changerMotDePasse, connexion, fermerSession, moi } from '../../lib/supabase.mjs';
import { entier, fcfa, texte } from '../../lib/outils.mjs';
import { fermerRevendeur, jetonRevendeur, monEspace, ouvrirRevendeur } from '../../lib/session-revendeur.mjs';

export async function seConnecter(_a, f) {
  let s, r;
  try { s = await connexion(texte(f.get('email'), 200), String(f.get('motdepasse') || '')); } catch { return { erreur: 'E-mail ou mot de passe incorrect.' }; }
  try { r = await monEspace(s.access_token); } catch (e) { console.error('revendeur', e.message); return { erreur: 'Connexion impossible pour le moment. Réessayez.' }; }
  if (!r) return { erreur: 'Cette adresse n’a pas de compte revendeur.' };
  await ouvrirRevendeur(s);
  redirect('/revendeur');
}

export async function seDeconnecter() {
  const j = await fermerRevendeur();
  if (j) await fermerSession(j).catch(() => {});
  redirect('/revendeur/connexion');
}

export async function retirer(_a, f) {
  const jeton = await jetonRevendeur();
  const montant = entier(f.get('montant'));
  if (!montant) return { erreur: 'Indiquez le montant en chiffres.' };
  try {
    await base(jeton, 'rpc/reseller_withdraw', 'POST', { p_montant: montant, p_moyen: texte(f.get('moyen'), 20), p_beneficiaire: texte(f.get('beneficiaire'), 100), p_coordonnees: texte(f.get('coordonnees'), 60) });
  } catch (e) {
    if (e.statut === 401) redirect('/revendeur/connexion');
    const m = { MONTANT_MINIMUM: 'Ce montant est inférieur au minimum de retrait.', SOLDE_INSUFFISANT: 'Ce montant dépasse votre solde disponible.', MOYEN_INVALIDE: 'Choisissez le moyen de paiement.',
      COORDONNEES_INVALIDES: 'Vérifiez le nom du bénéficiaire et le numéro.', COMPTE_INACTIF: 'Votre compte n’est pas actif.' }[e.message];
    if (!m) console.error('retrait', e.message);
    return { erreur: m || 'Demande non enregistrée. Réessayez.' };
  }
  revalidatePath('/revendeur');
  return { ok: `Demande de ${fcfa(montant)} envoyée.` };
}

export async function nouveauMotDePasse(_a, f) {
  const jeton = await jetonRevendeur();
  const nouveau = String(f.get('nouveau') || '');
  if (nouveau.length < 8 || nouveau.length > 72) return { erreur: 'Choisissez au moins 8 caractères.' };
  try {
    const s = await connexion((await moi(jeton)).email, String(f.get('actuel') || ''));
    await fermerSession(s.access_token).catch(() => {});
  } catch { return { erreur: 'Mot de passe actuel incorrect.' }; }
  try { await changerMotDePasse(jeton, nouveau); } catch (e) { console.error('mot de passe', e.message); return { erreur: 'Mot de passe refusé. Choisissez-en un autre.' }; }
  return { ok: 'Mot de passe changé.' };
}
