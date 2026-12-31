'use client';
import { useState } from 'react';

export default function Copier({ texte, children }) {
  const [etat, setEtat] = useState('');
  async function copier() {
    try { await navigator.clipboard.writeText(texte); setEtat('Copié'); } catch { setEtat('Copie impossible : appuyez longtemps sur le lien'); }
    setTimeout(() => setEtat(''), 2500);
  }
  return <button type="button" className="btn clair" onClick={copier} aria-live="polite">{etat || children}</button>;
}
