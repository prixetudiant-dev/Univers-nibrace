import { telephone, texte } from './outils.mjs';

export const SYSTEMES = { windows: 'Windows 10 ou 11', macos: 'Mac (macOS)' };
export const CATEGORIES = { logiciel: 'Installer un logiciel', pilote: 'Pilote ou imprimante', lenteur: 'Ordinateur lent', systeme: 'Réglage Windows ou macOS', fichiers: 'Fichiers', autre: 'Autre problème' };
export const STATUTS = { en_attente: 'En attente', acceptee: 'Acceptée', programme_telecharge: 'Programme téléchargé', autorisee: 'Autorisée par le client', en_intervention: 'En intervention', terminee: 'Terminée', annulee: 'Annulée' };
export const JOURNAL = { demande: 'Demande envoyée', accepter: 'Acceptée', refuser: 'Refusée', telecharge: 'Programme téléchargé', prendre: 'Prise en main', terminer: 'Terminée', arreter: 'Arrêtée', expiree: 'Expirée', reattribuer: 'Technicien désigné', liberer: 'Remise en attente', compte_rendu: 'Compte rendu enregistré' };
export const CONSENTEMENT = 'Un technicien UNIVERS NIBRACE souhaite accéder temporairement à votre ordinateur afin de réaliser l’intervention demandée. En acceptant, vous autorisez le partage de votre écran et le contrôle à distance. Vous pouvez interrompre cette intervention à tout moment.';

// Numéro sénégalais, ou international commençant par + ou 00.
export function telephoneMonde(brut) {
  const local = telephone(brut);
  if (local) return local;
  const n = String(brut ?? '').replace(/[\s.()-]/g, '').replace(/^00/, '+');
  return /^\+[1-9]\d{7,14}$/.test(n) && !n.startsWith('+221') ? n : null;
}

// « 123 456 789 » → « 123456789 »
export function identifiant(brut) {
  const n = String(brut ?? '').replace(/\s/g, '');
  return /^\d{6,12}$/.test(n) ? n : null;
}

// Renvoie { valeur } ou { erreur }.
export function demandeValide(b) {
  const nom = texte(b.nom, 100), tel = telephoneMonde(b.telephone), email = texte(b.email, 200), description = texte(b.description, 2000);
  if (nom.length < 2) return { erreur: 'Indiquez votre nom complet.' };
  if (!tel) return { erreur: 'Numéro WhatsApp invalide. Hors du Sénégal, commencez par + et l’indicatif du pays.' };
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { erreur: 'Adresse e-mail invalide.' };
  if (!Object.hasOwn(SYSTEMES, String(b.systeme))) return { erreur: 'Choisissez Windows ou Mac.' };
  if (!Object.hasOwn(CATEGORIES, String(b.categorie))) return { erreur: 'Choisissez le type de problème.' };
  if (description.length < 5) return { erreur: 'Décrivez votre problème en quelques mots.' };
  return { valeur: { p_full_name: nom, p_phone: tel, p_email: email || null, p_os: b.systeme, p_computer: texte(b.ordinateur, 120) || null, p_category: b.categorie, p_description: description } };
}

// Durée proposée pour le compte rendu, en minutes ; vide si l'intervention n'a pas commencé ou dépasse 4 heures.
export function minutes(debut, fin) {
  const n = Math.max(1, Math.round((new Date(fin) - new Date(debut)) / 60000));
  return debut && fin && n <= 240 ? n : '';
}
