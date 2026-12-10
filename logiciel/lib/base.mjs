import 'server-only';
import { SUPABASE_KEY, SUPABASE_URL } from './config.mjs';

async function appel(chemin, { cle = SUPABASE_KEY, jeton, headers, ...options } = {}) {
  const h = { apikey: cle, ...headers };
  if (jeton) h.Authorization = 'Bearer ' + jeton;
  else if (!cle.startsWith('sb_')) h.Authorization = 'Bearer ' + cle;
  const r = await fetch(SUPABASE_URL + chemin, { cache: 'no-store', ...options, headers: h });
  const t = await r.text();
  let d = null;
  try { d = t ? JSON.parse(t) : null; } catch { /* réponse non JSON */ }
  if (!r.ok) { const e = new Error(d?.message || d?.msg || d?.error_description || 'ERREUR_' + r.status); e.statut = r.status; e.code = d?.code || d?.error_code; throw e; }
  return d;
}
const json = (corps, method = 'POST') => ({ method, body: JSON.stringify(corps), headers: { 'Content-Type': 'application/json' } });

function secrete() {
  const c = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!c) throw new Error('CONFIGURATION');
  return c;
}

// Données de la boutique : toujours avec le jeton de la personne connectée (les règles de la base décident).
export const lire = (jeton, chemin) => appel('/rest/v1/' + chemin, { jeton });
export const rpc = (jeton, nom, args = {}) => appel('/rest/v1/rpc/' + nom, { jeton, ...json(args) });

// Connexion
export const seConnecter = (email, password) => appel('/auth/v1/token?grant_type=password', json({ email, password }));
export const rafraichir = (refresh_token) => appel('/auth/v1/token?grant_type=refresh_token', json({ refresh_token }));
export const seDeconnecter = (jeton) => appel('/auth/v1/logout?scope=local', { jeton, method: 'POST' });
export const changerMotDePasse = (jeton, password) => appel('/auth/v1/user', { jeton, ...json({ password }, 'PUT') });

// Serveur seulement (clé secrète)
export const creerUtilisateur = (email, password, nom) =>
  appel('/auth/v1/admin/users', { cle: secrete(), ...json({ email, password, email_confirm: true, user_metadata: { nom } }) });
export const supprimerUtilisateur = (id) => appel('/auth/v1/admin/users/' + id, { cle: secrete(), method: 'DELETE' });
export const rpcServeur = (nom, args) => appel('/rest/v1/rpc/' + nom, { cle: secrete(), ...json(args) });
export const lireServeur = (chemin) => appel('/rest/v1/' + chemin, { cle: secrete() });
