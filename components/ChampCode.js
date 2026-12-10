'use client';
import { useEffect, useRef, useState } from 'react';

// Champ du code à 6 chiffres : envoi automatique dès le 6e chiffre, bouton « Coller »,
// et proposition du code au-dessus du clavier quand le téléphone le connaît.
export default function ChampCode({ envoi, erreur, label = 'Code', autoFocus = false }) {
  const [v, setV] = useState('');
  const champ = useRef(null);
  const nettoie = (t) => String(t || '').replace(/\D/g, '').slice(0, 6);
  const changer = (t) => {
    const c = nettoie(t);
    setV(c);
    if (c.length === 6) setTimeout(() => champ.current?.form?.requestSubmit(), 0);
  };
  // Code refusé : on vide le champ pour saisir le suivant.
  useEffect(() => { if (!envoi && erreur) { setV(''); champ.current?.focus(); } }, [envoi, erreur]);
  async function coller() {
    try { changer(await navigator.clipboard.readText()); } catch { champ.current?.focus(); }
  }
  return <>
    <label>{label}
      <input ref={champ} name="code" value={v} onChange={(e) => changer(e.target.value)} inputMode="numeric" pattern="[0-9]*"
        autoComplete="one-time-code" maxLength={7} required autoFocus={autoFocus} readOnly={envoi} placeholder="123456"
        style={{ fontSize: 24, letterSpacing: '.3em', textAlign: 'center' }} />
    </label>
    <button type="button" className="btn clair" onClick={coller} disabled={envoi}>Coller le code</button>
  </>;
}
