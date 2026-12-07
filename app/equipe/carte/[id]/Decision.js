'use client';
import { useActionState, useState } from 'react';
import { decider } from '../../actions';

const CHECKS = [['nom', 'Le nom est celui du client'], ['annee', 'La carte est de cette année'], ['photo', 'La photo est nette et complète']];
const RAISONS = ['Photo illisible', 'Carte expirée', 'Le nom ne correspond pas', 'Ce n’est pas une carte d’étudiant'];

export default function Decision({ id, photo }) {
  const [erreur, action, envoi] = useActionState(decider, null);
  const [coches, setCoches] = useState({});
  const [refus, setRefus] = useState(false);
  return <form action={action} className="formulaire">
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="decision" value={refus ? 'refuser' : 'valider'} />
    {refus ? <>
      <fieldset><legend>Pourquoi refuser ?</legend>
        {RAISONS.map((r) => <label className="case" key={r}><input type="radio" name="raison" value={r} required />{r}</label>)}
      </fieldset>
      <button className="btn rouge" disabled={envoi}>Confirmer le refus</button>
      <button type="button" className="btn clair" onClick={() => setRefus(false)}>Annuler</button>
    </> : <>
      <fieldset><legend>À vérifier sur la carte</legend>
        {CHECKS.map(([k, t]) => <label className="case" key={k}><input type="checkbox" name={k} checked={!!coches[k]} onChange={(e) => setCoches({ ...coches, [k]: e.target.checked })} />{t}</label>)}
      </fieldset>
      <label>Carte valable jusqu’au<input type="date" name="date" /><small>Sans date, la remise reste valable 12 mois.</small></label>
      <button className="btn" disabled={envoi || !photo || !CHECKS.every(([k]) => coches[k])}>Valider et accorder −10 %</button>
      <button type="button" className="btn contour" onClick={() => setRefus(true)}>Refuser</button>
    </>}
    {erreur && <p className="erreur" role="alert">{erreur}</p>}
  </form>;
}
