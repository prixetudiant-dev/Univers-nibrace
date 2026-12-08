import Link from 'next/link';
import Fiche, { attribut } from '../components/Fiche';
import Filtres from '../components/Filtres';
import { produits } from '../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

export default async function Accueil() {
  let liste = null;
  try { liste = await produits(); } catch (e) { console.error('produits', e.message); }
  const fiches = (liste || []).map((p) => ({
    id: p.id, vue: <Fiche p={p} />,
    etiquettes: [p.brand, /tactile/i.test(attribut(p, 'Écran') || '') && 'Tactile', !p.processor && 'Accessoires'].filter(Boolean),
  }));
  return <>
    <section className="heros"><div>
      <h1>Prix étudiant, la qualité au meilleur prix</h1>
      <p>Ordinateurs portables garantis, à la Médina, Dakar. −10 % avec votre carte d’étudiant.</p>
      <div className="boutons"><a className="btn blanc" href="#ordinateurs">Voir les ordinateurs</a><Link className="btn" href="/conseil">Quel ordinateur pour mon métier ?</Link></div>
    </div></section>
    <section id="ordinateurs" className="page">
      <h2>Nos produits</h2>
      {liste === null ? <p>Le catalogue ne s’affiche pas pour le moment. Écrivez-nous sur WhatsApp.</p>
        : fiches.length ? <Filtres fiches={fiches} />
          : <p>Le catalogue arrive bientôt. Écrivez-nous sur WhatsApp pour connaître les modèles disponibles.</p>}
    </section>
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
