import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cartes } from '../../lib/supabase.mjs';
import { jetonEquipe, mesDroits, peut } from '../../lib/session.mjs';
import { accueil } from '../../lib/equipe.mjs';
import MenuEquipe from '../../components/MenuEquipe';
import { seDeconnecter } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cartes étudiantes', robots: { index: false } };
const ETATS = { en_attente: 'Vérifier', validee: 'Validée', refusee: 'Refusée', annulee: 'Annulée' };

export default async function Page({ searchParams }) {
  const jeton = await jetonEquipe();
  const droits = await mesDroits(jeton);
  if (!peut(droits, 'cartes_etudiant')) redirect(accueil(droits));
  const traitees = (await searchParams).vue === 'traitees';
  let liste;
  try { liste = await cartes(jeton); } catch (e) { if (e.statut === 401) redirect('/equipe/connexion'); throw e; }
  const attente = liste.filter((c) => c.status === 'en_attente').reverse();
  const faites = liste.filter((c) => c.status !== 'en_attente');
  const vues = traitees ? faites : attente;
  return <div className="page etroite"><MenuEquipe droits={droits} ici="cartes" /><h1>Cartes étudiantes</h1>
    <nav className="filtres" aria-label="Cartes">
      <Link href="/equipe" aria-current={traitees ? undefined : 'page'}>En attente ({attente.length})</Link>
      <Link href="/equipe?vue=traitees" aria-current={traitees ? 'page' : undefined}>Traitées ({faites.length})</Link>
    </nav>
    {vues.length === 0 && <p>Aucune carte ici.</p>}
    {vues.map((c) => <Link prefetch={false} className="ligne" key={c.id} href={'/equipe/carte/' + c.id}>
      <span><strong>{c.customers?.full_name || 'Client'}</strong><br />{c.school}</span><span>{ETATS[c.status]}</span></Link>)}
    <form action={seDeconnecter}><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
