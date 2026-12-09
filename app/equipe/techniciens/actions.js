'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base, creerCompte, effacerCompte } from '../../../lib/supabase.mjs';
import { exigerChef } from '../../../lib/session.mjs';
import { estUuid, texte } from '../../../lib/outils.mjs';

const regler = (jeton, id, actif, cartes, nom) =>
  base(jeton, 'rpc/support_set_technician', 'POST', { p_user: id, p_actif: actif, p_cartes: cartes, p_nom: nom || null });

export async function ajouter(_a, f) {
  const { jeton } = await exigerChef();
  const nom = texte(f.get('nom'), 100), email = texte(f.get('email'), 200).toLowerCase();
  if (nom.length < 2) return { erreur: 'Indiquez le nom du technicien.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { erreur: 'Adresse e-mail invalide.' };
  const motdepasse = randomBytes(8).toString('hex');
  let id;
  try { id = (await creerCompte(email, motdepasse, nom)).id; } catch (e) {
    if (e.statut === 422) return { erreur: 'Cette adresse a déjà un compte.' };
    console.error('technicien', e.message);
    return { erreur: 'Compte non créé. Réessayez.' };
  }
  try { await regler(jeton, id, true, f.get('cartes') === 'on', nom); } catch (e) {
    console.error('technicien', e.message);
    await effacerCompte(id).catch((x) => console.error('technicien', x.message));
    if (e.statut === 401) redirect('/equipe/connexion');
    return { erreur: 'Compte non créé. Réessayez.' };
  }
  revalidatePath('/equipe', 'layout');
  return { ok: `Compte de ${nom} créé. Mot de passe provisoire : ${motdepasse} (affiché une seule fois, envoyez-le-lui maintenant).` };
}

export async function modifier(_a, f) {
  const { jeton } = await exigerChef();
  const id = f.get('id');
  if (!estUuid(id)) return { erreur: 'Technicien introuvable.' };
  try { await regler(jeton, id, f.get('actif') === 'on', f.get('cartes') === 'on'); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('technicien', e.message);
    return { erreur: 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/equipe', 'layout');
  return { ok: 'Enregistré.' };
}
