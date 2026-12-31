import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormAction from '../../../../components/FormAction';
import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../../lib/session.mjs';
import { estUuid, fcfa } from '../../../../lib/outils.mjs';
import { ETATS_COMMANDE, quand } from '../../../../lib/etats.mjs';
import { COMMISSIONS } from '../../../../lib/revendeurs.mjs';
import { annuler, avancer, confirmer, paiementRecu, rembourser, sansRemise } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Commande', robots: { index: false } };
const REMISES = { non_demandee: 'Non demandée', demandee: 'À vérifier', validee: 'Accordée', refusee: 'Refusée' };
const PAYE_PAR = { especes: 'espèces', wave: 'Wave', orange_money: 'Orange Money', virement: 'virement', paydunya: 'PayDunya' };
const SUITE = { payee: ['en_preparation', 'Commencer la préparation'], en_preparation: ['expediee', 'Partie en livraison'], expediee: ['livree', 'Marquer comme livrée'] };

// Message WhatsApp déjà écrit, selon l'état de la commande.
function messageClient(c) {
  const debut = `Bonjour ${c.shipping_name}, ici Univers Nibrace. `;
  if (c.status === 'livree' && c.paid_at) return debut + `Votre commande ${c.order_number} est livrée et payée (${fcfa(c.total_fcfa)}). Merci pour votre confiance !`;
  if (c.status === 'livree') return debut + `Votre commande ${c.order_number} est livrée. Merci pour votre confiance !`;
  if (c.paid_at && ['payee', 'en_preparation', 'expediee'].includes(c.status)) return debut + `Nous avons bien reçu le paiement de votre commande ${c.order_number} (${fcfa(c.total_fcfa)}). Merci !`;
  return debut + `C’est au sujet de votre commande ${c.order_number}.`;
}

export default async function Page({ params }) {
  const { jeton, droits } = await exiger('commandes');
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const [c] = await lire(() => base(jeton, `orders?select=*,order_items(id,product_name,quantity,line_total_fcfa)&id=eq.${id}`));
  if (!c) notFound();
  const [r] = peut(droits, 'revendeurs') ? await lire(() => base(jeton, `reseller_commissions?select=montant_fcfa,statut,suspect,controle,resellers(id,nom,code)&order_id=eq.${id}`)) : [];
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
      <div><dt>Remise étudiante</dt><dd>{REMISES[c.student_discount_status]}</dd></div>
      {c.order_items.map((i) => <div key={i.id}><dt>{i.quantity} × {i.product_name}</dt><dd>{fcfa(i.line_total_fcfa)}</dd></div>)}
      {c.discount_fcfa > 0 && <div><dt>Remise</dt><dd>−{fcfa(c.discount_fcfa)}</dd></div>}
      <div><dt>Total hors livraison</dt><dd>{fcfa(c.total_fcfa)}</dd></div>
      <div><dt>Paiement</dt><dd>{c.paid_at ? `Reçu le ${quand(c.paid_at)}${PAYE_PAR[c.payment_provider] ? ' par ' + PAYE_PAR[c.payment_provider] : ''}` : 'Pas encore reçu'}</dd></div>
      {r && <div><dt>Revendeur</dt><dd><Link href={'/equipe/revendeurs/' + r.resellers.id} prefetch={false}>{r.resellers.nom} ({r.resellers.code})</Link><br />Commission {fcfa(r.montant_fcfa)} · {COMMISSIONS[r.statut]}{r.suspect && !r.controle && ' · à vérifier'}</dd></div>}
      {c.internal_note && <div><dt>Note</dt><dd>{c.internal_note}</dd></div>}
    </dl>
    <p><a className="btn nuit" href={`https://wa.me/${c.shipping_phone.replace(/\D/g, '')}?text=${encodeURIComponent(messageClient(c))}`}>Écrire au client</a></p>
    {remise && <div className="conseil">
      <p>Le client demande la remise étudiante. Vérifiez sa <Link href="/equipe">carte</Link>, ou continuez au prix normal.</p>
      <FormAction key="remise" action={sansRemise} bouton="Continuer sans remise" classe="btn clair">{cache}</FormAction>
    </div>}
    {c.status === 'nouvelle' && !remise && <FormAction key="confirmer" action={confirmer} bouton="Confirmer la commande">{cache}</FormAction>}
    {suite && <FormAction key={suite[0]} action={avancer} bouton={suite[1]}>{cache}<input type="hidden" name="etape" value={suite[0]} /></FormAction>}
    {!c.paid_at && ['en_preparation', 'expediee', 'livree'].includes(c.status) && <div className="section"><FormAction key="paiement" action={paiementRecu} bouton="Paiement complet reçu" classe="btn nuit">{cache}
      <label>Payé par<select name="moyen" required defaultValue=""><option value="">Choisir…</option><option value="especes">Espèces</option><option value="wave">Wave</option><option value="orange_money">Orange Money</option><option value="virement">Virement</option></select></label></FormAction></div>}
    {['expediee', 'livree'].includes(c.status) && <details>
      <summary className="note">Retour ou remboursement</summary>
      <FormAction key="rembourser" action={rembourser} bouton="Enregistrer le retour" classe="btn rouge">{cache}
        <label>Motif<input name="motif" required maxLength={200} /></label>
        <label className="case"><input type="checkbox" name="stock" defaultChecked />Remettre les articles en stock</label>
        <p className="note">La commande passe en « Remboursée » et la commission du revendeur est annulée. L’argent est à rendre par vous-même.</p></FormAction>
    </details>}
    {['nouvelle', 'en_attente_paiement', 'payee', 'en_preparation'].includes(c.status) && <details>
      <summary className="note">Annuler cette commande</summary>
      <FormAction key="annuler" action={annuler} bouton="Confirmer l’annulation" classe="btn rouge">{cache}
        <label>Motif<input name="motif" required maxLength={200} /></label></FormAction>
    </details>}
  </div>;
}
