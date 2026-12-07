import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { carte, photoCarte } from '../../../../lib/supabase.mjs';
import { jetonEquipe } from '../../../../lib/session.mjs';
import { estUuid } from '../../../../lib/outils.mjs';
import Decision from './Decision';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vérifier une carte', robots: { index: false } };

export default async function Page({ params }) {
  const jeton = await jetonEquipe();
  const { id } = await params;
  if (!estUuid(id)) notFound();
  let c, photo = null;
  try { c = await carte(jeton, id); } catch (e) { if (e.statut === 401) redirect('/equipe/connexion'); throw e; }
  if (!c) notFound();
  try { photo = await photoCarte(jeton, c.file_path); } catch (e) { console.error('photo', e.message); }
  return <div className="page etroite">
    <Link href="/equipe">Retour à la liste</Link>
    <h1>{c.customers?.full_name || 'Client'}</h1>
    <p>{c.school}</p>
    {photo ? <a href={photo} target="_blank" rel="noreferrer"><img className="carte" src={photo} alt="Carte d’étudiant envoyée" /></a> : <p className="erreur">La photo ne s’affiche pas. Ne validez pas cette carte.</p>}
    {c.status === 'en_attente' ? <Decision id={c.id} photo={!!photo} />
      : <p>{c.status === 'validee' ? `Validée jusqu’au ${new Date(c.valid_until).toLocaleDateString('fr-FR', { timeZone: 'UTC' })}.` : c.status === 'refusee' ? `Refusée : ${c.rejection_reason}.` : 'Annulée.'}</p>}
  </div>;
}
