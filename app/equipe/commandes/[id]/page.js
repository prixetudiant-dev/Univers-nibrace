import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormAction from '../../../../components/FormAction';
import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire } from '../../../../lib/session.mjs';
import { estUuid, fcfa } from '../../../../lib/outils.mjs';
import { ETATS_COMMANDE, quand } from '../../../../lib/etats.mjs';
import { annuler, avancer, confirmer, sansRemise } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Commande', robots: { index: false } };
const REMISES = { non_demandee: 'Non demandée', demandee: 'À vérifier', validee: 'Accordée', refusee: 'Refusée' };
const PAIEMENT = { initie: 'Commencé', en_attente: 'En attente', reussi: 'Reçu (PayDunya)', echoue: 'Échoué', annule: 'Abandonné', expire: 'Expiré', rembourse: 'Remboursé' };
const SUITE = { payee: ['en_preparation', 'Commencer la préparation'], en_preparation: ['expediee', 'Partie en livraison'], expediee: ['livree', 'Marquer comme livrée'] };

export default async function Page({ params }) {
  const { jeton } = await exiger('commandes');
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const [c] = await lire(() => base(jeton, `orders?select=*,order_items(id,product_name,quantity,line_total_fcfa)&id=eq.${id}`));
  if (!c) notFound();
  const cache = <input type="hidden" name="id" value={id} />;
  const suite = SUITE[c.status];
  const remise = c.student_discount_status === 'demandee' && c.status === 'nouvelle';
  return <div className="page etroite">
    <Link href="/equipe/commandes">Retour aux commandes</Link>
    <h1>{c.order_number}</h1>
    <dl>
      <div><dt>État</dt><dd>{ETATS_COMMANDE[c.status]}</dd></div>
      <div><dt>Date</dt><dd>{quand(c.created_at)}</dd></div>
      {c.status === 'nouvelle' && c.reservation_expires_at && <div><dt>Réservée jusqu’au</dt><dd>{quand(c.reservation_expires_at)}</dd></div>}
      <div><dt>Client</dt><dd>{c.shipping_name}</dd></div>
      <div><dt>Téléphone</dt><dd>{c.shipping_phone}</dd></div>
      <div><dt>Adresse</dt><dd>{c.shipping_address}</dd></div>
      {c.payment_provider === 'paydunya' && <div><dt>Paiement en ligne</dt><dd>{PAIEMENT[c.payment_status] || 'Commencé'}</dd></div>}
      <div><dt>Remise étudiante</dt><dd>{REMISES[c.student_discount_status]}</dd></div>
      {c.order_items.map((i) => <div key={i.id}><dt>{i.quantity} × {i.product_name}</dt><dd>{fcfa(i.line_total_fcfa)}</dd></div>)}
      {c.discount_fcfa > 0 && <div><dt>Remise</dt><dd>−{fcfa(c.discount_fcfa)}</dd></div>}
      <div><dt>Total hors livraison</dt><dd>{fcfa(c.total_fcfa)}</dd></div>
      {c.internal_note && <div><dt>Note</dt><dd>{c.internal_note}</dd></div>}
    </dl>
    <p><a className="btn nuit" href={`https://wa.me/${c.shipping_phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${c.shipping_name}, ici Univers Nibrace, au sujet de votre commande ${c.order_number}.`)}`}>Écrire au client</a></p>
    {remise && <div className="conseil">
      <p>Le client demande la remise étudiante. Vérifiez sa <Link href="/equipe">carte</Link>, ou continuez au prix normal.</p>
      <FormAction key="remise" action={sansRemise} bouton="Continuer sans remise" classe="btn clair">{cache}</FormAction>
    </div>}
    {c.status === 'nouvelle' && !remise && <FormAction key="confirmer" action={confirmer} bouton="Confirmer la commande">{cache}</FormAction>}
    {suite && <FormAction key={suite[0]} action={avancer} bouton={suite[1]}>{cache}<input type="hidden" name="etape" value={suite[0]} /></FormAction>}
    {['nouvelle', 'en_attente_paiement', 'payee', 'en_preparation'].includes(c.status) && <details>
      <summary className="note">Annuler cette commande</summary>
      <FormAction key="annuler" action={annuler} bouton="Confirmer l’annulation" classe="btn rouge">{cache}
        <label>Motif<input name="motif" required maxLength={200} /></label></FormAction>
    </details>}
  </div>;
}
