import Link from 'next/link';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire } from '../../../lib/session.mjs';
import { fcfa, prix } from '../../../lib/outils.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Produits', robots: { index: false } };

export default async function Page() {
  const { jeton, droits } = await exiger('catalogue');
  const liste = await lire(() => base(jeton, 'products?select=id,name,price_fcfa,promo_price_fcfa,status,available_quantity&order=name'));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="produits" /><h1>Produits</h1>
    <p><Link className="btn" href="/equipe/produits/nouveau">Ajouter un produit</Link></p>
    {liste.map((p) => <Link prefetch={false} className="ligne" key={p.id} href={'/equipe/produits/' + p.id}>
      <span><strong>{p.name}</strong><br />{prix(p) ? fcfa(prix(p)) : 'Prix à indiquer'}</span>
      <span>{p.status === 'publie' ? 'En ligne' : 'Masqué'}<br /><small>{p.available_quantity} dispo.</small></span></Link>)}
  </div>;
}
