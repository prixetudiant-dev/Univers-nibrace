import { rpcServeur } from '../../../lib/supabase.mjs';
import { demandeValide } from '../../../lib/assistance.mjs';
import { empreinte, nouveauJeton } from '../../../lib/jeton.mjs';

const refus = (erreur, status = 400) => Response.json({ erreur }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== 'object' || b.site) return refus('Demande invalide.');
  const d = demandeValide(b);
  if (d.erreur) return refus(d.erreur);
  const jeton = nouveauJeton();
  try {
    await rpcServeur('support_create', { p_token_hash: empreinte(jeton), ...d.valeur });
    return Response.json({ jeton });
  } catch (e) {
    if (e.message === 'TROP_DE_DEMANDES') return refus('Trop de demandes pour le moment. Écrivez-nous sur WhatsApp.', 429);
    console.error('assistance', e.message);
    return refus('Demande impossible pour le moment. Écrivez-nous sur WhatsApp.', 500);
  }
}
