'use client';
import { useActionState, useEffect, useRef } from 'react';

// Formulaire envoyé au serveur ; affiche l'erreur ou le message de réussite.
export default function Formulaire({ action, bouton, classe = 'btn', vider = false, confirmer, children, className = 'formulaire' }) {
  const [etat, lancer, envoi] = useActionState(action, null);
  const f = useRef(null);
  useEffect(() => { if (etat?.ok && vider) f.current?.reset(); }, [etat, vider]);
  return <form ref={f} action={lancer} className={className} onSubmit={(e) => { if (confirmer && !window.confirm(confirmer)) e.preventDefault(); }}>
    {children}
    {etat?.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    {etat?.ok && <p className="ok" role="status">{etat.ok}</p>}
    <button className={classe} disabled={envoi}>{envoi ? 'Patientez…' : bouton}</button>
  </form>;
}
