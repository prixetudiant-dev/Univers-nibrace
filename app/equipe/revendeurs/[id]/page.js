import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormAction from '../../../../components/FormAction';
import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire } from '../../../../lib/session.mjs';
import { estUuid, fcfa } from '../../../../lib/outils.mjs';
import { ETATS_COMMANDE, quand } from '../../../../lib/etats.mjs';
import { COMMISSIONS, MOYENS, RETRAITS, STATUTS } from '../../../../lib/revendeurs.mjs';
import { ajuster, changerTaux, decider, motDePasse, traiterRetrait, verifierVente } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Revendeur' };
const ACTIONS = { revendeur_actif: 'Compte activé', revendeur_refuse: 'Demande refusée', revendeur_suspendu: 'Compte suspendu', revendeur_taux: 'Taux changé', commission_modifiee: 'Commission modifiée', vente_acceptee: 'Vente acceptée après vérification',
  vente_refusee: 'Vente refusée après vérification', retrait_approuve: 'Retrait approuvé', retrait_paye: 'Retrait payé', retrait_refuse: 'Retrait refusé' };
const Cache = ({ id, ...r }) => <><input type="hidden" name="id" value={id} />{Object.entries(r).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;
const Motif = () => <label>Motif<input name="motif" required maxLength={200} autoComplete="off" /></label>;
const detail = (a) => [a.before?.montant !== undefined && `${fcfa(a.before.montant)} → ${fcfa(a.after.montant)}`, a.action === 'revendeur_taux' && `${a.before?.taux ?? 'standard'} → ${a.after?.taux ?? 'standard'}`, a.after?.reference, a.after?.motif].filter(Boolean).join(' · ');

export default async function Page({ params }) {
  const { jeton } = await exiger('revendeurs');
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const [tous, ventes, retraits, messages] = await lire(() => Promise.all([base(jeton, 'rpc/resellers_list', 'POST', {}),
    base(jeton, `reseller_commissions?select=*,orders(id,order_number,status,total_fcfa,paid_at,shipping_name,shipping_phone)&reseller_id=eq.${id}&order=cree_at.desc&limit=200`),
    base(jeton, `reseller_withdrawals?select=*&reseller_id=eq.${id}&order=cree_at.desc&limit=100`), base(jeton, `reseller_messages?select=*&reseller_id=eq.${id}&order=cree_at.desc,id.desc&limit=5`)]));
  const r = tous.find((x) => x.id === id);
  if (!r) notFound();
  const suivis = [id, ...ventes.slice(0, 80).map((v) => v.id), ...retraits.slice(0, 40).map((w) => w.id)];
  const journal = await lire(() => base(jeton, `audit_logs?select=id,action,before,after,created_at&entity=eq.revendeurs&entity_id=in.(${suivis.join(',')})&order=created_at.desc&limit=30`));
  const wa = (t) => `https://wa.me/${r.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
  return <div className="page etroite">
    <Link href="/equipe/revendeurs">Retour aux revendeurs</Link>
    <h1>{r.nom}</h1>
    <dl>
      <div><dt>Statut</dt><dd>{STATUTS[r.statut]}{r.motif && <><br /><small>{r.motif}</small></>}</dd></div>
      <div><dt>Code</dt><dd>{r.code}</dd></div>
      <div><dt>WhatsApp</dt><dd>{r.whatsapp}</dd></div>
      <div><dt>E-mail</dt><dd>{r.email}</dd></div>
      <div><dt>Ville et quartier</dt><dd>{r.ville}, {r.quartier}</dd></div>
      <div><dt>Inscrit le</dt><dd>{quand(r.cree_at)}</dd></div>
      <div><dt>Commission</dt><dd>{r.taux === null ? 'Taux standard' : `${String(r.taux).replace('.', ',')} % (taux personnel)`}</dd></div>
    </dl>
    <p><a className="btn whatsapp" href={wa(`Bonjour ${r.nom}, ici Univers Nibrace. `)}>Écrire sur WhatsApp</a></p>
    {r.statut === 'en_attente' && <div className="conseil"><p>Nouvelle demande. Vérifiez la personne sur WhatsApp avant d’accepter.</p>
      <FormAction key="accepter" action={decider} bouton="Accepter"><Cache id={id} statut="actif" /></FormAction>
      <details><summary>Refuser la demande</summary><FormAction key="refuser" action={decider} bouton="Refuser" classe="btn rouge"><Cache id={id} statut="refuse" /><Motif /></FormAction></details></div>}
    {['suspendu', 'refuse'].includes(r.statut) && <FormAction key="reactiver" action={decider} bouton={r.statut === 'suspendu' ? 'Réactiver le compte' : 'Accepter finalement'}><Cache id={id} statut="actif" /></FormAction>}

    <section className="section"><h2>Résultats</h2><div className="chiffres">
      <div className="chiffre"><b>{fcfa(r.ca)}</b><span>Ventes confirmées apportées</span></div>
      <div className="chiffre"><b>{fcfa(r.ca - ventes.filter((v) => ['validee', 'disponible'].includes(v.statut)).reduce((s, v) => s + v.montant_fcfa, 0))}</b><span>Reste pour vous après commission</span></div>
      <div className="chiffre"><b>{r.clients}</b><span>Clients apportés</span></div>
      <div className="chiffre"><b>{r.commandes}</b><span>Commandes ({r.commandes_validees} validées)</span></div>
      <div className="chiffre"><b>{fcfa(r.disponible)}</b><span>Solde disponible</span></div>
      <div className="chiffre"><b>{fcfa(r.attente)}</b><span>Commissions en attente</span></div>
      <div className="chiffre"><b>{fcfa(r.paye)}</b><span>Déjà payé</span></div>
    </div></section>

    <section className="section" id="retraits"><h2>Retraits</h2>{retraits.length === 0 && <p>Aucune demande.</p>}
      {retraits.map((w) => <div className="conseil" key={w.id}><dl>
        <div><dt>{fcfa(w.montant_fcfa)}</dt><dd>{RETRAITS[w.statut]}</dd></div>
        <div><dt>{MOYENS[w.moyen]}</dt><dd>{w.beneficiaire}<br />{w.coordonnees}</dd></div>
        <div><dt>Demandé le</dt><dd>{quand(w.cree_at)}</dd></div>
        {w.reference && <div><dt>Référence</dt><dd>{w.reference}</dd></div>}{w.motif && <div><dt>Motif</dt><dd>{w.motif}</dd></div>}</dl>
        {w.statut === 'en_attente' && <FormAction key="approuver" action={traiterRetrait} bouton="Approuver"><Cache id={w.id} statut="approuve" /></FormAction>}
        {w.statut === 'approuve' && <><p className="note">Envoyez l’argent vous-même, puis notez la référence ici.</p><FormAction key="payer" action={traiterRetrait} bouton="Marquer comme payé"><Cache id={w.id} statut="paye" /><label>Référence du paiement<input name="reference" required maxLength={80} autoComplete="off" /></label></FormAction></>}
        {['en_attente', 'approuve'].includes(w.statut) && <details><summary>Refuser</summary><FormAction key="refus" action={traiterRetrait} bouton="Refuser le retrait" classe="btn rouge"><Cache id={w.id} statut="refuse" /><Motif /></FormAction></details>}
      </div>)}</section>

    <section className="section" id="ventes"><h2>Ventes attribuées</h2>{ventes.length === 0 && <p>Aucune vente.</p>}
      {ventes.map((v) => <div className="conseil" key={v.id}><dl>
        <div><dt><Link prefetch={false} href={'/equipe/commandes/' + v.orders.id}>{v.orders.order_number}</Link></dt><dd>{ETATS_COMMANDE[v.orders.status]}{v.orders.paid_at && ', payée'}</dd></div>
        <div><dt>Client</dt><dd>{v.orders.shipping_name}<br />{v.orders.shipping_phone}</dd></div>
        <div><dt>Total</dt><dd>{fcfa(v.orders.total_fcfa)}</dd></div>
        <div><dt>Commission{v.base_fcfa > 0 && !v.ajuste && ` (${String(v.taux).replace('.', ',')} % de ${fcfa(v.base_fcfa)})`}</dt><dd>{v.eligible_fcfa > 0 ? `${fcfa(v.montant_fcfa)} · ${COMMISSIONS[v.statut]}${v.ajuste ? ' · modifiée' : ''}` : 'Aucune (pas d’ordinateur)'}</dd></div></dl>
        {v.suspect && <p className="erreur">Alerte : {v.suspect}.{v.controle && (v.controle === 'ok' ? ' Vente acceptée.' : ' Vente refusée.')}</p>}
        {v.suspect && !v.controle && v.statut !== 'annulee' && <div className="boutons"><FormAction key="ok" action={verifierVente} bouton="Vente correcte"><Cache id={v.id} accord="oui" /></FormAction><FormAction key="non" action={verifierVente} bouton="Refuser la commission" classe="btn contour"><Cache id={v.id} accord="non" /></FormAction></div>}
        {v.statut !== 'annulee' && v.eligible_fcfa > 0 && <details><summary>Modifier la commission</summary><FormAction key="ajuster" action={ajuster} bouton="Modifier" classe="btn clair"><Cache id={v.id} /><label>Nouveau montant (FCFA)<input name="montant" inputMode="numeric" required defaultValue={v.montant_fcfa} /></label><Motif /></FormAction></details>}
      </div>)}</section>

    <section className="section"><h2>Prévenir sur WhatsApp</h2><p className="note">Ces messages sont déjà dans son espace. Touchez « Envoyer » pour les lui écrire aussi sur WhatsApp.</p>
      {messages.map((m) => <div className="ligne" key={m.id}><div><strong>{m.titre}</strong><br />{m.message}</div><a className="btn clair" href={wa(`Bonjour ${r.nom}, ici Univers Nibrace. ${m.message}`)}>Envoyer</a></div>)}</section>

    <section className="section"><h2>Gérer le compte</h2>
      {r.statut === 'actif' && <details><summary>Suspendre le compte</summary><FormAction key="suspendre" action={decider} bouton="Suspendre" classe="btn rouge"><Cache id={id} statut="suspendu" /><Motif /></FormAction></details>}
      <details><summary>Changer son taux de commission</summary><FormAction key="taux" action={changerTaux} bouton="Changer le taux"><Cache id={id} /><label>Taux en % (vide : taux standard)<input name="taux" inputMode="decimal" maxLength={5} defaultValue={r.taux ?? ''} /></label><Motif /><p className="note">S’applique aux prochaines commandes.</p></FormAction></details>
      <details><summary>Mot de passe oublié</summary><FormAction key="mdp" action={motDePasse} bouton="Créer un mot de passe provisoire" classe="btn clair"><Cache id={id} /></FormAction></details></section>
    <section className="section"><h2>Historique</h2>{journal.length === 0 ? <p>Rien pour l’instant.</p> : <dl>{journal.map((a) => <div key={a.id}><dt>{quand(a.created_at)}</dt><dd>{ACTIONS[a.action] || a.action}{detail(a) && <><br /><small>{detail(a)}</small></>}</dd></div>)}</dl>}</section>
  </div>;
}
