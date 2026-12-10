'use client';
import { useActionState } from 'react';
import { entrerCode, seDeconnecter } from '../actions';
import ChampCode from '../../../components/ChampCode';

export default function Page() {
  const [erreur, action, envoi] = useActionState(entrerCode, null);
  return <div className="page etroite"><h1>Code de sécurité</h1>
    <p>Ouvrez votre application de codes, copiez les 6 chiffres d’Univers Nibrace et revenez ici : touchez « Coller le code », il part tout seul.</p>
    <form action={action} className="formulaire">
      <ChampCode envoi={envoi} erreur={erreur} autoFocus />
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="btn" disabled={envoi}>{envoi ? 'Vérification…' : 'Valider'}</button>
    </form>
    <p className="note">Sur iPhone, si le code est rangé dans « Mots de passe » avec votre mot de passe du site, il s’affiche directement au-dessus du clavier.</p>
    <form action={seDeconnecter} className="section"><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
