// Programme revendeurs : libellés, contrôles et textes (aucun secret ici). Les montants viennent toujours de la base.
import { SITE } from './config.mjs';
import { telephone, texte } from './outils.mjs';

export const COOKIE_CODE = 'parrain';
const borne = (v, min, max, defaut) => (Number.isInteger(v) && v >= min && v <= max ? v : defaut);
export const reglagesRevendeurs = (v) => ({ actif: v?.actif === true, taux: borne(v?.taux, 0, 30, 10), jours: borne(v?.jours, 1, 90, 30), retraitMin: borne(v?.retrait_min, 500, 1000000, 5000) });

export const STATUTS = { en_attente: 'En attente', actif: 'Actif', suspendu: 'Suspendu', refuse: 'Refusé' };
export const COMMISSIONS = { en_attente: 'En attente', validee: 'Validée', disponible: 'Disponible', annulee: 'Annulée' };
export const RETRAITS = { en_attente: 'En attente', approuve: 'Approuvé', paye: 'Payé', refuse: 'Refusé' };
export const MOYENS = { wave: 'Wave', orange_money: 'Orange Money', virement: 'Virement bancaire' };

// « lamine 10 » → « LAMINE10 » ; null si ce n'est pas un code.
export function codeRevendeur(v) {
  const c = String(v ?? '').replace(/\s/g, '').toUpperCase();
  return /^[A-Z0-9]{4,16}$/.test(c) ? c : null;
}
export const lienRevendeur = (code) => `${SITE}/?ref=${code}`;
export const texteDePartage = (code) => `Bonjour ! Je vous conseille Univers Nibrace, à la Médina (Dakar), pour vos ordinateurs : garantie 6 mois, paiement à la livraison, Wave ou Orange Money.\n${lienRevendeur(code)}`;

export function inscriptionValide(f) {
  const v = { nom: texte(f.get('nom'), 100).replace(/\s+/g, ' '), whatsapp: telephone(f.get('whatsapp')), email: texte(f.get('email'), 200).toLowerCase(),
    ville: texte(f.get('ville'), 60), quartier: texte(f.get('quartier'), 80), motdepasse: String(f.get('motdepasse') || '') };
  if (!/\S+ \S+/.test(v.nom)) return { erreur: 'Indiquez votre prénom et votre nom.' };
  if (!v.whatsapp) return { erreur: 'Numéro WhatsApp sénégalais invalide (exemple : 77 123 45 67).' };
  if (!/^\S+@\S+\.\S+$/.test(v.email)) return { erreur: 'Adresse e-mail invalide.' };
  if (v.ville.length < 2 || v.quartier.length < 2) return { erreur: 'Indiquez votre ville et votre quartier.' };
  if (v.motdepasse.length < 8 || v.motdepasse.length > 72) return { erreur: 'Choisissez un mot de passe d’au moins 8 caractères.' };
  if (f.get('conditions') !== 'on') return { erreur: 'Acceptez les conditions du programme.' };
  return { valeur: v };
}

// Fichier ouvert directement par Excel en français : point-virgule et accents.
export function csv(lignes) {
  const c = (v) => {
    let s = v == null ? '' : String(v);
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // pas de formule cachée dans un nom
    return /[";\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  return '\ufeff' + lignes.map((l) => l.map(c).join(';')).join('\r\n') + '\r\n';
}
export const nomDuMois = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'UTC', month: 'short' });
