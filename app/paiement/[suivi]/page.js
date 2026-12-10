import Link from 'next/link';
import { notFound } from 'next/navigation';
import Payer from '../../../components/Payer';
import { etatCommande, verifierPaiement } from '../../../lib/paiement.mjs';
import { fcfa, lienWhatsApp } from '../../../lib/outils.mjs';
import { PAIEMENTS } from '../../../lib/config.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Paiement de votre commande', robots: { index: false } };

export default async function Page({ params, searchParams }) {
  const { suivi } = await params;
  const { annule } = await searchParams;
  if (!/^[0-9a-f]{24}$/.test(suivi)) notFound();
  let c = await etatCommande(suivi).catch(() => null);
  if (!c?.numero) notFound();
  // Au retour de PayDunya, on relit la dernière facture de CETTE commande (jamais un jeton venu de l'adresse).
  if (c.derniere && ['initie', 'en_attente'].includes(c.paiement)) {
    await verifierPaiement(c.derniere).catch((e) => console.error('retour paiement', e.message));
    c = await etatCommande(suivi);
  }
  const whatsapp = lienWhatsApp(`Bonjour Univers Nibrace, au sujet de ma commande ${c.numero} (${fcfa(c.total)}).`);
  const reservee = c.commande === 'en_attente_paiement' && new Date(c.expire) > new Date();

  if (c.paiement === 'reussi') return <div className="page etroite">
    <h1>Merci, paiement reçu</h1>
    <p>Votre commande <strong>{c.numero}</strong> est payée ({fcfa(c.total)}). Nous la préparons et vous appelons pour la livraison.</p>
    <a className="btn" href={whatsapp}>Nous écrire sur WhatsApp</a>
    <p><Link href="/">Retour à la boutique</Link></p>
  </div>;

  if (c.paiement === 'en_attente' && !annule) return <div className="page etroite">
    <h1>Paiement en cours</h1>
    <p>Votre paiement pour la commande <strong>{c.numero}</strong> n’est pas encore confirmé. Validez-le sur votre téléphone si on vous le demande, puis actualisez cette page.</p>
    <a className="btn" href={`/paiement/${suivi}`}>Actualiser</a>
    {reservee && <><p className="note">Rien ne s’est passé ?</p><Payer suivi={suivi} texte="Recommencer le paiement" /></>}
  </div>;

  if (reservee) return <div className="page etroite">
    <h1>Commande {c.numero}</h1>
    {(annule || ['annule', 'echoue'].includes(c.paiement)) && <p className="conseil">Le paiement n’a pas abouti. Aucun montant n’a été débité pour cette tentative.</p>}
    <p>Total hors livraison : <strong>{fcfa(c.total)}</strong>. Vos articles sont réservés jusqu’à {new Date(c.expire).toLocaleTimeString('fr-FR', { timeZone: 'Africa/Dakar', hour: '2-digit', minute: '2-digit' })}.</p>
    <Payer suivi={suivi} texte={c.paiement ? 'Réessayer le paiement' : 'Payer maintenant'} />
    <p className="note">Vous préférez payer autrement ({PAIEMENTS}) ?</p>
    <a className="btn clair" href={whatsapp}>Commander sur WhatsApp</a>
  </div>;

  return <div className="page etroite">
    <h1>Commande {c.numero}</h1>
    <p>{c.commande === 'annulee' ? 'La réservation de cette commande a expiré.' : 'Cette commande se règle avec notre équipe.'} Écrivez-nous sur WhatsApp, nous vous répondons rapidement.</p>
    <a className="btn" href={whatsapp}>Écrire sur WhatsApp</a>
  </div>;
}
