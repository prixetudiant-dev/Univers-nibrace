import FormAssistance from '../../components/FormAssistance';
import { assistanceDisponible } from '../../lib/supabase.mjs';

export const dynamic = 'force-dynamic';
// En test : page absente des menus et de Google. Retirer « robots » à l'ouverture du service.
export const metadata = { title: 'Nibrace Assistance', description: 'Dépannage informatique à distance, avec votre accord.', robots: { index: false } };

export default async function Page() {
  const dispo = await assistanceDisponible().catch(() => false);
  return <>
    <section className="heros"><div><div><h1>NIBRACE ASSISTANCE</h1><p>Votre assistance informatique, où que vous soyez.</p>
      <p className={'presence' + (dispo ? ' ok' : '')}>{dispo ? 'Un technicien est disponible' : 'Aucun technicien en ligne : laissez votre demande'}</p></div></div></section>
    <div className="page etroite">
      <ol className="etapes"><li>Décrivez votre problème.</li><li>Un technicien accepte votre demande.</li><li>Vous l’autorisez à se connecter, ou vous refusez.</li><li>Vous arrêtez quand vous voulez.</li></ol>
      <p>Service gratuit pour le moment, sur Windows et Mac.</p>
      <FormAssistance />
    </div>
  </>;
}
