import Link from 'next/link';
import { notFound } from 'next/navigation';
import Formulaire from '../../../../components/Formulaire';
import Imprimer from '../../../../components/Imprimer';
import { Etat } from '../../../../components/Etat';
import { annuler, convertir, reglement } from '../../actions';
import { lire } from '../../../../lib/base.mjs';
import { moi } from '../../../../lib/session.mjs';
import { date, estUuid, fcfa, heure } from '../../../../lib/outils.mjs';
import { MODES } from '../../../../lib/config.mjs';

export const metadata = { title: 'Document' };
const choixModes = <select name="mode" defaultValue="especes" aria-label="Moyen de paiement">{Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>;

export default async function Page({ params, searchParams }) {
  const s = await moi();
  const { id } = await params;
  const { nouveau } = await searchParams;
  if (!estUuid(id)) notFound();
  const [[d], lignes, regs] = await Promise.all([
    lire(s.jeton, `documents?select=*&id=eq.${id}`),
    lire(s.jeton, `lignes?select=id,designation,quantite,prix_unitaire,total&document_id=eq.${id}&order=id`),
    lire(s.jeton, `reglements?select=montant,mode,created_at&document_id=eq.${id}&order=created_at`),
  ]);
  if (!d) notFound();
  const b = s.boutique;
  const reste = d.total - d.paye;
  const cache = <input type="hidden" name="id" value={id} />;
  const titre = d.type === 'devis' ? 'Devis' : 'Facture';
  const tel = (d.client_telephone || '').replace(/\D/g, '');
  const wa = tel ? `https://wa.me/${tel.length === 9 ? '221' + tel : tel}?text=${encodeURIComponent(`Bonjour ${d.client_nom || ''}, voici votre ${titre.toLowerCase()} ${d.numero} de ${b.nom} : ${fcfa(d.total)}${d.type === 'facture' && reste > 0 ? `, reste à payer ${fcfa(reste)}` : ''}. Merci !`)}` : null;

  return <>
    <p className="non-imprime"><Link href={`/b/documents?type=${d.type}`}>Retour</Link></p>
    {nouveau && <p className="bandeau non-imprime" style={{ background: '#E3F5E9', color: '#14532D' }}>{titre} {d.numero} enregistré{d.type === 'facture' ? 'e' : ''}.</p>}
    <article className="doc">
      <div className="doc-tete">
        <div><h2>{b.nom}</h2><div className="note">{[b.adresse, b.telephone && `Tél. ${b.telephone}`, b.ninea && `NINEA ${b.ninea}`, b.rccm && `RCCM ${b.rccm}`].filter(Boolean).map((x) => <div key={x}>{x}</div>)}</div></div>
        <div style={{ textAlign: 'right' }}><h2>{titre} {d.numero}</h2><div>{date(d.created_at)}</div>{d.echeance && <div className="note">{d.type === 'devis' ? 'Valable jusqu’au' : 'À payer avant le'} {date(d.echeance)}</div>}<div className="non-imprime"><Etat d={d} /></div></div>
      </div>
      {(d.client_nom || d.client_telephone) && <p><strong>Client :</strong> {d.client_nom}{d.client_telephone ? ` · ${d.client_telephone}` : ''}</p>}
      <table>
        <thead><tr><th>Désignation</th><th className="n">Qté</th><th className="n">Prix</th><th className="n">Total</th></tr></thead>
        <tbody>{lignes.map((l) => <tr key={l.id}><td>{l.designation}</td><td className="n">{l.quantite}</td><td className="n">{fcfa(l.prix_unitaire)}</td><td className="n">{fcfa(l.total)}</td></tr>)}</tbody>
      </table>
      <dl className="sommes">
        {(d.remise > 0 || d.tva > 0) && <div><dt>Sous-total</dt><dd>{fcfa(d.sous_total)}</dd></div>}
        {d.remise > 0 && <div><dt>Remise</dt><dd>−{fcfa(d.remise)}</dd></div>}
        {d.tva > 0 && <div><dt>TVA {d.tva_pct} %</dt><dd>{fcfa(d.tva)}</dd></div>}
        <div><dt><strong>Total</strong></dt><dd>{fcfa(d.total)}</dd></div>
        {d.type === 'facture' && <><div><dt>Payé</dt><dd>{fcfa(d.paye)}</dd></div>{reste > 0 && <div><dt>Reste à payer</dt><dd>{fcfa(reste)}</dd></div>}</>}
      </dl>
      {d.note && <p className="pied">{d.note}</p>}
      {b.pied_facture && <p className="pied">{b.pied_facture}</p>}
    </article>

    <div className="boutons non-imprime"><Imprimer />{wa && <a className="btn clair" href={wa}>Envoyer sur WhatsApp</a>}</div>

    <div className="non-imprime">
      {d.type === 'facture' && d.statut === 'valide' && reste > 0 && <>
        <h2>Encaisser un paiement</h2>
        <Formulaire action={reglement} bouton="Noter le paiement" vider>{cache}
          <div className="deux"><label>Montant (F)<input name="montant" inputMode="numeric" required defaultValue={reste} /></label><label>Moyen{choixModes}</label></div>
        </Formulaire></>}
      {d.type === 'devis' && d.statut === 'valide' && <>
        <h2>Le client accepte ?</h2>
        <Formulaire action={convertir} bouton="Transformer en facture">{cache}
          <div className="deux"><label>Payé maintenant (F)<input name="paye" inputMode="numeric" defaultValue={d.total} /></label><label>Moyen{choixModes}</label></div>
          <p className="note" style={{ margin: 0 }}>Le stock sortira à ce moment-là.</p>
        </Formulaire></>}
      {regs.length > 0 && <><h2>Paiements reçus</h2><div className="liste">{regs.map((r, i) => <div key={i}><span>{MODES[r.mode]}<small>{heure(r.created_at)}</small></span><span className="droite">{fcfa(r.montant)}</span></div>)}</div></>}
      {s.gerant && d.statut === 'valide' && <details><summary className="note">Annuler ce document</summary>
        <Formulaire action={annuler} bouton="Confirmer l’annulation" classe="btn rouge" confirmer="Annuler ce document ? Les articles d’une facture reviennent en stock.">{cache}
          <label>Motif<input name="motif" required maxLength={200} /></label></Formulaire></details>}
    </div>
  </>;
}
