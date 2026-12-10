import Link from 'next/link';
import { rpc } from '../../lib/base.mjs';
import { moi } from '../../lib/session.mjs';
import { fcfa } from '../../lib/outils.mjs';

export const metadata = { title: 'Accueil' };
export default async function Page() {
  const s = await moi();
  const t = await rpc(s.jeton, 'tableau');
  return <>
    <h1>Aujourd’hui</h1>
    <div className="cartes">
      <div className="carte"><span>Ventes du jour</span><strong>{fcfa(t.ventes_jour)}</strong><span>{t.nb_ventes_jour} facture{t.nb_ventes_jour > 1 ? 's' : ''}</span></div>
      <div className="carte"><span>Encaissé aujourd’hui</span><strong>{fcfa(t.encaisse_jour)}</strong></div>
      <Link href="/b/dettes" className={'carte' + (t.dettes > 0 ? ' alerte' : '')} style={{ textDecoration: 'none', color: 'inherit' }}><span>Dettes clients</span><strong>{fcfa(t.dettes)}</strong><span>{t.nb_dettes} client{t.nb_dettes > 1 ? 's' : ''}</span></Link>
      <Link href="/b/documents?type=devis" className="carte" style={{ textDecoration: 'none', color: 'inherit' }}><span>Devis en attente</span><strong>{t.devis_ouverts}</strong></Link>
    </div>
    {s.gerant && <>
      <h2>Ce mois-ci</h2>
      <div className="cartes">
        <div className="carte"><span>Ventes</span><strong>{fcfa(t.ventes_mois)}</strong></div>
        <div className="carte"><span>Bénéfice</span><strong>{fcfa(t.benefice_mois)}</strong></div>
        <div className="carte"><span>Valeur du stock (achat)</span><strong>{fcfa(t.valeur_stock)}</strong></div>
      </div>
    </>}
    <div className="boutons"><Link className="btn" href="/b/vendre">Nouvelle vente</Link><Link className="btn clair" href="/b/vendre?type=devis">Nouveau devis</Link></div>
    <h2>Stock bas</h2>
    {t.stock_bas.length ? <div className="liste">{t.stock_bas.map((p) => <Link key={p.id} href={`/b/stock/${p.id}`}>{p.nom}<span className={'badge ' + (p.stock <= 0 ? 'rouge' : 'orange')}>{p.stock <= 0 ? 'Épuisé' : `${p.stock} restant${p.stock > 1 ? 's' : ''}`}</span></Link>)}</div>
      : <p className="note">{t.nb_produits ? 'Aucun produit en alerte.' : <>Ajoutez vos produits pour commencer : <Link href="/b/stock/nouveau">ajouter un produit</Link>.</>}</p>}
  </>;
}
