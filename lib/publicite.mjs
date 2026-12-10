// Nibrace Ads Manager : règles partagées par la page équipe, le flux catalogue et les tests.
// Rien ici n'invente un prix ou une caractéristique : tout vient de la fiche produit.
import { fcfa, prix } from './outils.mjs';

// TikTok exige plus de 20 $ par jour par groupe d'annonces (environ 12 000 F) : marge comprise.
export const MIN_TIKTOK = 12500;
export const MIN_META = 1000;
export const MAX_PAR_RESEAU = 100000; // garde-fou contre une faute de frappe
export const BUDGET_DEFAUT = { mode: 'test', meta: 5000, tiktok: 12500 };

export function budgetValide(meta, tiktok) {
  if (!Number.isInteger(meta) || !Number.isInteger(tiktok)) return { erreur: 'Indiquez des montants en chiffres (exemple : 5000).' };
  if (meta !== 0 && (meta < MIN_META || meta > MAX_PAR_RESEAU)) return { erreur: `Meta : 0 (arrêt) ou entre ${fcfa(MIN_META)} et ${fcfa(MAX_PAR_RESEAU)} par jour.` };
  if (tiktok !== 0 && (tiktok < MIN_TIKTOK || tiktok > MAX_PAR_RESEAU)) return { erreur: `TikTok : 0 (arrêt) ou au moins ${fcfa(MIN_TIKTOK)} par jour (minimum imposé par TikTok).` };
  return { valeur: { meta, tiktok } };
}

export const totaux = (b) => ({ jour: b.meta + b.tiktok, mois: (b.meta + b.tiktok) * 30 });

// Raisons qui empêchent de promouvoir un produit ; liste vide = éligible.
export function raisons(p, nbPhotos) {
  const r = [];
  if (!(prix(p) > 0)) r.push('pas de prix');
  if (!((p.available_quantity ?? 0) > 0)) r.push('épuisé');
  if (!nbPhotos) r.push('pas de photo');
  if (!p.slug) r.push('pas de page produit');
  if (!p.description || p.description.trim().length < 20) r.push('description trop courte');
  return r;
}

const ETATS_META = { neuf: 'new', reconditionne: 'refurbished', occasion: 'used' };

// Texte d'annonce construit uniquement à partir des champs remplis.
export function texteAnnonce(p) {
  const promo = p.promo_price_fcfa && p.price_fcfa && p.promo_price_fcfa < p.price_fcfa;
  const details = [p.processor, p.ram_gb && `${p.ram_gb} Go de RAM`, p.storage_gb && `${p.storage_type || ''} ${p.storage_gb} Go`.trim()].filter(Boolean).join(' · ');
  return [
    `${p.name} à ${fcfa(prix(p))}${promo ? ` au lieu de ${fcfa(p.price_fcfa)}` : ''} chez Univers Nibrace.`,
    details,
    p.warranty_months ? `Garantie ${p.warranty_months} mois.` : '',
    'Boutique à la Médina, Dakar. Paiement à la livraison, Wave ou Orange Money.',
  ].filter(Boolean).join('\n');
}

export const messageWhatsApp = (p) =>
  `Bonjour Univers Nibrace, je suis intéressé(e) par : ${p.name}${p.internal_ref ? ` (réf. ${p.internal_ref})` : ''} à ${fcfa(prix(p))}. Est-il disponible ?`;

const champ = (v) => {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Flux catalogue au format CSV accepté par Meta (et importable dans TikTok).
export function csvCatalogue(lignes) {
  const tete = ['id', 'title', 'description', 'availability', 'condition', 'price', 'sale_price', 'link', 'image_link', 'additional_image_link', 'brand', 'product_type'];
  const corps = lignes.map(({ p, images, lien, categorie }) => {
    const promo = p.promo_price_fcfa && p.promo_price_fcfa < p.price_fcfa;
    return [
      p.internal_ref || p.id, p.name.slice(0, 150), (p.description || p.name).slice(0, 5000), 'in stock', ETATS_META[p.condition] || 'new',
      `${p.price_fcfa} XOF`, promo ? `${p.promo_price_fcfa} XOF` : '', lien, images[0], images.slice(1, 10).join(','), p.brand || 'Univers Nibrace', categorie || '',
    ].map(champ).join(',');
  });
  return [tete.join(','), ...corps].join('\n') + '\n';
}
