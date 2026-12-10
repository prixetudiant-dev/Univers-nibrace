'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base, creerCompte, effacerCompte } from '../../../lib/supabase.mjs';
import { exigerGerant } from '../../../lib/session.mjs';
import { estUuid, texte } from '../../../lib/outils.mjs';
import { roleModifiable } from '../../../lib/reglages.mjs';

const regler = (jeton, id, role, actif, nom) =>
  base(jeton, 'rpc/team_set_member', 'POST', { p_user: id, p_role: role, p_actif: actif, p_nom: nom || null });

const MESSAGES = { PAS_SOI_MEME: 'Vous ne pouvez pas modifier votre propre compte ici.', ROLE_INTERDIT: 'Ce rôle ne peut pas être attribué ici.', INTROUVABLE: 'Compte introuvable.', NON_AUTORISE: 'Votre compte n’a pas ce droit. Reconnectez-vous avec le code de sécurité.' };
const message = (e) => MESSAGES[Object.keys(MESSAGES).find((k) => e.message?.includes(k))] || 'Non enregistré. Réessayez.';

export async function ajouter(_a, f) {
  const { jeton } = await exigerGerant();
  const nom = texte(f.get('nom'), 100), email = texte(f.get('email'), 200).toLowerCase(), role = f.get('role');
  if (nom.length < 2) return { erreur: 'Indiquez le nom de la personne.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { erreur: 'Adresse e-mail invalide.' };
  if (!roleModifiable(role)) return { erreur: 'Choisissez un rôle.' };
  const motdepasse = randomBytes(8).toString('hex');
  let id;
  try { id = (await creerCompte(email, motdepasse, nom)).id; } catch (e) {
    if (e.statut === 422) return { erreur: 'Cette adresse a déjà un compte.' };
    console.error('comptes', e.message);
    return { erreur: 'Compte non créé. Réessayez.' };
  }
  try { await regler(jeton, id, role, true, nom); } catch (e) {
    console.error('comptes', e.message);
    await effacerCompte(id).catch((x) => console.error('comptes', x.message));
    if (e.statut === 401) redirect('/equipe/connexion');
    return { erreur: 'Compte non créé. ' + message(e) };
  }
  revalidatePath('/equipe', 'layout');
  return { ok: `Compte de ${nom} créé. Mot de passe provisoire : ${motdepasse} (affiché une seule fois, envoyez-le-lui maintenant ; il le changera dans « Sécurité »).` };
}

export async function modifier(_a, f) {
  const { jeton } = await exigerGerant();
  const id = f.get('id'), role = f.get('role');
  if (!estUuid(id)) return { erreur: 'Compte introuvable.' };
  if (!roleModifiable(role)) return { erreur: 'Choisissez un rôle.' };
  try { await regler(jeton, id, role, f.get('actif') === 'on', texte(f.get('nom'), 100)); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('comptes', e.message);
    return { erreur: message(e) };
  }
  revalidatePath('/equipe', 'layout');
  return { ok: 'Enregistré.' };
}
