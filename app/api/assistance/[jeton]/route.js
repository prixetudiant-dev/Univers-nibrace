import { rpcServeur } from '../../../../lib/supabase.mjs';
import { identifiant } from '../../../../lib/assistance.mjs';
import { empreinte } from '../../../../lib/jeton.mjs';

const refus = (erreur, status = 400) => Response.json({ erreur }, { status });

export async function GET(_req, { params }) {
  const h = empreinte((await params).jeton);
  if (!h) return refus('Demande introuvable.', 404);
  try {
    const d = await rpcServeur('support_client', { p_token_hash: h });
    return d ? Response.json(d, { headers: { 'Cache-Control': 'no-store' } }) : refus('Demande introuvable.', 404);
  } catch (e) { console.error('assistance', e.message); return refus('Suivi indisponible.', 500); }
}

export async function POST(req, { params }) {
  const h = empreinte((await params).jeton);
  const b = await req.json().catch(() => null);
  if (!h || !['telecharge', 'accepter', 'refuser', 'arreter'].includes(b?.action)) return refus('Demande invalide.');
  const id = b.action === 'accepter' ? identifiant(b.identifiant) : null;
  if (b.action === 'accepter' && !id) return refus('Recopiez l’identifiant (les chiffres) affiché dans RustDesk.');
  try {
    return Response.json(await rpcServeur('support_client_action', { p_token_hash: h, p_action: b.action, p_remote_id: id }));
  } catch (e) {
    if (e.message === 'INTROUVABLE') return refus('Demande introuvable.', 404);
    if (e.message === 'TRANSITION_INTERDITE') return refus('Cette action n’est plus possible.', 409);
    console.error('assistance', e.message);
    return refus('Action non enregistrée. Réessayez.', 500);
  }
}
