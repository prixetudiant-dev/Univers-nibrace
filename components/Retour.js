'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// Pages vues sur le site : sans page précédente (arrivée par Google ou WhatsApp), on revient à l'accueil.
const vues = [];

export default function Retour() {
  const chemin = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (vues.at(-1) === chemin) return;
    if (vues.at(-2) === chemin) vues.pop();
    else vues.push(chemin);
  }, [chemin]);
  if (chemin === '/') return null;
  return <div className="retour"><button type="button" onClick={() => (vues.length > 1 ? router.back() : router.push('/'))}><span aria-hidden="true">←</span> Retour</button></div>;
}
