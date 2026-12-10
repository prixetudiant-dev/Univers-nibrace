import 'server-only';
import { headers } from 'next/headers';
import { rpcServeur } from './base.mjs';
import { PRIX_MENSUEL } from './config.mjs';
import { clesPaydunya, creerFacture, factureAbonnement, lireFacture } from './paydunya.mjs';

export async function adresseSite() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const h = await headers();
  return 'https://' + h.get('host');
}

export async function ouvrirAbonnement(boutique) {
  const c = clesPaydunya();
  if (!c) throw new Error('PAIEMENT_INACTIF');
  const site = await adresseSite();
  const f = await creerFacture(c, factureAbonnement({ boutique, montant: PRIX_MENSUEL, site, jetonRetour: '1' }));
  await rpcServeur('abonnement_ouvrir', { p_boutique: boutique.id, p_jeton: f.jeton, p_montant: PRIX_MENSUEL });
  return f.url;
}

// Relit chez PayDunya puis enregistre (prolonge d'un mois si payé).
export async function verifierAbonnement(jeton) {
  const c = clesPaydunya();
  if (!c) return null;
  const r = await lireFacture(c, jeton);
  if (!['completed', 'cancelled', 'failed'].includes(r.statut)) return r.statut;
  return rpcServeur('abonnement_resultat', { p_jeton: jeton, p_statut: r.statut, p_montant: r.montant });
}
