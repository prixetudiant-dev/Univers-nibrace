import { rpcServeur } from '../../../../lib/supabase.mjs';
import { envoyerLot } from '../../../../lib/rappels-envoi.mjs';
import { configRappels, secretValide } from '../../../../lib/rappels-serveur.mjs';

export const maxDuration = 60;

// Appelé toutes les 10 minutes par la tâche planifiée de Supabase (en-tête secret obligatoire).
export async function POST(req) {
  let c;
  try { c = await configRappels(); } catch (e) { console.error('rappels config', e.message); return new Response(null, { status: 503 }); }
  if (!secretValide(req.headers.get('x-rappels-secret'), c.secret)) return new Response(null, { status: 401 });
  if (!c.actif) return Response.json({ envoyes: 0 });
  const debut = Date.now();
  let envoyes = 0, echecs = 0;
  while (Date.now() - debut < 40_000) {
    const lot = await rpcServeur('rappels_a_envoyer', { p_limite: 40 });
    if (!lot?.length) break;
    const r = await envoyerLot(lot, c);
    await rpcServeur('rappels_resultats', { p: r });
    envoyes += r.filter((x) => x.ok).length; echecs += r.filter((x) => !x.ok).length;
    if (lot.length < 40) break;
  }
  return Response.json({ envoyes, echecs });
}
