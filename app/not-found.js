import Link from 'next/link';

export const metadata = { title: 'Page introuvable', robots: { index: false } };

export default function NotFound() {
  return <div className="page etroite">
    <h1>Page introuvable</h1>
    <p>Cette page n’existe pas ou le produit n’est plus en vente.</p>
    <p><Link className="btn" href="/">Voir nos produits</Link></p>
    <p className="note">Vous cherchez un modèle précis ? <Link href="/recherche">Rechercher un produit</Link></p>
  </div>;
}
