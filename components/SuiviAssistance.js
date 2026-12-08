'use client';
import { useEffect, useState } from 'react';
import { CONSENTEMENT, SYSTEMES } from '../lib/assistance.mjs';
import { lienWhatsApp } from '../lib/outils.mjs';

const TITRES = { en_attente: 'Demande reçue', acceptee: 'Un technicien est prêt', programme_telecharge: 'Un technicien est prêt', autorisee: 'Le technicien va se connecter', en_intervention: 'Intervention en cours', terminee: 'Assistance terminée', annulee: 'Demande annulée' };

export default function SuiviAssistance({ jeton, depart }) {
  const [d, setD] = useState(depart);
  const [etat, setEtat] = useState({});
  const [id, setId] = useState('');
  const url = '/api/assistance/' + jeton;
  const fini = d.statut === 'terminee' || d.statut === 'annulee';
  useEffect(() => {
    if (fini) return;
    const t = setInterval(async () => {
      try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) setD(await r.json()); } catch { /* prochain essai dans 5 s */ }
    }, 5000);
    return () => clearInterval(t);
  }, [url, fini]);
  async function agir(action) {
    if (etat.envoi) return;
    setEtat({ envoi: true });
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, identifiant: id }) });
      const x = await r.json();
      if (!r.ok) throw new Error(x.erreur);
      setD(x); setEtat({});
    } catch (err) { setEtat({ erreur: err instanceof TypeError || !err.message ? 'Connexion impossible. Réessayez.' : err.message }); }
  }
  const mac = d.systeme === 'macos';
  return <>
    <p className="note">{d.ref} · {SYSTEMES[d.systeme]}</p>
    <h1 aria-live="polite">{TITRES[d.statut]}</h1>
    {d.statut === 'en_attente' && <>
      <p>Merci {d.nom}. Gardez cette page ouverte : elle se met à jour toute seule dès qu’un technicien accepte.</p>
      <a className="btn nuit" href={lienWhatsApp(`Bonjour Univers Nibrace, je viens d’envoyer la demande d’assistance ${d.ref}.`)}>Prévenir sur WhatsApp</a>
    </>}
    {(d.statut === 'acceptee' || d.statut === 'programme_telecharge') && <>
      <ol className="etapes">
        <li><strong>Sur l’ordinateur à dépanner, téléchargez RustDesk</strong> depuis son site officiel, <b>rustdesk.com/download</b>.<br />
          <a className="btn clair" href="https://rustdesk.com/download" target="_blank" rel="noreferrer" onClick={() => { if (d.statut === 'acceptee') agir('telecharge'); }}>Ouvrir le site officiel</a></li>
        <li><strong>Ouvrez le programme.</strong> {mac ? 'Glissez RustDesk dans Applications, ouvrez-le, puis autorisez « Enregistrement de l’écran » et « Accessibilité » dans Réglages Système, Confidentialité et sécurité.' : 'Lancez-le simplement : inutile de l’installer. N’acceptez pas l’installation si elle est proposée.'}</li>
        <li><label className="formulaire"><strong>Recopiez l’identifiant (ID) affiché :</strong><input inputMode="numeric" value={id} onChange={(e) => setId(e.target.value)} maxLength={16} placeholder="123 456 789" autoComplete="off" /></label>
          <span className="note">Ne donnez jamais le mot de passe affiché, même à nous : il n’est pas nécessaire.</span></li>
      </ol>
      <div className="conseil"><p>{CONSENTEMENT}</p>
        <div className="boutons"><button className="btn" disabled={etat.envoi} onClick={() => agir('accepter')}>ACCEPTER L’ASSISTANCE</button><button className="btn contour" disabled={etat.envoi} onClick={() => agir('refuser')}>REFUSER</button></div></div>
    </>}
    {d.statut === 'autorisee' && <p>RustDesk va afficher une demande de connexion sur votre ordinateur. <strong>Cliquez sur « Accepter »</strong> pour laisser entrer le technicien. Vous pouvez encore refuser.</p>}
    {d.statut === 'en_intervention' && <p>Un technicien intervient sur votre ordinateur. Si RustDesk affiche une demande de connexion, acceptez-la.</p>}
    {(d.statut === 'autorisee' || d.statut === 'en_intervention') && <div className="conseil">
      <p><strong>Pour couper tout de suite : fermez RustDesk</strong> sur votre ordinateur, ou cliquez sur « Déconnecter » dans sa fenêtre. Le bouton ci-dessous prévient le technicien et retire votre accord, mais ne ferme pas RustDesk.</p>
      <button className="btn rouge" disabled={etat.envoi} onClick={() => agir('arreter')}>ARRÊTER L’ASSISTANCE</button></div>}
    {fini && <><p>{d.fin}.</p>
      <div className="conseil"><p><strong>Fermez RustDesk</strong>, puis {mac ? 'supprimez-le du dossier Applications et retirez ses autorisations dans Confidentialité et sécurité' : 'supprimez le fichier téléchargé'}. Plus personne ne pourra se connecter.</p></div></>}
    {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    {d.statut === 'en_attente' && <p><button className="btn contour" disabled={etat.envoi} onClick={() => agir('arreter')}>Annuler ma demande</button></p>}
  </>;
}
