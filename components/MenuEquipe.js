import Link from 'next/link';

export default function MenuEquipe({ droits, ici }) {
  const ok = (d) => droits.includes('*') || droits.includes(d);
  const pages = [ok('commandes') && ['commandes', 'Commandes', '/equipe/commandes'], ok('catalogue') && ['produits', 'Produits', '/equipe/produits'], ok('catalogue') && ['publicite', 'Publicité', '/equipe/publicite'],
    ok('assistance') && ['assistance', 'Assistance', '/equipe/assistance'], ok('assistance') && ok('parametres') && ['techniciens', 'Techniciens', '/equipe/techniciens'],
    ok('cartes_etudiant') && ['cartes', 'Cartes', '/equipe'], ok('statistiques') && ['visiteurs', 'Visiteurs', '/equipe/visiteurs'], ['securite', 'Sécurité', '/equipe/securite']].filter(Boolean);
  if (pages.length < 2) return null;
  return <nav className="filtres" aria-label="Espace équipe">
    {pages.map(([k, t, u]) => <Link key={k} href={u} prefetch={false} aria-current={k === ici ? 'page' : undefined}>{t}</Link>)}
  </nav>;
}
