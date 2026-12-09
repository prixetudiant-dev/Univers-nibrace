'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ONGLETS = [['Ordinateurs', '/ordinateurs/ordinateur-portable-dakar'], ['Tablettes', '/ordinateurs/tablette-dakar'], ['Accessoires', '/ordinateurs/accessoires-dakar'], ['Imprimantes', '/ordinateurs/imprimante-dakar']];

// Onglets du catalogue, en haut de chaque page du site (pas dans l'espace équipe).
export default function Onglets() {
  const ici = usePathname();
  if (ici === '/equipe' || ici.startsWith('/equipe/')) return null;
  return <nav className="onglets" aria-label="Catalogue">
    {ONGLETS.map(([t, u]) => <Link key={u} href={u} aria-current={ici === u ? 'page' : undefined}>{t}</Link>)}
  </nav>;
}
