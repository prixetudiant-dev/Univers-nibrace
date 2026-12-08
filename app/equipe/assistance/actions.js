'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { estUuid } from '../../../lib/outils.mjs';

const MESSAGES = { NON_AUTORISE: 'Votre compte n’a pas ce droit.', INTROUVABLE: 'Un autre technicien a déjà pris cette demande.', TRANSITION_INTERDITE: 'Action impossible maintenant : la demande a changé. Rechargez la page.' };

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
