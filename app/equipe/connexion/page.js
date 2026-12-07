'use client';
import { useActionState } from 'react';
import { seConnecter } from '../actions';

export default function Page() {
  const [erreur, action, envoi] = useActionState(seConnecter, null);
  return <div className="page etroite"><h1>Espace équipe</h1>
    <form action={action} className="formulaire">
      <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
      <label>Mot de passe<input name="motdepasse" type="password" required autoComplete="current-password" /></label>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="btn" disabled={envoi}>Se connecter</button>
    </form>
  </div>;
}
