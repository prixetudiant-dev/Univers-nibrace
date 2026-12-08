'use client';
import { useActionState } from 'react';
import { entrerCode, seDeconnecter } from '../actions';

export default function Page() {
  const [erreur, action, envoi] = useActionState(entrerCode, null);
  return <div className="page etroite"><h1>Code de sécurité</h1>
    <p>Ouvrez votre application de codes et saisissez les 6 chiffres d’Univers Nibrace.</p>
    <form action={action} className="formulaire">
      <label>Code<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required autoFocus /></label>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="btn" disabled={envoi}>{envoi ? 'Vérification…' : 'Valider'}</button>
    </form>
    <form action={seDeconnecter} className="section"><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
