import Link from 'next/link';
import Installer from '../../../components/Installer';
import { deconnexion } from '../../actions-compte';
import { moi } from '../../../lib/session.mjs';
import { date } from '../../../lib/outils.mjs';

export const metadata = { title: 'Plus' };
export default async function Page() {
  const s = await moi();
  const liens = [['/b/dettes', 'Dettes clients'], ['/b/documents?type=devis', 'Devis'],
    ...(s.gerant ? [['/b/equipe', 'Mes vendeurs'], ['/b/boutique', 'Ma boutique (en-tête des factures)'], ['/b/abonnement', 'Abonnement']] : []),
    ['/b/compte', 'Mon mot de passe']];
  return <>
    <h1>Plus</h1>
    <div className="liste">{liens.map(([h, t]) => <Link key={h} href={h}>{t}<span aria-hidden="true">›</span></Link>)}</div>
    <p className="note">{s.boutique.abonnement_fin ? 'Abonnement' : 'Essai gratuit'} jusqu’au {date(s.fin)}. Connecté : {s.email} ({s.gerant ? 'gérant' : 'vendeur'}).</p>
    <Installer />
    <form action={deconnexion}><button className="btn clair" style={{ marginTop: 14 }}>Se déconnecter</button></form>
    <p className="note">Aide : WhatsApp <a href="https://wa.me/221785253932">78 525 39 32</a></p>
  </>;
}
