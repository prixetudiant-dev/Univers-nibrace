import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { base } from './supabase.mjs';
import { estUuid } from './outils.mjs';
import { COOKIE, DUREE, accueil, contenu, maintenant, renouvellement } from './equipe.mjs';

// Enregistre la connexion. La durée totale ne s'allonge pas quand le code est validé.
export async function ouvrirSession(s, { nouvelle = false, code = false } = {}) {
  const c = await cookies();
  const fin = (!nouvelle && renouvellement(c.get('equipe_r')?.value)?.fin) || maintenant() + DUREE;
  const reste = fin - maintenant();
  c.set('equipe', s.access_token, { ...COOKIE, maxAge: Math.min(s.expires_in || 3600, reste) });
  c.set('equipe_r', `${fin}.${s.refresh_token}`, { ...COOKIE, maxAge: reste });
  if (code) c.set('equipe_code', '1', { ...COOKIE, maxAge: reste });
  else c.delete({ name: 'equipe_code', path: '/equipe' });
}

// Jeton sans exiger le code : réservé aux pages code et sécurité.
export async function jetonBrut() {
  const j = (await cookies()).get('equipe')?.value;
  if (!j) redirect('/equipe/connexion');
  return j;
}
export const avecCode = (jeton) => contenu(jeton).aal === 'aal2';

export async function jetonEquipe() {
  const j = await jetonBrut();
  if (!avecCode(j) && (await cookies()).get('equipe_code')) redirect('/equipe/code');
  return j;
}

// Sert à choisir les pages affichées ; la base revérifie chaque droit.
export async function mesDroits(jeton) {
  const id = contenu(jeton).sub;
  if (!estUuid(id)) redirect('/equipe/connexion');
  const [p] = await lire(() => base(jeton, `profiles?select=is_active,roles(permissions)&id=eq.${id}`));
  return (p?.is_active && p.roles?.permissions) || [];
}

export const peut = (droits, d) => droits.includes('*') || droits.includes(d);

export async function lire(f) {
  try { return await f(); } catch (e) { if (e.statut === 401) redirect('/equipe/connexion'); throw e; }
}

// Jeton de la personne connectée si elle a ce droit, sinon retour à sa page d'accueil.
export async function exiger(droit) {
  const jeton = await jetonEquipe();
  const droits = await mesDroits(jeton);
  if (!peut(droits, droit)) redirect(accueil(droits));
  if (droit === 'assistance' && !avecCode(jeton)) redirect('/equipe/securite'); // la base l'exige aussi
  return { jeton, droits };
}

// Responsable des techniciens : assistance (donc code de sécurité) et paramètres.
export async function exigerChef() {
  const s = await exiger('assistance');
  if (!peut(s.droits, 'parametres')) redirect('/equipe/assistance');
  return s;
}

// Gestion de l'équipe et des réglages : paramètres et code de sécurité (la base l'exige aussi).
export async function exigerGerant() {
  const s = await exiger('parametres');
  if (!avecCode(s.jeton)) redirect('/equipe/securite');
  return s;
}
