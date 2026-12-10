import { NextResponse } from 'next/server';
import { SUPABASE_KEY, SUPABASE_URL } from './lib/config.mjs';
import { COOKIE, DUREE, contenu, maintenant } from './lib/jwt.mjs';

export const config = { matcher: ['/b', '/b/:path*', '/creer-boutique'] };

// Renouvelle la connexion avant qu'elle n'expire (on reste connecté sur son téléphone).
export async function proxy(req) {
  const r = req.cookies.get('ung_r')?.value;
  const j = req.cookies.get('ung')?.value;
  if (!r) return j ? NextResponse.next() : NextResponse.redirect(new URL('/connexion', req.url));
  if (j && (contenu(j).exp || 0) - maintenant() > 120) return NextResponse.next();
  let s;
  try {
    const x = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', cache: 'no-store', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: r }),
    });
    if (!x.ok) return NextResponse.redirect(new URL('/connexion', req.url));
    s = await x.json();
  } catch { return NextResponse.next(); }
  req.cookies.set('ung', s.access_token);
  const rep = NextResponse.next({ request: { headers: req.headers } });
  rep.cookies.set('ung', s.access_token, { ...COOKIE, maxAge: s.expires_in || 3600 });
  rep.cookies.set('ung_r', s.refresh_token, { ...COOKIE, maxAge: DUREE });
  return rep;
}
