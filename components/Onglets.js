'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Page « Logiciels utiles » (téléchargements officiels), hébergée hors du site.
const LOGICIELS = 'https://claude.ai/artifact/5MfrpChhwTERLznUE74ja2';
const ONGLETS = [['Ordinateurs', '/ordinateurs/ordinateur-portable-dakar'], ['Tablettes', '/ordinateurs/tablette-dakar'], ['Accessoires', '/ordinateurs/accessoires-dakar'], ['Imprimantes', '/ordinateurs/imprimante-dakar'], ['Caméras', '/ordinateurs/camera-dakar']];

// Onglets du catalogue, en haut de chaque page du site (pas dans les espaces équipe et revendeur).
export default function Onglets() {
  const ici = usePathname();
  if (/^\/(equipe|revendeur)(\/|$)/.test(ici)) return null;
  return <nav className="onglets" aria-label="Catalogue">
    {ONGLETS.map(([t, u]) => <Link key={u} href={u} aria-current={ici === u ? 'page' : undefined}>{t}</Link>)}
    <a href={LOGICIELS} target="_blank" rel="noopener">Logiciels</a>
  </nav>;
}
