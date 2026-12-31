'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { estUuid, texte } from '../../../lib/outils.mjs';

const MESSAGES = {
  NON_AUTORISE: 'Votre compte n’a pas ce droit.',
  COMMANDE_DEJA_TRAITEE: 'Cette commande a déjà été traitée.',
  REMISE_ETUDIANTE_A_DECIDER: 'Décidez d’abord de la remise étudiante.',
  REMISE_NON_MODIFIABLE: 'Seul un administrateur peut retirer la remise.',
  RESERVATION_EXPIREE: 'La réservation a expiré.',
  ANNULATION_IMPOSSIBLE: 'Cette commande ne peut plus être annulée.',
  TRANSITION_INTERDITE: 'Cette étape n’est pas possible maintenant. Rechargez la page.',
  DEJA_PAYEE: 'Le paiement est déjà enregistré.',
  MOYEN_INVALIDE: 'Choisissez le moyen de paiement.',
  PAIEMENT_EN_LIGNE_ATTENDU: 'Cette commande attend un paiement en ligne.',
};

async function executer(f, appel) {
  const { jeton } = await exiger('commandes');
  const id = f.get('id');
  if (!estUuid(id)) return { erreur: 'Commande introuvable.' };
  try { await appel(jeton, id); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    if (!MESSAGES[e.message]) console.error('gestion commande', e.message);
    return { erreur: MESSAGES[e.message] || 'Action non enregistrée. Réessayez.' };
  }
  revalidatePath('/equipe', 'layout');
  return { ok: 'Enregistré.' };
}

export async function confirmer(_a, f) {
  return executer(f, (j, id) => base(j, 'rpc/confirm_order', 'POST', { p_order_id: id }));
}

export async function sansRemise(_a, f) {
  return executer(f, async (j, id) => {
    const r = await base(j, `orders?id=eq.${id}&status=eq.nouvelle&student_discount_status=eq.demandee`, 'PATCH', { student_discount_status: 'refusee' });
    if (!r?.length) throw new Error('COMMANDE_DEJA_TRAITEE');
  });
}

export async function avancer(_a, f) {
  const etape = f.get('etape');
  if (!['en_preparation', 'expediee', 'livree'].includes(etape)) return { erreur: 'Étape inconnue.' };
  return executer(f, (j, id) => base(j, 'rpc/advance_order', 'POST', { p_order_id: id, p_status: etape }));
}

export async function annuler(_a, f) {
  const motif = texte(f.get('motif'), 200);
  if (!motif) return { erreur: 'Indiquez le motif.' };
  return executer(f, (j, id) => base(j, 'rpc/cancel_order', 'POST', { p_order_id: id, p_reason: motif }));
}

export async function paiementRecu(_a, f) {
  return executer(f, (j, id) => base(j, 'rpc/mark_order_paid', 'POST', { p_order_id: id, p_moyen: texte(f.get('moyen'), 20) }));
}

export async function rembourser(_a, f) {
  const motif = texte(f.get('motif'), 200);
  if (!motif) return { erreur: 'Indiquez le motif.' };
  return executer(f, (j, id) => base(j, 'rpc/refund_order', 'POST', { p_order_id: id, p_reason: motif, p_restock: f.get('stock') === 'on' }));
}
