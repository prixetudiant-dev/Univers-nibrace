// PayDunya : paiement en ligne (Wave, Orange Money, Free Money, carte).
// Les clés viennent uniquement des variables Vercel ; sans elles, le paiement en ligne est masqué.
import { createHash, timingSafeEqual } from 'node:crypto';
import { SITE } from './config.mjs';

export function clesPaydunya(env = process.env) {
  const c = { master: env.PAYDUNYA_MASTER_KEY, prive: env.PAYDUNYA_PRIVATE_KEY, jeton: env.PAYDUNYA_TOKEN };
  if (!c.master || !c.prive || !c.jeton) return null;
  // Mode « live » seulement si demandé ET si la clé privée est une clé de production.
  c.live = env.PAYDUNYA_MODE === 'live' && c.prive.startsWith('live_');
  return c;
}
export const paiementEnLigne = (env) => clesPaydunya(env) !== null;

const racine = (c) => 'https://app.paydunya.com/' + (c.live ? 'api' : 'sandbox-api') + '/v1/checkout-invoice/';
const entetes = (c) => ({ 'Content-Type': 'application/json', 'PAYDUNYA-MASTER-KEY': c.master, 'PAYDUNYA-PRIVATE-KEY': c.prive, 'PAYDUNYA-TOKEN': c.jeton });

// Corps de la facture : seul total_amount est encaissé, les articles sont affichés pour information.
export function facture(cmd, suivi) {
  const items = {};
  cmd.articles.forEach((a, i) => {
    items['item_' + i] = { name: String(a.nom).slice(0, 100), quantity: a.quantite, unit_price: String(a.prix), total_price: String(a.total) };
  });
  return {
    invoice: {
      items, total_amount: cmd.total,
      description: `Commande ${cmd.numero} – Univers Nibrace (hors livraison)`,
      customer: { name: cmd.nom, phone: String(cmd.telephone || '').replace(/^\+221/, '') },
    },
    store: {
      name: 'Univers Nibrace', tagline: 'Prix étudiant, la qualité au meilleur prix', phone: '785253932',
      postal_address: 'Médina, rue 37 angle Blaise Diagne, Dakar', logo_url: SITE + '/logo.png', website_url: SITE,
    },
    custom_data: { commande: cmd.numero },
    actions: {
      return_url: `${SITE}/paiement/${suivi}`,
      cancel_url: `${SITE}/paiement/${suivi}?annule=1`,
      callback_url: `${SITE}/api/paiement/paydunya`,
    },
  };
}

async function appel(c, chemin, options = {}) {
  const r = await fetch(racine(c) + chemin, { cache: 'no-store', ...options, headers: entetes(c), signal: AbortSignal.timeout(15000) });
  const d = await r.json().catch(() => null);
  if (!d) throw new Error('PAYDUNYA_REPONSE_' + r.status);
  return d;
}

export async function creerFacture(c, cmd, suivi) {
  const d = await appel(c, 'create', { method: 'POST', body: JSON.stringify(facture(cmd, suivi)) });
  if (d.response_code !== '00' || !d.token || !/^https:\/\/[a-z.]*paydunya\.com\//.test(d.response_text || '')) {
    throw new Error('PAYDUNYA_REFUS ' + (d.response_text || d.description || '').slice(0, 120));
  }
  return { jeton: d.token, url: d.response_text };
}

// Relit le résultat chez PayDunya : c'est la seule source fiable (jamais le navigateur ni la notification seule).
export async function lireFacture(c, jeton) {
  if (!jetonValide(jeton)) throw new Error('JETON_INVALIDE');
  const d = await appel(c, 'confirm/' + encodeURIComponent(jeton));
  return resultat(d, c);
}

export const jetonValide = (j) => typeof j === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(j);

export function resultat(d, c) {
  if (d?.response_code !== '00') return { statut: 'introuvable' };
  if (c && d.mode && (d.mode === 'live') !== c.live) return { statut: 'introuvable' };
  const statut = String(d.status || '').toLowerCase();
  return {
    statut: ['completed', 'pending', 'cancelled', 'failed'].includes(statut) ? statut : 'inconnu',
    montant: Number.isInteger(Number(d.invoice?.total_amount)) ? Number(d.invoice.total_amount) : null,
    jeton: d.invoice?.token,
    raison: d.fail_reason || d.errors?.message || null,
    recu: d.receipt_url || null,
  };
}

// Empreinte envoyée par PayDunya : SHA-512 de la clé principale.
export function empreinteValide(hash, master) {
  if (typeof hash !== 'string' || !master) return false;
  const attendu = Buffer.from(createHash('sha512').update(master).digest('hex'));
  const recu = Buffer.from(hash.toLowerCase());
  return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}

// Notification PayDunya (formulaire) : le contenu est sous « data », en JSON ou en champs data[invoice][token].
export function lireNotification(form) {
  const brut = form.get('data');
  if (typeof brut === 'string' && brut.trim().startsWith('{')) {
    try { const d = JSON.parse(brut); return { jeton: d?.invoice?.token, hash: d?.hash }; } catch { /* format suivant */ }
  }
  return { jeton: form.get('data[invoice][token]'), hash: form.get('data[hash]') };
}
