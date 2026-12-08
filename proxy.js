import { NextResponse } from 'next/server';
import { SUPABASE_KEY, SUPABASE_URL } from './lib/config.mjs';
import { COOKIE, contenu, maintenant, renouvellement } from './lib/equipe.mjs';

export const config = { matcher: ['/equipe', '/equipe/:path*'] };

// Espace équipe : renouvelle la connexion avant qu'elle n'expire.
export async function proxy(req) {
  const r = renouvellement(req.cookies.get('equipe_r')?.value);
  if (!r || (contenu(req.cookies.get('equipe')?.value).exp || 0) - maintenant() > 120) return NextResponse.next();
  let s;
  try {
    const x = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', cache: 'no-store', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: r.jeton }),
    });
    if (!x.ok) return NextResponse.next();
    s = await x.json();
  } catch { return NextResponse.next(); }
  const reste = r.fin - maintenant();
  req.cookies.set('equipe', s.access_token);
  req.cookies.set('equipe_r', `${r.fin}.${s.refresh_token}`);
  const rep = NextResponse.next({ request: { headers: req.headers } });
  rep.cookies.set('equipe', s.access_token, { ...COOKIE, maxAge: Math.min(s.expires_in || 3600, reste) });
  rep.cookies.set('equipe_r', `${r.fin}.${s.refresh_token}`, { ...COOKIE, maxAge: reste });
  return rep;
}
