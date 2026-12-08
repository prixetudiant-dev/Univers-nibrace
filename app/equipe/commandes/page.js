import Link from 'next/link';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire } from '../../../lib/session.mjs';
import { fcfa } from '../../../lib/outils.mjs';
import { ETATS_COMMANDE, quand } from '../../../lib/etats.mjs';
import { seDeconnecter } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Commandes', robots: { index: false } };
const VUES = { nouvelles: ['Nouvelles', 'nouvelle,en_attente_paiement'], encours: ['En cours', 'payee,en_preparation,expediee'], finies: ['Terminées', 'livree,annulee,remboursee'] };

export default async function Page({ searchParams }) {
  const { jeton, droits } = await exiger('commandes');
  const demande = (await searchParams).vue;
  const vue = Object.hasOwn(VUES, String(demande)) ? demande : 'nouvelles';
  const liste = await lire(() => base(jeton, `orders?select=id,order_number,status,total_fcfa,created_at,shipping_name,student_discount_status&status=in.(${VUES[vue][1]})&order=created_at.desc&limit=100`));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="commandes" /><h1>Commandes</h1>
    <nav className="filtres" aria-label="Commandes">
      {Object.entries(VUES).map(([k, [t]]) => <Link key={k} prefetch={false} href={'/equipe/commandes?vue=' + k} aria-current={k === vue ? 'page' : undefined}>{t}</Link>)}
    </nav>
    {liste.length === 0 && <p>Aucune commande ici.</p>}
    {liste.map((c) => <Link prefetch={false} className="ligne" key={c.id} href={'/equipe/commandes/' + c.id}>
      <span><strong>{c.shipping_name}</strong><br />{c.order_number}<br /><small>{quand(c.created_at)}{c.student_discount_status === 'demandee' && ' · Remise demandée'}</small></span>
      <span><strong>{fcfa(c.total_fcfa)}</strong><br />{ETATS_COMMANDE[c.status]}</span></Link>)}
    <form action={seDeconnecter}><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
