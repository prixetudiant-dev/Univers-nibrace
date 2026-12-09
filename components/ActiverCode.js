'use client';
import { useActionState } from 'react';
import { activerCode, confirmerCode } from '../app/equipe/actions';

export default function ActiverCode() {
  const [cle, demarrer, attente] = useActionState(activerCode, null);
  const [erreur, confirmer, envoi] = useActionState(confirmerCode, null);
  if (!cle?.id) return <form action={demarrer} className="formulaire">
    {cle?.erreur && <p className="erreur" role="alert">{cle.erreur}</p>}
    <p className="note">Cliquez une seule fois : chaque clic crée une nouvelle clé et efface la précédente.</p>
    <button className="btn" disabled={attente}>{attente ? 'Patientez…' : 'Activer le code de sécurité'}</button></form>;
  return <>
    {cle.remplacee && <p className="erreur" role="alert">Une ancienne clé vient d’être effacée. Supprimez l’entrée Univers Nibrace de votre application de codes avant d’enregistrer celle-ci.</p>}
    <ol className="etapes">
      <li><strong>Enregistrez la clé sur votre téléphone</strong>
        <p><a className="btn" href={cle.lien}>Je suis sur mon téléphone</a></p>
        <p className="note">Après l’enregistrement, revenez sur cette page sans la recharger et passez à l’étape 2.</p>
        <p>Ou, sur ordinateur, scannez ce code avec votre application (Google Authenticator, Mots de passe sur iPhone) :</p>
        <img src={'data:image/svg+xml;utf8,' + encodeURIComponent(cle.qr)} alt="QR code à scanner" width="200" height="200" style={{ background: '#fff', padding: 8 }} />
        <p className="note">Si rien ne marche, saisissez cette clé dans l’application, et ne la montrez à personne :<br /><code style={{ overflowWrap: 'anywhere', userSelect: 'all' }}>{cle.cle}</code></p></li>
      <li><strong>Saisissez le code affiché</strong></li>
    </ol>
    <form action={confirmer} className="formulaire"><input type="hidden" name="id" value={cle.id} />
      <label>Code à 6 chiffres<input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required /></label>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
      <button className="btn" disabled={envoi}>{envoi ? 'Vérification…' : 'Confirmer'}</button></form>
  </>;
}
