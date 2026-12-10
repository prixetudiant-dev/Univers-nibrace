// Réglages du site modifiables depuis l'application UN Gestion (aucun secret ici).
import { ADRESSE, HORAIRES } from './config.mjs';

export const ROLES_EQUIPE = [
  ['gestionnaire', 'Gestionnaire (commandes, produits, stock)'],
  ['vendeur', 'Vendeur (commandes)'],
  ['validateur_cartes', 'Validateur des cartes étudiantes'],
  ['technicien', 'Technicien (assistance)'],
  ['technicien_cartes', 'Technicien et cartes étudiantes'],
];
export const roleModifiable = (code) => ROLES_EQUIPE.some(([c]) => c === code);

const ligne = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

// Bandeau en haut du site : texte affiché seulement s'il est activé.
export const ANNONCE_MAX = 140;
export function annonce(v) {
  const t = ligne(v?.texte, ANNONCE_MAX);
  return v?.actif === true && t ? t : null;
}
export function annonceValide(texte, actif) {
  const t = ligne(texte, ANNONCE_MAX + 1);
  if (t.length > ANNONCE_MAX) return { erreur: `Message trop long (${ANNONCE_MAX} caractères au plus).` };
  if (actif && t.length < 3) return { erreur: 'Écrivez le message à afficher.' };
  return { valeur: { actif: Boolean(actif), texte: t } };
}

// Horaires et adresse de la boutique, avec les valeurs d'origine en secours.
export const horaires = (b) => (ligne(b?.horaires, 80).length >= 5 ? ligne(b.horaires, 80) : HORAIRES);
export const adresse = (b) => (ligne(b?.adresse, 120).length >= 5 ? ligne(b.adresse, 120) : ADRESSE);
export function boutiqueValide(actuelle, h, a) {
  const hh = ligne(h, 81), aa = ligne(a, 121);
  if (hh.length < 5 || hh.length > 80) return { erreur: 'Indiquez les horaires (80 caractères au plus).' };
  if (aa.length < 5 || aa.length > 120) return { erreur: 'Indiquez l’adresse (120 caractères au plus).' };
  return { valeur: { ...(actuelle || {}), horaires: hh, adresse: aa } };
}
