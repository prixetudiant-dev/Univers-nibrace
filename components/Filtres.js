'use client';
import { useState } from 'react';

// Chaque enfant porte ses étiquettes (marque, « Tactile »).
export default function Filtres({ fiches }) {
  const [f, setF] = useState('Tous');
  const choix = ['Tous', ...new Set(fiches.flatMap((x) => x.etiquettes))];
  return <>
    {choix.length > 2 && <div className="filtres" role="group" aria-label="Filtrer">
      {choix.map((c) => <button key={c} aria-pressed={c === f} onClick={() => setF(c)}>{c}</button>)}
    </div>}
    <div className="grille">{fiches.filter((x) => f === 'Tous' || x.etiquettes.includes(f)).map((x) => <div key={x.id}>{x.vue}</div>)}</div>
  </>;
}
