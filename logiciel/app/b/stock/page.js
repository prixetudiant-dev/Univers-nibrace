import Link from 'next/link';
import { lire } from '../../../lib/base.mjs';
import { moi } from '../../../lib/session.mjs';
import { fcfa } from '../../../lib/outils.mjs';

export const metadata = { title: 'Stock' };
export default async function Page({ searchParams }) {
  const s = await moi();
  const { q = '', retires } = await searchParams;
  const filtre = q ? `&or=(nom.ilike.*${encodeURIComponent(q.replace(/[*,()]/g, ' '))}*,reference.ilike.*${encodeURIComponent(q.replace(/[*,()]/g, ' '))}*)` : '';
  const produits = await lire(s.jeton, `produits?select=id,nom,reference,categorie,prix_vente,stock,seuil_alerte,actif&actif=is.${retires ? 'false' : 'true'}${filtre}&order=nom&limit=500`);
  return <>
    <h1>Stock</h1>
    {s.gerant && <div className="boutons"><Link className="btn" href="/b/stock/nouveau">Ajouter un produit</Link></div>}
    <form className="recherche"><input name="q" type="search" defaultValue={q} placeholder="Rechercher un produit" aria-label="Rechercher un produit" /></form>
    {produits.length ? <div className="liste">{produits.map((p) => <Link key={p.id} href={`/b/stock/${p.id}`}>
      <span>{p.nom}<small>{fcfa(p.prix_vente)}{p.reference ? ` · ${p.reference}` : ''}</small></span>
      <span className={'badge ' + (p.stock <= 0 ? 'rouge' : p.stock <= p.seuil_alerte ? 'orange' : 'vert')}>{p.stock}</span>
    </Link>)}</div> : <p className="note">{q ? 'Aucun produit trouvé.' : 'Aucun produit pour le moment.'}</p>}
    <p><Link href={retires ? '/b/stock' : '/b/stock?retires=1'}>{retires ? 'Voir les produits en vente' : 'Voir les produits retirés'}</Link></p>
  </>;
}
