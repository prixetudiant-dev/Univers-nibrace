import Link from 'next/link';
import { lire } from '../../../lib/base.mjs';
import { moi } from '../../../lib/session.mjs';
import { date, fcfa } from '../../../lib/outils.mjs';
import { Etat } from '../../../components/Etat';

export const metadata = { title: 'Factures et devis' };
const ONGLETS = [['facture', 'Factures'], ['devis', 'Devis']];
export default async function Page({ searchParams }) {
  const s = await moi();
  const { type = 'facture', q = '' } = await searchParams;
  const t = type === 'devis' ? 'devis' : 'facture';
  const propre = q.replace(/[*,()]/g, ' ').trim();
  const filtre = propre ? `&or=(numero.ilike.*${encodeURIComponent(propre)}*,client_nom.ilike.*${encodeURIComponent(propre)}*,client_telephone.ilike.*${encodeURIComponent(propre)}*)` : '';
  const docs = await lire(s.jeton, `documents?select=id,numero,client_nom,total,paye,statut,created_at,type&type=eq.${t}${filtre}&order=created_at.desc&limit=200`);
  return <>
    <h1>Factures et devis</h1>
    <div className="boutons">{ONGLETS.map(([k, v]) => <Link key={k} className={'btn petit ' + (k === t ? '' : 'clair')} href={`/b/documents?type=${k}`} aria-current={k === t ? 'page' : undefined}>{v}</Link>)}
      <Link className="btn petit vert" href={`/b/vendre${t === 'devis' ? '?type=devis' : ''}`}>+ Nouveau</Link></div>
    <form className="recherche"><input type="hidden" name="type" value={t} /><input name="q" type="search" defaultValue={q} placeholder="Numéro, client ou téléphone" aria-label="Rechercher" /></form>
    {docs.length ? <div className="liste">{docs.map((d) => <Link key={d.id} href={`/b/documents/${d.id}`}>
      <span>{d.numero} · {d.client_nom || 'Client de passage'}<small>{date(d.created_at)}</small></span>
      <span className="droite">{fcfa(d.total)}<br /><Etat d={d} /></span>
    </Link>)}</div> : <p className="note">Rien pour le moment.</p>}
  </>;
}
