import Link from 'next/link';

export default function MenuEquipe({ droits, ici }) {
  const ok = (d) => droits.includes('*') || droits.includes(d);
  const pages = [['tableau', 'Accueil', '/equipe/tableau'], ok('commandes') && ['commandes', 'Commandes', '/equipe/commandes'], ok('commandes') && ['proforma', 'Pro-forma', '/equipe/proforma'], ok('catalogue') && ['produits', 'Produits', '/equipe/produits'], ok('catalogue') && ['publicite', 'Publicité', '/equipe/publicite'], ok('promotions') && ['rappels', 'Rappels', '/equipe/rappels'],
    ok('assistance') && ['assistance', 'Assistance', '/equipe/assistance'], ok('assistance') && ok('parametres') && ['techniciens', 'Techniciens', '/equipe/techniciens'],
    ok('cartes_etudiant') && ['cartes', 'Cartes', '/equipe'], ok('statistiques') && ['visiteurs', 'Visiteurs', '/equipe/visiteurs'], ok('revendeurs') && ['revendeurs', 'Revendeurs', '/equipe/revendeurs'], ok('parametres') && ['comptes', 'Comptes', '/equipe/comptes'], ok('parametres') && ['reglages', 'Réglages', '/equipe/reglages'], ['securite', 'Sécurité', '/equipe/securite']].filter(Boolean);
  if (pages.length < 3) return null;
  return <nav className="filtres" aria-label="Espace équipe">
    {pages.map(([k, t, u]) => <Link key={k} href={u} prefetch={false} aria-current={k === ici ? 'page' : undefined}>{t}</Link>)}
  </nav>;
}
