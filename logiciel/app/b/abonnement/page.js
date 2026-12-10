import Formulaire from '../../../components/Formulaire';
import { payer } from './actions';
import { lire } from '../../../lib/base.mjs';
import { verifierAbonnement } from '../../../lib/abonnement.mjs';
import { gerant } from '../../../lib/session.mjs';
import { PRIX_MENSUEL } from '../../../lib/config.mjs';
import { paiementEnLigne } from '../../../lib/paydunya.mjs';
import { date, fcfa, heure, jours } from '../../../lib/outils.mjs';
import { redirect } from 'next/navigation';

export const metadata = { title: 'Abonnement' };
const ETATS = { reussi: ['Payé', 'vert'], en_attente: ['En attente', 'orange'], echoue: ['Échoué', 'rouge'], annule: ['Abandonné', 'rouge'] };

export default async function Page({ searchParams }) {
  let s = await gerant();
  const { retour, annule } = await searchParams;
  let paiements = await lire(s.jeton, 'abonnements?select=jeton,montant,statut,created_at&order=created_at.desc&limit=24');
  // Retour de PayDunya : on relit les paiements en attente de CETTE boutique.
  const attente = paiements.filter((p) => p.statut === 'en_attente').slice(0, 3);
  if (retour && attente.length) {
    for (const p of attente) await verifierAbonnement(p.jeton).catch((e) => console.error('retour abonnement', e.message));
    redirect('/b/abonnement?verifie=1');
  }
  const reste = jours(s.fin);
  return <>
    <h1>Abonnement</h1>
    <div className="cartes">
      <div className={'carte' + (s.active ? '' : ' alerte')}><span>{s.boutique.abonnement_fin ? 'Abonnement' : 'Essai gratuit'}</span>
        <strong>{s.active ? `${reste} jour${reste > 1 ? 's' : ''}` : 'Terminé'}</strong><span>jusqu’au {date(s.fin)}</span></div>
      <div className="carte"><span>Prix</span><strong>{fcfa(PRIX_MENSUEL)}</strong><span>par mois</span></div>
    </div>
    {annule && <p className="bandeau">Paiement abandonné. Vous pouvez réessayer quand vous voulez.</p>}
    {paiementEnLigne() ? <Formulaire action={payer} bouton={`Payer 1 mois (${fcfa(PRIX_MENSUEL)})`} className="formulaire">
      <p style={{ margin: 0 }}>Wave, Orange Money, Free Money ou carte bancaire. Le mois s’ajoute à la fin de votre période actuelle : vous ne perdez aucun jour.</p>
    </Formulaire> : <p className="bandeau">Pour payer votre abonnement, écrivez-nous sur WhatsApp au <a href="https://wa.me/221785253932">78 525 39 32</a>.</p>}
    {attente.length > 0 && <p className="note">Un paiement est en cours de validation. <a href="/b/abonnement?retour=1">Vérifier maintenant</a></p>}
    {paiements.length > 0 && <><h2>Mes paiements</h2><div className="liste">{paiements.map((p) => <div key={p.jeton}>
      <span>{fcfa(p.montant)}<small>{heure(p.created_at)}</small></span><span className={'badge ' + ETATS[p.statut][1]}>{ETATS[p.statut][0]}</span></div>)}</div></>}
  </>;
}
