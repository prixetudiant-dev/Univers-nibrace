import Link from 'next/link';
import { redirect } from 'next/navigation';
import ActiverCode from '../../../components/ActiverCode';
import MenuEquipe from '../../../components/MenuEquipe';
import { codeActif, moi } from '../../../lib/supabase.mjs';
import { avecCode, jetonEquipe, lire, mesDroits, peut } from '../../../lib/session.mjs';
import { seDeconnecter } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sécurité', robots: { index: false } };

export default async function Page() {
  const jeton = await jetonEquipe();
  const ok = avecCode(jeton);
  if (!ok && codeActif(await lire(() => moi(jeton)))) redirect('/equipe/code');
  const droits = await mesDroits(jeton);
  return <div className="page etroite"><MenuEquipe droits={droits} ici="securite" /><h1>Sécurité</h1>
    {ok ? <><p role="status"><strong>Code de sécurité activé.</strong> Il sera demandé à chaque connexion.</p>
      {peut(droits, 'assistance') && <p><Link className="btn" href="/equipe/assistance">Ouvrir l’assistance</Link></p>}</>
      : <><p>L’assistance donne accès aux ordinateurs des clients. Pour l’utiliser, ajoutez un code de sécurité : même avec votre mot de passe, personne ne pourra entrer sans votre téléphone.</p><ActiverCode /></>}
    <form action={seDeconnecter} className="section"><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
