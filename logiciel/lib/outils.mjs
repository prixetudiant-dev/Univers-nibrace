export const fcfa = (n) => new Intl.NumberFormat('fr-FR').format(Number(n) || 0) + ' F';
export const date = (d) => new Date(d).toLocaleDateString('fr-FR', { timeZone: 'Africa/Dakar', day: '2-digit', month: '2-digit', year: 'numeric' });
export const heure = (d) => new Date(d).toLocaleString('fr-FR', { timeZone: 'Africa/Dakar', dateStyle: 'short', timeStyle: 'short' });
export const entier = (v, min = 0, max = 1e9) => {
  const t = String(v ?? '').replace(/[\s.]/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
export const texte = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const estUuid = (v) => typeof v === 'string' && UUID.test(v);
export const email = (v) => { const e = texte(v, 120).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) ? e : null; };

// Lignes d'un devis ou d'une facture, vérifiées avant l'envoi à la base (qui revérifie tout).
export function lignesValides(brut) {
  let l;
  try { l = typeof brut === 'string' ? JSON.parse(brut) : brut; } catch { return null; }
  if (!Array.isArray(l) || l.length < 1 || l.length > 100) return null;
  const out = [];
  for (const x of l) {
    const q = entier(x?.quantite, 1, 100000), pu = entier(x?.prix_unitaire, 0, 1e9);
    const d = texte(x?.designation, 150);
    if (q === null || pu === null || (!x.produit_id && !d) || (x.produit_id && !estUuid(x.produit_id))) return null;
    out.push({ ...(x.produit_id ? { produit_id: x.produit_id } : {}), designation: d, quantite: q, prix_unitaire: pu });
  }
  return out;
}

// Même calcul que la base : remise, puis TVA arrondie au franc inférieur.
export function totaux(lignes, remise = 0, tvaPct = 0) {
  const st = lignes.reduce((s, l) => s + l.quantite * l.prix_unitaire, 0);
  const base = st - remise;
  const tva = Math.floor((base * tvaPct) / 100);
  return { sousTotal: st, tva, total: base + tva };
}

export const jours = (fin) => Math.ceil((new Date(fin) - Date.now()) / 86400000);

const MESSAGES = {
  NON_AUTORISE: 'Vous n’avez pas le droit de faire cela.',
  ABONNEMENT_EXPIRE: 'Votre abonnement est terminé. Renouvelez-le pour continuer à enregistrer.',
  STOCK_INSUFFISANT: 'Stock insuffisant.',
  QUANTITE_INVALIDE: 'Quantité invalide.',
  LIGNES_INVALIDES: 'Vérifiez les articles (quantité et prix).',
  REMISE_INVALIDE: 'La remise dépasse le total.',
  MONTANT_TROP_ELEVE: 'Le montant payé dépasse le total.',
  MONTANT_INVALIDE: 'Montant invalide (il ne peut pas dépasser le reste à payer).',
  MOTIF_OBLIGATOIRE: 'Indiquez le motif.',
  DEJA_MEMBRE: 'Ce compte a déjà une boutique.',
  DEVIS_INVALIDE: 'Ce devis a déjà été transformé ou annulé.',
  FACTURE_INVALIDE: 'Cette facture est annulée.',
  DOCUMENT_INVALIDE: 'Ce document est déjà annulé ou transformé.',
};
export function message(e) {
  const m = String(e?.message || '');
  if (m.startsWith('STOCK_INSUFFISANT:')) return 'Stock insuffisant pour « ' + m.slice(18) + ' ».';
  return MESSAGES[m] || 'Une erreur est survenue. Réessayez.';
}
