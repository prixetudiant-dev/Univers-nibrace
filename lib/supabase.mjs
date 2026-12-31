import 'server-only';
import { SUPABASE_URL, SUPABASE_KEY } from './config.mjs';

export class ErreurBase extends Error {
  constructor(message, statut) { super(message); this.statut = statut; }
}

async function appel(chemin, { cle = SUPABASE_KEY, jeton, headers, ...options } = {}) {
  const h = { apikey: cle, ...headers };
  // Les nouvelles clés (sb_…) ne sont pas des JWT : elles ne vont que dans « apikey ».
  if (jeton) h.Authorization = 'Bearer ' + jeton;
  else if (!cle.startsWith('sb_')) h.Authorization = 'Bearer ' + cle;
  const r = await fetch(SUPABASE_URL + chemin, { cache: 'no-store', ...options, headers: h });
  const t = await r.text();
  let d = null;
  try { d = t ? JSON.parse(t) : null; } catch { /* réponse non JSON */ }
  if (!r.ok) throw new ErreurBase(d?.message || d?.msg || d?.error_description || 'ERREUR ' + r.status, r.status);
  return d;
}

const json = (corps) => ({ method: 'POST', body: JSON.stringify(corps), headers: { 'Content-Type': 'application/json' } });

const COLONNES = 'id,internal_ref,slug,name,brand,category_id,description,price_fcfa,promo_price_fcfa,processor,cpu_generation,gpu,ram_gb,storage_gb,storage_type,screen_inches,condition,warranty_months,available_quantity,sans_remise,product_images(storage_path,alt_text,sort_order),product_videos(storage_path,created_at),product_attributes(key,value)';

export const produits = () =>
  appel(`/rest/v1/products?select=${COLONNES}&status=eq.publie&order=published_at.desc.nullslast,name`);
export const produit = async (slug) =>
  (await appel(`/rest/v1/products?select=${COLONNES}&status=eq.publie&slug=eq.${encodeURIComponent(slug)}&limit=1`))[0] || null;

export const categories = () => appel('/rest/v1/categories?select=id,name&is_active=is.true');

// Catalogue réduit pour la pro-forma : prix fixés par la boutique, jamais par le client (seule l'équipe peut les changer).
export const produitsProforma = () =>
  appel('/rest/v1/products?select=id,internal_ref,name,brand,category_id,price_fcfa,promo_price_fcfa,available_quantity,sans_remise,processor,cpu_generation,ram_gb,storage_gb,storage_type,screen_inches&status=eq.publie&price_fcfa=not.is.null&order=name');

function secrete() {
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!cle) throw new ErreurBase('CONFIGURATION', 503);
  return cle;
}
export const rpcServeur = (nom, args) => appel('/rest/v1/rpc/' + nom, { cle: secrete(), ...json(args) });
export const deposerCarte = (nom, octets, type) =>
  appel('/storage/v1/object/student-cards/' + nom, { cle: secrete(), method: 'POST', body: octets, headers: { 'Content-Type': type } });
export const supprimerCarte = (nom) =>
  appel('/storage/v1/object/student-cards/' + nom, { cle: secrete(), method: 'DELETE' });

// Gestion : lecture et écriture avec le jeton de la personne connectée (les règles RLS décident).
export const base = (jeton, chemin, method = 'GET', corps) => appel('/rest/v1/' + chemin, {
  jeton, method, headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
  ...(corps === undefined ? {} : { body: JSON.stringify(corps) }),
});
export const deposerPhoto = (jeton, nom, octets, type) =>
  appel('/storage/v1/object/product-images/' + nom, { jeton, method: 'POST', body: octets, headers: { 'Content-Type': type } });
// À n'appeler qu'après suppression réussie de la ligne product_images par la personne connectée.
export const effacerPhoto = (nom) => appel('/storage/v1/object/product-images/' + nom, { cle: secrete(), method: 'DELETE' });

