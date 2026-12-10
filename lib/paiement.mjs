import 'server-only';
import { rpcServeur } from './supabase.mjs';
import { clesPaydunya, creerFacture, lireFacture } from './paydunya.mjs';

const un = (r) => (Array.isArray(r) ? r[0] : r);

// Crée la facture PayDunya d'une commande en attente de paiement et renvoie l'adresse de la page de paiement.
export async function ouvrirPaiement(suivi) {
  const c = clesPaydunya();
  if (!c) throw new Error('PAIEMENT_INACTIF');
  const cmd = un(await rpcServeur('payment_open', { p_tracking: suivi }));
  const f = await creerFacture(c, cmd, suivi);
  await rpcServeur('payment_register', { p_order_id: cmd.id, p_token: f.jeton, p_url: f.url });
  return f.url;
}

// Relit une facture chez PayDunya et enregistre le résultat dans la base.
export async function verifierPaiement(jeton) {
  const c = clesPaydunya();
  if (!c) return null;
  const r = await lireFacture(c, jeton);
  if (!['completed', 'cancelled', 'failed'].includes(r.statut)) return r;
  await rpcServeur('payment_result', { p_token: jeton, p_status: r.statut, p_amount: r.montant, p_reason: r.raison });
  return r;
}

export const retourWhatsApp = (id) => rpcServeur('payment_fallback_whatsapp', { p_order_id: id });
export const etatCommande = async (suivi) => un(await rpcServeur('payment_view', { p_tracking: suivi }));
