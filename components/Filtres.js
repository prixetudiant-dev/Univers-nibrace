'use client';
import { useEffect, useRef, useState } from 'react';

// Chaque enfant porte ses étiquettes (marque, « Tactile »).
export default function Filtres({ fiches }) {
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
  }, [f]);
  const choix = ['Tous', ...new Set(fiches.flatMap((x) => x.etiquettes))];
  return <>
    {choix.length > 2 && <div className="filtres" role="group" aria-label="Filtrer">
      {choix.map((c) => <button key={c} aria-pressed={c === f} onClick={() => setF(c)}>{c}</button>)}
    </div>}
    <div className="grille" ref={grille}>{fiches.filter((x) => f === 'Tous' || x.etiquettes.includes(f)).map((x) => <div key={x.id}>{x.vue}</div>)}</div>
  </>;
}
