// Partagé entre les pages et proxy.js (aucun secret ici).
export const DUREE = 12 * 3600; // une journée de travail, puis il faut se reconnecter
export const COOKIE = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/equipe' };
export const maintenant = () => Math.floor(Date.now() / 1000);

// Contenu du jeton, non vérifié : sert à l'affichage, la base revérifie tout.
export function contenu(jeton) {
  try { return JSON.parse(Buffer.from(String(jeton).split('.')[1], 'base64url').toString()) || {}; } catch { return {}; }
}

// « 1796800000.abc » → { fin, jeton } ; null si absent ou dépassé.
export function renouvellement(brut) {
  const m = /^(\d{10})\.(.+)$/.exec(brut || '');
  return m && Number(m[1]) > maintenant() ? { fin: Number(m[1]), jeton: m[2] } : null;
}
export const codeValide = (v) => { const c = String(v ?? '').replace(/\s/g, ''); return /^\d{6}$/.test(c) ? c : null; };

// Première page après la connexion, selon les droits.
export function accueil(droits) {
  const ok = (d) => droits.includes('*') || droits.includes(d);
  if (ok('commandes')) return '/equipe/commandes';
  if (ok('assistance')) return '/equipe/assistance';
  if (ok('cartes_etudiant')) return '/equipe';
  return ok('catalogue') ? '/equipe/produits' : '/equipe/securite';
}
