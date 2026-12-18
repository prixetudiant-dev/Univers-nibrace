import { CATEGORIE_TABLETTES, CATEGORIES_ORDINATEURS, REMISE, WHATSAPP, QTE_MAX } from './config.mjs';

export const fcfa = (n) => new Intl.NumberFormat('fr-FR').format(n) + ' F';
export const prix = (p) => p.promo_price_fcfa ?? p.price_fcfa;
// Un ordinateur : rangé dans une catégorie « Ordinateurs … », ou avec un processeur renseigné.
// Les tablettes ont un processeur mais ne sont pas des ordinateurs.
export const estOrdinateur = (p) => (CATEGORIES_ORDINATEURS.includes(p.category_id) || Boolean(p.processor)) && p.category_id !== CATEGORIE_TABLETTES;
// Remise étudiante uniquement sur les ordinateurs, hors produits marqués sans remise (règle appliquée aussi par la base).
export const sansRemise = (p) => !estOrdinateur(p) || p.sans_remise === true;
// Même arrondi que la base : remise arrondie au franc inférieur.
export const prixEtudiant = (p) => prix(p) - Math.floor((prix(p) * REMISE) / 100);
export const lienWhatsApp = (texte) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texte)}`;

export function telephone(brut) {
  let n = String(brut ?? '').replace(/[\s.()-]/g, '');
  n = n.replace(/^(\+|00)221/, '').replace(/^221(?=7\d{8}$)/, '');
  return /^7[05678]\d{7}$/.test(n) ? '+221' + n : null;
}

export function texte(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const estUuid = (v) => typeof v === 'string' && UUID.test(v);

export function panierValide(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 10) return null;
  const vus = new Map();
  for (const i of items) {
    const q = i?.quantity;
    if (!estUuid(i?.product_id) || !Number.isInteger(q) || q < 1) return null;
    vus.set(i.product_id, (vus.get(i.product_id) || 0) + q);
  }
  const out = [...vus].map(([product_id, quantity]) => ({ product_id, quantity }));
  return out.some((i) => i.quantity > QTE_MAX) ? null : out;
}

// Vérifie le vrai contenu du fichier, pas seulement son nom.
export function typeImage(o) {
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return ['image/png', 'png'];
  return null;
}

export const VIDEO_MAX = 50 * 1024 * 1024;
const VIDEOS = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
export function typeVideo(nom) {
  const ext = /\.(mp4|m4v|mov|webm)$/i.exec(String(nom ?? ''))?.[1].toLowerCase();
  return ext ? [VIDEOS[ext], ext === 'm4v' ? 'mp4' : ext] : null;
}

export const enSlug = (v) => texte(v, 120).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// « 190 000 » → 190000 ; vide → null ; invalide → NaN
export function entier(v) {
  const s = String(v ?? '').replace(/\s/g, '');
  if (!s) return null;
  return /^\d{1,9}$/.test(s) ? Number(s) : NaN;
}
