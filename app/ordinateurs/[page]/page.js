import Link from 'next/link';
import { notFound } from 'next/navigation';
import Fiche from '../../../components/Fiche';
import { PAGES, produitsDe } from '../../../lib/pages.mjs';
import { PAIEMENTS, MAPS } from '../../../lib/config.mjs';
import { lienWhatsApp } from '../../../lib/outils.mjs';
import { produits } from '../../../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

const trouver = async (params) => {
  const { page } = await params;
  return Object.hasOwn(PAGES, page) ? PAGES[page] : null;
};

export async function generateMetadata({ params }) {
  const c = await trouver(params);
  return c ? { title: c.titre, description: c.description } : { title: 'Page introuvable' };
}

export default async function Page({ params }) {
  const c = await trouver(params);
  if (!c) notFound();
  let liste = [];
  try { liste = produitsDe(c, await produits()); } catch (e) { console.error('produits', e.message); }
  return <div className="page">
    <h1>{c.titre}</h1>
    <p>{c.intro}</p>
    {liste.length ? <div className="grille">{liste.map((p) => <div key={p.id}><Fiche p={p} /></div>)}</div>
      : <p><a href={lienWhatsApp(`Bonjour Univers Nibrace, je cherche : ${c.lien}.`)}>Demandez-nous sur WhatsApp les modèles disponibles.</a></p>}
    {c.accessoires && <section className="section">
      <h2>Accessoires disponibles en boutique</h2>
      <img src={c.accessoires.image} alt="Accessoires iPad : Magic Keyboard, Apple Pencil, stylet Goui et étuis" width="1080" height="1350" style={{ width: '100%', maxWidth: 560, height: 'auto', borderRadius: 16, display: 'block' }} />
      <p>{c.accessoires.texte}</p>
      <a className="btn" href={lienWhatsApp('Bonjour Univers Nibrace, je cherche un accessoire pour mon iPad (modèle : ). Quel est le prix ?')}>Demander le prix sur WhatsApp</a>
    </section>}
    <section className="section">
      <h2>Bien choisir</h2>
      <ul>{c.conseils.map((t) => <li key={t}>{t}</li>)}</ul>
      {!c.telephone && !c.sansConseil && <p>Pas sûr de votre choix ? <Link href="/conseil">Trouvez l’ordinateur qu’il vous faut.</Link></p>}
    </section>
    <section className="section">
      <h2>Acheter à Dakar</h2>
      <p>Univers Nibrace, Médina, rue 37 angle Blaise Diagne (<a href={MAPS} target="_blank" rel="noreferrer">voir sur Google Maps</a>). Paiement : {PAIEMENTS}. {!c.sansRemise && <Link href="/etudiant">−10 % avec une carte d’étudiant vérifiée.</Link>}</p>
    </section>
  </div>;
}
