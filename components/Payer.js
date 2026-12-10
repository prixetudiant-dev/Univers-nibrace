'use client';
import { useState } from 'react';

// Relance le paiement en ligne d'une commande encore réservée.
export default function Payer({ suivi, texte = 'Payer maintenant' }) {
  const [etat, setEtat] = useState({});
  async function payer() {
    if (etat.envoi) return;
    setEtat({ envoi: true });
    try {
      const r = await fetch('/api/paiement', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ suivi }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erreur);
      window.location.assign(d.url);
    } catch (e) {
      setEtat({ erreur: e instanceof TypeError || !e.message ? 'Connexion impossible. Réessayez.' : e.message });
    }
  }
  return <>
    {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    <button className="btn" onClick={payer} disabled={etat.envoi}>{etat.envoi ? 'Ouverture…' : texte}</button>
  </>;
}
