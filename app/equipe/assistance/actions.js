'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exiger, exigerChef } from '../../../lib/session.mjs';
import { entier, estUuid, texte } from '../../../lib/outils.mjs';

const MESSAGES = { NON_AUTORISE: 'Votre compte n’a pas ce droit.', TECHNICIEN_INVALIDE: 'Ce technicien n’est plus actif.', INTROUVABLE: 'Un autre technicien a déjà pris cette demande.', TRANSITION_INTERDITE: 'Action impossible maintenant : la demande a changé. Rechargez la page.' };

async function executer(appel) {
  const { jeton } = await exiger('assistance');
  let r;
  try { r = await appel(jeton); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    if (!MESSAGES[e.message]) console.error('assistance', e.message);
    return { erreur: MESSAGES[e.message] || 'Action non enregistrée. Réessayez.' };
  }
  revalidatePath('/equipe/assistance', 'layout');
  return { ok: 'Enregistré.', identifiant: r?.identifiant };
}

export async function agir(_a, f) {
  const id = f.get('id'), action = f.get('action');
  if (!estUuid(id) || !['accepter', 'refuser', 'prendre', 'terminer'].includes(action)) return { erreur: 'Demande introuvable.' };
  return executer((j) => base(j, 'rpc/support_tech_action', 'POST', { p_id: id, p_action: action }));
}

export async function disponible(_a, f) {
  return executer((j) => base(j, 'rpc/support_set_available', 'POST', { p_disponible: f.get('disponible') === 'oui' }));
}

export async function rediger(_a, f) {
  const id = f.get('id'), probleme = texte(f.get('probleme'), 2000), solution = texte(f.get('solution'), 2000), n = entier(f.get('minutes'));
  if (!estUuid(id)) return { erreur: 'Demande introuvable.' };
  if (!probleme || !solution) return { erreur: 'Indiquez le problème trouvé et la solution.' };
  if (n !== null && !(n >= 1 && n <= 600)) return { erreur: 'Durée : un nombre de minutes entre 1 et 600.' };
  return executer((j) => base(j, 'rpc/support_report', 'POST', { p_id: id, p_problem: probleme, p_solution: solution, p_minutes: n }));
}

export async function attribuer(_a, f) {
  await exigerChef();
  const id = f.get('id'), technicien = f.get('technicien');
  if (!estUuid(id) || !estUuid(technicien)) return { erreur: 'Choisissez un technicien.' };
  return executer((j) => base(j, 'rpc/support_assign', 'POST', { p_id: id, p_technician: technicien }));
}
