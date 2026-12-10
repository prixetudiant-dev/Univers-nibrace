import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { lire } from './base.mjs';
import { COOKIE, DUREE, contenu } from './jwt.mjs';

export async function ouvrirSession(s) {
  const c = await cookies();
  c.set('ung', s.access_token, { ...COOKIE, maxAge: s.expires_in || 3600 });
  c.set('ung_r', s.refresh_token, { ...COOKIE, maxAge: DUREE });
}
export async function fermerSession() {
  const c = await cookies();
  c.delete('ung'); c.delete('ung_r');
}

// Personne connectée et sa boutique. Sans boutique : page de création.
export const moi = cache(async ({ boutiqueObligatoire = true } = {}) => {
  const jeton = (await cookies()).get('ung')?.value;
  if (!jeton) redirect('/connexion');
  const id = contenu(jeton).sub;
  let m;
  try {
    [m] = await lire(jeton, `membres?select=role,nom,actif,boutique_id,boutiques(*)&user_id=eq.${id}`);
  } catch (e) {
    if (e.statut === 401) redirect('/connexion');
    throw e;
  }
  if (!m && boutiqueObligatoire) redirect('/creer-boutique');
  if (m && !m.actif) redirect('/connexion?desactive=1');
  const fin = m ? new Date(Math.max(new Date(m.boutiques.essai_fin), new Date(m.boutiques.abonnement_fin || 0))) : null;
  return { jeton, id, email: contenu(jeton).email, membre: m || null, gerant: m?.role === 'gerant', boutique: m?.boutiques || null, fin, active: fin ? fin > new Date() : false };
});

export async function gerant() {
  const s = await moi();
  if (!s.gerant) redirect('/b');
  return s;
}
