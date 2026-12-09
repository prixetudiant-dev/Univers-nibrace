import { rpcServeur } from '../../../lib/supabase.mjs';
import { robot } from '../../../lib/visites.mjs';

export async function POST(req) {
  const site = req.headers.get('sec-fetch-site');
  if ((site && site !== 'same-origin') || robot(req.headers.get('user-agent'))) return new Response(null, { status: 204 });
  const b = await req.json().catch(() => null);
  if (typeof b?.nouveau !== 'boolean') return new Response(null, { status: 400 });
  try { await rpcServeur('count_visit', { p_nouveau: b.nouveau }); } catch (e) { console.error('visite', e.message); return new Response(null, { status: 503 }); }
  return new Response(null, { status: 204 });
}
