import { cookies } from 'next/headers';
import { reglagesPublics, rpcServeur } from '../../../lib/supabase.mjs';
import { COOKIE_CODE, codeRevendeur, reglagesRevendeurs } from '../../../lib/revendeurs.mjs';

const verifier = async (v) => { const c = codeRevendeur(v); return c ? rpcServeur('reseller_code', { p_code: c }).catch((e) => { console.error('parrainage', e.message); return null; }) : null; };
const reponse = (code) => Response.json({ code }, { headers: { 'Cache-Control': 'no-store' } });

// Code gardé pour le panier (cookie du site, 30 jours par défaut).
export async function GET() { return reponse(await verifier((await cookies()).get(COOKIE_CODE)?.value)); }

// Arrivée par un lien ?ref=CODE : le dernier lien valable l'emporte.
export async function POST(req) {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return new Response(null, { status: 403 });
  const code = await verifier((await req.json().catch(() => null))?.code);
  if (code) (await cookies()).set(COOKIE_CODE, code, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: reglagesRevendeurs((await reglagesPublics()).revendeurs).jours * 86400 });
  return reponse(code);
}
