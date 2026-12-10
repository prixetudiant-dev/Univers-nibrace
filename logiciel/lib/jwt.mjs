// Lecture (sans vérification) du contenu d'un jeton : la base, elle, le vérifie à chaque appel.
export function contenu(jeton) {
  try { return JSON.parse(Buffer.from(String(jeton).split('.')[1], 'base64url').toString()); } catch { return {}; }
}
export const maintenant = () => Math.floor(Date.now() / 1000);
export const COOKIE = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' };
export const DUREE = 30 * 24 * 3600; // reste connecté 30 jours sur son téléphone
