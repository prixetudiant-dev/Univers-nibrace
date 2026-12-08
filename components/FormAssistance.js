'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CATEGORIES, SYSTEMES } from '../lib/assistance.mjs';

export default function FormAssistance() {
  const router = useRouter();
  const [etat, setEtat] = useState({});
  async function envoyer(e) {
    e.preventDefault();
    if (etat.envoi) return;
    const corps = Object.fromEntries(new FormData(e.currentTarget));
    setEtat({ envoi: true });
    try {
      const r = await fetch('/api/assistance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erreur);
      router.push('/assistance/' + d.jeton);
    } catch (err) { setEtat({ erreur: err instanceof TypeError || !err.message ? 'Connexion impossible. Réessayez.' : err.message }); }
  }
  return <form onSubmit={envoyer} className="formulaire">
    <label>Nom complet<input name="nom" required maxLength={100} autoComplete="name" /></label>
    <label>Numéro WhatsApp<input name="telephone" type="tel" required placeholder="77 123 45 67" autoComplete="tel" /></label>
    <label>E-mail (facultatif)<input name="email" type="email" maxLength={200} autoComplete="email" /></label>
    <label>Ordinateur à dépanner<select name="systeme" required defaultValue=""><option value="" disabled>Choisir</option>{Object.entries(SYSTEMES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    <label>Marque et modèle (facultatif)<input name="ordinateur" maxLength={120} placeholder="HP EliteBook 840 G6" /></label>
    <label>Type de problème<select name="categorie" required defaultValue=""><option value="" disabled>Choisir</option>{Object.entries(CATEGORIES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    <label>Décrivez le problème<textarea name="description" required minLength={5} maxLength={2000} rows={4} /></label>
    <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    <button className="btn" disabled={etat.envoi}>{etat.envoi ? 'Envoi…' : 'Demander une assistance'}</button>
    <p className="note">Nous n’accédons jamais à votre ordinateur sans votre accord.</p>
  </form>;
}
