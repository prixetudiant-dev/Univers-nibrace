import Link from 'next/link';
import LogoAssistance from './LogoAssistance';

export default function BanniereAssistance() {
  return <section className="banniere" aria-labelledby="titre-assistance"><div>
    <div className="cadre"><LogoAssistance /></div>
    <div>
      <p className="badge"><span />Nouveau et gratuit</p>
      <h2 id="titre-assistance"><img src="/logo.png" alt="" width="46" height="44" />NIBRACE ASSISTANCE</h2>
      <p className="accroche">Un problème d’ordinateur ? On le règle à distance, sans vous déplacer.</p>
      <ul><li>Logiciels</li><li>PC lent</li><li>Imprimante</li><li>Windows et Mac</li></ul>
      <Link className="btn brillant" href="/assistance">Réparer mon ordinateur</Link>
      <p className="sur">Seulement avec votre accord. Vous arrêtez quand vous voulez.</p>
    </div>
  </div></section>;
}
