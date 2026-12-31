import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { base } from './supabase.mjs';
import { COOKIE, DUREE, maintenant } from './equipe.mjs';

// Connexion séparée de l'espace équipe : autres cookies, autre chemin. proxy.js la renouvelle.
const OPTIONS = { ...COOKIE, path: '/revendeur' };

export async function ouvrirRevendeur(s) {
  const c = await cookies();
  c.set('revendeur', s.access_token, { ...OPTIONS, maxAge: Math.min(s.expires_in || 3600, DUREE) });
  c.set('revendeur_r', `${maintenant() + DUREE}.${s.refresh_token}`, { ...OPTIONS, maxAge: DUREE });
}
export async function fermerRevendeur() {
  const c = await cookies();
  const j = c.get('revendeur')?.value;
  for (const name of ['revendeur', 'revendeur_r']) c.delete({ name, path: '/revendeur' });
  return j;
}
export async function jetonRevendeur() {
  const j = (await cookies()).get('revendeur')?.value;
  if (!j) redirect('/revendeur/connexion');
  return j;
}
// La base ne renvoie que les données de la personne connectée.
export const monEspace = (jeton) => base(jeton, 'rpc/reseller_me', 'POST', {});
