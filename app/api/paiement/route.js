import { ouvrirPaiement } from '../../../lib/paiement.mjs';
import { paiementEnLigne } from '../../../lib/paydunya.mjs';

export const dynamic = 'force-dynamic';
const refus = (erreur, status = 400) => Response.json({ erreur }, { status });

// Le panier demande si le paiement en ligne est proposé.
export const GET = () => Response.json({ disponible: paiementEnLigne() });

// Nouvelle tentative de paiement pour une commande encore réservée.
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b.suivi !== 'string' || !/^[0-9a-f]{24}$/.test(b.suivi)) return refus('Demande invalide.');
  try {
    return Response.json({ url: await ouvrirPaiement(b.suivi) });
  } catch (e) {
    if (e.message === 'PAIEMENT_IMPOSSIBLE' || e.message === 'DEJA_PAYEE') return refus('Cette commande ne peut plus être payée en ligne. Écrivez-nous sur WhatsApp.', 409);
    console.error('paiement', e.message);
    return refus('Paiement en ligne indisponible pour le moment. Écrivez-nous sur WhatsApp.', 503);
  }
}
