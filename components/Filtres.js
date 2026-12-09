'use client';
import { useEffect, useRef, useState } from 'react';

// Chaque fiche a un onglet (Ordinateurs, Accessoires…) et des étiquettes (marque, « Tactile »).
export default function Filtres({ fiches }) {
  const onglets = [...new Set(fiches.map((x) => x.onglet))];
  const [o, setO] = useState(onglets[0]);
  const [f, setF] = useState('Tous');
  const grille = useRef(null);
  // Chaque carte monte en douceur quand elle arrive à l'écran.
  useEffect(() => {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const vu = new IntersectionObserver((entrees) => entrees.filter((e) => e.isIntersecting).forEach((e, i) => {
      vu.unobserve(e.target);
      e.target.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 80, easing: 'ease-out', fill: 'backwards' });
    }));
    [...grille.current.children].forEach((c) => vu.observe(c));
    return () => vu.disconnect();
  }, [o, f]);
  const dans = fiches.filter((x) => x.onglet === o);
  const choix = ['Tous', ...new Set(dans.flatMap((x) => x.etiquettes))];
  return <>
    {onglets.length > 1 && <div className="onglets-liste" role="group" aria-label="Catégorie">
      {onglets.map((t) => <button key={t} aria-pressed={t === o} onClick={() => { setO(t); setF('Tous'); }}>{t}<span>{fiches.filter((x) => x.onglet === t).length}</span></button>)}
    </div>}
    {choix.length > 2 && <div className="filtres defile" role="group" aria-label="Filtrer">
      {choix.map((c) => <button key={c} aria-pressed={c === f} onClick={() => setF(c)}>{c}</button>)}
    </div>}
    <div className="grille" ref={grille}>{dans.filter((x) => f === 'Tous' || x.etiquettes.includes(f)).map((x) => <div key={x.id}>{x.vue}</div>)}</div>
  </>;
}
