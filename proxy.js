import { NextResponse } from 'next/server';
import { SUPABASE_KEY, SUPABASE_URL } from './lib/config.mjs';
import { COOKIE, contenu, maintenant, renouvellement } from './lib/equipe.mjs';

export const config = { matcher: ['/equipe', '/equipe/:path*', '/revendeur', '/revendeur/:path*'] };

// Espaces équipe et revendeur : renouvelle la connexion avant qu'elle n'expire.
export async function proxy(req) {
  const nom = req.nextUrl.pathname.split('/')[1] === 'revendeur' ? 'revendeur' : 'equipe';
  const options = { ...COOKIE, path: '/' + nom };
  const r = renouvellement(req.cookies.get(nom + '_r')?.value);
  if (!r || (contenu(req.cookies.get(nom)?.value).exp || 0) - maintenant() > 120) return NextResponse.next();
  let s;
  try {
    const x = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', cache: 'no-store', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: r.jeton }),
    });
    if (!x.ok) return NextResponse.next();
    s = await x.json();
  } catch { return NextResponse.next(); }
  const reste = r.fin - maintenant();
  req.cookies.set(nom, s.access_token);
  req.cookies.set(nom + '_r', `${r.fin}.${s.refresh_token}`);
  const rep = NextResponse.next({ request: { headers: req.headers } });
  rep.cookies.set(nom, s.access_token, { ...options, maxAge: Math.min(s.expires_in || 3600, reste) });
  rep.cookies.set(nom + '_r', `${r.fin}.${s.refresh_token}`, { ...options, maxAge: reste });
  return rep;
}
