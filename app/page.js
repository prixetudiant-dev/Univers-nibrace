import Link from 'next/link';
import Fiche, { attribut } from '../components/Fiche';
import BanniereAssistance from '../components/BanniereAssistance';
import Filtres from '../components/Filtres';
import Photo, { photos } from '../components/Photo';
import { fcfa, prix } from '../lib/outils.mjs';
import { produits } from '../lib/supabase.mjs';
import { SITE, CATEGORIE_IMPRIMANTES, CATEGORIE_TELEPHONES, RESEAUX, WHATSAPP, PAIEMENTS, MAPS, GEO } from '../lib/config.mjs';
import { ordi, tablette } from '../lib/pages.mjs';
import { NINEA, RC } from '../lib/proforma.mjs';

export const dynamic = 'force-dynamic';

// Informations de la boutique lues par Google.
const BOUTIQUE = {
  '@context': 'https://schema.org', '@type': 'ComputerStore', '@id': SITE + '/#boutique', name: 'Univers Nibrace', url: SITE, taxID: NINEA, identifier: { '@type': 'PropertyValue', propertyID: 'RC', value: RC },
  logo: SITE + '/logo.png', image: SITE + '/partage.jpg', telephone: '+' + WHATSAPP,
  address: { '@type': 'PostalAddress', streetAddress: 'Médina, rue 37 angle Blaise Diagne', addressLocality: 'Dakar', addressCountry: 'SN' },
  hasMap: MAPS, geo: { '@type': 'GeoCoordinates', ...GEO },
  openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '09:00', closes: '20:00' }], currenciesAccepted: 'XOF', paymentAccepted: PAIEMENTS, sameAs: RESEAUX.map(([, u]) => u),
};

// Engagements affichés sous le titre : titre, texte, icône, couleur.
const ATOUTS = [
  ['Garantie 6 mois', 'Sur tous nos ordinateurs', <><path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6z" /><path d="M9 12l2 2 4-4" /></>, 'bleu'],
  ['−10 % étudiant', 'Sur les ordinateurs, carte vérifiée', <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" /></>, 'corail'],
  ['Paiement facile', 'Livraison, Wave, Orange Money, espèces', <><rect x="3" y="6" width="18" height="13" rx="3" /><path d="M3 10h18M7 15h3" /></>, 'vert'],
  ['Boutique à la Médina', 'Lun.–sam., 9 h–20 h · Itinéraire', <><path d="M12 21s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>, 'nuit'],
];

export default async function Accueil() {
  let liste = null;
  try { liste = await produits(); } catch (e) { console.error('produits', e.message); }
  // Les ordinateurs d'abord, puis les tablettes, les téléphones et les accessoires.
  const rang = (p) => (ordi(p) ? 0 : tablette(p) ? 1 : p.category_id === CATEGORIE_TELEPHONES ? 2 : 3);
  const tries = [...(liste || [])].sort((a, b) => rang(a) - rang(b));
  // Vitrine : un ordinateur disponible par marque.
  const vitrine = [...new Map(tries.filter((p) => ordi(p) && p.available_quantity > 0 && photos(p).length).map((p) => [p.brand, p])).values()].slice(0, 4);
  const fiches = tries.map((p) => ({
    id: p.id, vue: <Fiche p={p} />,
    onglet: ordi(p) ? 'Ordinateurs' : tablette(p) ? 'Tablettes' : p.category_id === CATEGORIE_TELEPHONES ? 'Téléphones' : p.category_id === CATEGORIE_IMPRIMANTES ? 'Imprimantes' : 'Accessoires',
    etiquettes: ordi(p) ? [p.brand, /tactile/i.test(attribut(p, 'Écran') || '') && 'Tactile'].filter(Boolean) : [],
  }));
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(BOUTIQUE).replace(/</g, '\\u003c') }} />
    <section className="heros"><div><div>
      <h1>Prix étudiant, la qualité au meilleur prix</h1>
      <p>Ordinateurs portables garantis, à la Médina, Dakar. −10 % avec votre carte d’étudiant.</p>
      <div className="boutons"><a className="btn blanc" href="#ordinateurs">Voir les ordinateurs</a><Link className="btn" href="/ordinateurs/iphone-dakar">Voir les iPhone</Link><Link className="btn" href="/conseil">Quel ordinateur pour mon métier ?</Link><Link className="btn" href="/assistance">Dépannage à distance</Link></div>
    </div>
    {vitrine.length > 1 && <div className="vitrine">{vitrine.map((p) => <Link key={p.id} className="tuile" href={'/produit/' + p.slug}><Photo p={p} className="image" /><span>{p.name}</span><strong>{fcfa(prix(p))}</strong></Link>)}</div>}
    </div></section>
    <section className="atouts" aria-label="Nos engagements"><ul>
      {ATOUTS.map(([titre, texte, icone, couleur]) => <li key={titre} className={couleur}>
        {(() => { const c = <><svg viewBox="0 0 24 24" aria-hidden="true">{icone}</svg><div><strong>{titre}</strong><span>{texte}</span></div></>;
          return couleur === 'nuit' ? <a className="atout-lien" href={MAPS} target="_blank" rel="noreferrer">{c}</a> : c; })()}
      </li>)}
    </ul></section>
    <section id="ordinateurs" className="page">
      <h2>Nos produits</h2>
      <p className="sous-titre">Prix en FCFA, prix étudiant affiché sur les ordinateurs.</p>
      {liste === null ? <p>Le catalogue ne s’affiche pas pour le moment. Écrivez-nous sur WhatsApp.</p>
        : fiches.length ? <Filtres fiches={fiches} />
          : <p>Le catalogue arrive bientôt. Écrivez-nous sur WhatsApp pour connaître les modèles disponibles.</p>}
    </section>
    <BanniereAssistance />
    <section className="offre"><div>
      <h2>Étudiant ? −10 %</h2>
      <ol>
        <li>Choisissez votre ordinateur et commandez.</li>
        <li><Link href="/etudiant">Envoyez votre carte d’étudiant.</Link></li>
        <li>Notre équipe la vérifie et applique la remise avant le paiement.</li>
      </ol>
    </div></section>
  </>;
}
