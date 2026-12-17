'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FormRappels, lireJeton, oublierJeton } from '../../components/Rappels';

const poster = async (url, corps) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erreur || 'Connexion impossible. Réessayez.');
  return d;
};

// « Mes rappels » : confirmation de l'email, choix, désinscription. Le lien des messages porte ?j=… (jeton du contact).
export default function Page() {
  const [jeton, setJeton] = useState(undefined);
  const [action, setAction] = useState(null);
  const [etat, setEtat] = useState(null);
  const [msg, setMsg] = useState({});

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const j = /^[0-9a-f]{32}$/.test(q.get('j') || '') ? q.get('j') : lireJeton();
    setAction(q.get('stop') ? 'stop' : q.get('confirmer') ? 'confirmer' : null);
    setJeton(j);
    if (j) poster('/api/rappels/etat', { jeton: j }).then((d) => setEtat(d.etat || false)).catch((e) => setMsg({ erreur: e.message }));
  }, []);

  async function faire(url, corps, ok) {
    setMsg({ envoi: true });
    try { await poster(url, { jeton, ...corps }); setMsg({ ok }); setEtat((await poster('/api/rappels/etat', { jeton })).etat || false); }
    catch (e) { setMsg({ erreur: e.message }); }
  }
  async function stop() {
    setMsg({ envoi: true });
    try { await poster('/api/rappels/desinscription', { jeton }); if (lireJeton() === jeton) oublierJeton(); setEtat(false); setMsg({ ok: 'Vous êtes désinscrit : vous ne recevrez plus nos messages.' }); }
    catch (e) { setMsg({ erreur: e.message }); }
  }

  if (jeton === undefined) return <div className="page etroite"><h1>Mes rappels</h1></div>;
  if (!jeton || etat === false) return <div className="page etroite">
    <h1>Mes rappels</h1>
    {msg.ok ? <p className="conseil" role="status">{msg.ok}</p> : jeton && <p>Ce lien n’est plus actif.</p>}
    <p>Recevez nos nouveaux ordinateurs, nos promos et vos rappels par WhatsApp, email ou notification.</p>
    <FormRappels source="page" />
  </div>;
  if (!etat) return <div className="page etroite"><h1>Mes rappels</h1>{msg.erreur && <p className="erreur" role="alert">{msg.erreur}</p>}</div>;

  return <div className="page etroite">
    <h1>Mes rappels{etat.nom ? `, ${etat.nom}` : ''}</h1>
    {msg.ok && <p className="conseil" role="status">{msg.ok}</p>}
    {msg.erreur && <p className="erreur" role="alert">{msg.erreur}</p>}
    {action === 'confirmer' && etat.email && !etat.email_confirme && <div className="conseil">
      <p>Confirmez votre adresse <strong>{etat.email}</strong> pour recevoir nos messages par email.</p>
      <button className="btn" disabled={msg.envoi} onClick={() => faire('/api/rappels/confirmer', {}, 'Adresse email confirmée, merci !')}>Confirmer mon adresse</button>
    </div>}
    {action === 'stop' && <div className="conseil">
      <p>Vous ne voulez plus recevoir nos messages ?</p>
      <button className="btn rouge" disabled={msg.envoi} onClick={stop}>Me désinscrire</button>
    </div>}
    <dl>
      <div><dt>WhatsApp</dt><dd>{etat.whatsapp || '—'}</dd></div>
      <div><dt>Email</dt><dd>{etat.email ? `${etat.email}${etat.email_confirme ? '' : ' (à confirmer)'}` : '—'}</dd></div>
      <div><dt>Notifications</dt><dd>{etat.push ? 'Activées' : '—'}</dd></div>
      <div><dt>Produits suivis</dt><dd>{etat.suivis}</dd></div>
    </dl>
    {etat.email && !etat.email_confirme && action !== 'confirmer' && <p><button className="btn clair" disabled={msg.envoi} onClick={() => faire('/api/rappels/confirmer', {}, 'Adresse email confirmée, merci !')}>Confirmer mon email</button></p>}
    <section className="section">
      <h2>Ce que je reçois</h2>
      <div className="formulaire">
        <label className="case"><input type="checkbox" checked={etat.nouveautes} disabled={msg.envoi} onChange={(e) => faire('/api/rappels/abonnement', { nouveautes: e.target.checked }, 'Choix enregistré.')} />Nouveaux produits</label>
        <label className="case"><input type="checkbox" checked={etat.promos} disabled={msg.envoi} onChange={(e) => faire('/api/rappels/abonnement', { promos: e.target.checked }, 'Choix enregistré.')} />Promos et offres étudiantes</label>
      </div>
      <p className="note">Les rappels de panier et les alertes « Me prévenir » restent actifs tant que vous êtes inscrit.</p>
    </section>
    <details className="bloc-rappels section">
      <summary className="btn clair">Ajouter ou changer WhatsApp, email ou notifications</summary>
      <FormRappels source="page" bouton="Enregistrer" fin="Enregistré." jeton={jeton} />
    </details>
    {action !== 'stop' && <p><button className="btn contour" disabled={msg.envoi} onClick={stop}>Me désinscrire de tout</button></p>}
    <p className="note"><Link href="/confidentialite">Vos données personnelles</Link></p>
  </div>;
}
