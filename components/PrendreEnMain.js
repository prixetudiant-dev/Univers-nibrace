'use client';
import { useActionState, useEffect } from 'react';
import { agir } from '../app/equipe/assistance/actions';

export default function PrendreEnMain({ id }) {
  const [etat, action, envoi] = useActionState(agir, null);
  useEffect(() => { if (etat?.identifiant) window.location.href = 'rustdesk://' + etat.identifiant; }, [etat]);
  return <div className="conseil">
    <p>Le client a donné son accord. Il devra encore cliquer sur « Accepter » dans RustDesk.</p>
    <form action={action}><input type="hidden" name="id" value={id} /><input type="hidden" name="action" value="prendre" />
      <button className="btn" disabled={envoi}>{envoi ? 'Patientez…' : 'PRENDRE EN MAIN'}</button></form>
    {etat?.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    {etat?.identifiant && <p role="status">Identifiant du client : <strong style={{ fontSize: 22 }}>{etat.identifiant}</strong><br />RustDesk doit s’ouvrir sur cet ordinateur. Sinon, ouvrez-le, saisissez cet identifiant et connectez-vous <strong>sans mot de passe</strong>.</p>}
  </div>;
}
