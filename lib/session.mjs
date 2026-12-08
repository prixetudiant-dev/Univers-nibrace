import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { base } from './supabase.mjs';
import { estUuid } from './outils.mjs';

export async function jetonEquipe() {
  const j = (await cookies()).get('equipe')?.value;
  if (!j) redirect('/equipe/connexion');
  return j;
}

// Sert à choisir les pages affichées ; la base revérifie chaque droit.
export async function mesDroits(jeton) {
  let id;
  try { id = JSON.parse(Buffer.from(jeton.split('.')[1], 'base64url').toString()).sub; } catch { /* jeton illisible */ }
  if (!estUuid(id)) redirect('/equipe/connexion');
  const [p] = await lire(() => base(jeton, `profiles?select=is_active,roles(permissions)&id=eq.${id}`));
  return (p?.is_active && p.roles?.permissions) || [];
}

export const peut = (droits, d) => droits.includes('*') || droits.includes(d);

export async function lire(f) {
  try { return await f(); } catch (e) { if (e.statut === 401) redirect('/equipe/connexion'); throw e; }
}

// Jeton de la personne connectée si elle a ce droit, sinon retour aux cartes.
export async function exiger(droit) {
  const jeton = await jetonEquipe();
  const droits = await mesDroits(jeton);
  if (!peut(droits, droit)) redirect('/equipe');
  return { jeton, droits };
}
