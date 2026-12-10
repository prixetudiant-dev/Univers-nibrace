import { verifierPaiement } from '../../../../lib/paiement.mjs';
import { clesPaydunya, empreinteValide, jetonValide, lireNotification } from '../../../../lib/paydunya.mjs';

export const dynamic = 'force-dynamic';

// Notification de PayDunya après un paiement. On ne croit pas son contenu :
// on vérifie l'empreinte, puis on relit la facture chez PayDunya avant toute écriture.
export async function POST(req) {
  const c = clesPaydunya();
  if (!c) return new Response('inactif', { status: 503 });
  const form = await req.formData().catch(() => null);
  if (!form) return new Response('format', { status: 400 });
  const { jeton, hash } = lireNotification(form);
  if (!empreinteValide(hash, c.master)) return new Response('empreinte', { status: 403 });
  if (!jetonValide(jeton)) return new Response('jeton', { status: 400 });
  try {
    await verifierPaiement(jeton);
    return new Response('ok');
  } catch (e) {
    console.error('notification paydunya', e.message);
    return new Response('erreur', { status: 500 });
  }
}
