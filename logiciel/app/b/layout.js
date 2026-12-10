import Link from 'next/link';
import Menu from '../../components/Menu';
import { moi } from '../../lib/session.mjs';
import { jours } from '../../lib/outils.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false } };

export default async function Layout({ children }) {
  const s = await moi();
  const reste = jours(s.fin);
  return <>
    <header className="tete">
      <Link href="/b" className="marque"><img src="/icone-192.png" alt="" width="30" height="30" /><span>UN Gestion<small>{s.boutique.nom}</small></span></Link>
      <span className="note" style={{ color: '#C9D6F2' }}>{s.membre.nom}</span>
    </header>
    <main>
      {!s.active ? <p className="bandeau rouge non-imprime">Abonnement terminé : vous pouvez consulter vos données mais plus en ajouter. {s.gerant ? <Link href="/b/abonnement">Renouveler</Link> : 'Prévenez votre gérant.'}</p>
        : reste <= 3 && <p className="bandeau non-imprime">{s.boutique.abonnement_fin ? 'Abonnement' : 'Essai gratuit'} : plus que {reste} jour{reste > 1 ? 's' : ''}. {s.gerant && <Link href="/b/abonnement">Payer l’abonnement</Link>}</p>}
      {children}
    </main>
    <Menu />
  </>;
}