export async function lienDepotVideo(jeton, nom) {
  const d = await appel('/storage/v1/object/upload/sign/product-videos/' + nom, { jeton, ...json({}) });
  return SUPABASE_URL + '/storage/v1' + d.url;
}
export const videoPresente = async (nom) =>
  (await fetch(`${SUPABASE_URL}/storage/v1/object/public/product-videos/${nom}`, { method: 'HEAD', cache: 'no-store' })).ok;
// À n'appeler qu'après suppression réussie de la ligne product_videos par la personne connectée.
export const effacerVideo = (nom) => appel('/storage/v1/object/product-videos/' + nom, { cle: secrete(), method: 'DELETE' });

// Équipe : toujours avec le jeton de la personne connectée, donc sous les règles RLS.
export const connexion = (email, password) => appel('/auth/v1/token?grant_type=password', json({ email, password }));
export const cartes = (jeton) =>
  appel('/rest/v1/student_cards?select=id,school,status,created_at,customers(full_name)&order=created_at.desc&limit=200', { jeton });
export const carte = async (jeton, id) =>
  (await appel(`/rest/v1/student_cards?select=id,school,status,file_path,rejection_reason,valid_until,customers(full_name)&id=eq.${id}`, { jeton }))[0] || null;
export async function photoCarte(jeton, chemin) {
  const propre = chemin.split('/').map(encodeURIComponent).join('/');
  const d = await appel('/storage/v1/object/sign/student-cards/' + propre, { jeton, ...json({ expiresIn: 600 }) });
  return SUPABASE_URL + '/storage/v1' + d.signedURL;
}
export const deciderCarte = (jeton, args) => appel('/rest/v1/rpc/review_student_card', { jeton, ...json(args) });

export const assistanceDisponible = async () =>
  (await appel('/rest/v1/site_settings?select=value&key=eq.assistance&is_public=is.true'))[0]?.value?.disponible === true;

// Double authentification (Supabase Auth, application de codes).
export const moi = (jeton) => appel('/auth/v1/user', { jeton });
export const codeActif = (u) => (u?.factors || []).find((f) => f.factor_type === 'totp' && f.status === 'verified');
export async function preparerCode(jeton, u) {
  for (const f of (u.factors || []).filter((x) => x.status !== 'verified')) await appel('/auth/v1/factors/' + f.id, { jeton, method: 'DELETE' });
  return appel('/auth/v1/factors', { jeton, ...json({ factor_type: 'totp', friendly_name: 'Téléphone', issuer: 'Univers Nibrace' }) });
}
export async function verifierCode(jeton, facteur, code) {
  const d = await appel(`/auth/v1/factors/${facteur}/challenge`, { jeton, ...json({}) });
  return appel(`/auth/v1/factors/${facteur}/verify`, { jeton, ...json({ challenge_id: d.id, code }) });
}
export const fermerSession = (jeton) => appel('/auth/v1/logout?scope=local', { jeton, method: 'POST' });
export const changerMotDePasse = (jeton, password) => appel('/auth/v1/user', { jeton, ...json({ password }), method: 'PUT' });

// Comptes des techniciens : à n'appeler qu'après avoir vérifié que la personne connectée est administratrice.
export const creerCompte = (email, password, nom) =>
  appel('/auth/v1/admin/users', { cle: secrete(), ...json({ email, password, email_confirm: true, user_metadata: { full_name: nom } }) });
// Bandeau, horaires, rappels clients et programme revendeurs : relus au plus toutes les 5 minutes, ou aussitôt après un enregistrement.
export async function reglagesPublics() {
  try {
    const l = await appel('/rest/v1/site_settings?select=key,value&key=in.(annonce,boutique,rappels_public,revendeurs)&is_public=is.true', { cache: 'force-cache', next: { revalidate: 300 } });
    return Object.fromEntries((l || []).map((r) => [r.key, r.value]));
  } catch { return {}; }
}
export const motDePasseProvisoire = (id, password) => appel('/auth/v1/admin/users/' + id, { cle: secrete(), ...json({ password }), method: 'PUT' });
export const effacerCompte = (id) => appel('/auth/v1/admin/users/' + id, { cle: secrete(), method: 'DELETE' });
