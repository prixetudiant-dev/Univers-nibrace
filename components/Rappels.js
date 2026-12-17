'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { articlesPanier } from '../lib/rappels.mjs';

// Rappels clients : inscription (email, WhatsApp, notifications), « Me prévenir » et copie du panier.
const Ctx = createContext(false);
export const RappelsProvider = ({ actif, children }) => <Ctx.Provider value={!!actif}>{children}</Ctx.Provider>;
export const useRappelsActifs = () => useContext(Ctx);

export function lireJeton() { try { const j = localStorage.getItem('rappels'); return /^[0-9a-f]{32}$/.test(j || '') ? j : null; } catch { return null; } }
function garderJeton(j) { try { localStorage.setItem('rappels', j); } catch { /* mémoire du navigateur bloquée */ } }
export function oublierJeton() { try { localStorage.removeItem('rappels'); } catch { /* idem */ } }

const poster = async (url, corps) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.erreur || 'Connexion impossible. Réessayez.');
  return d;
};

// Copie du panier pour le rappel « panier abandonné » (seulement si le client est inscrit).
let minuterie;
export function copierPanier(lignes) {
  const jeton = lireJeton();
  if (!jeton) return;
  clearTimeout(minuterie);
  minuterie = setTimeout(() => {
    fetch('/api/rappels/panier', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jeton, articles: articlesPanier(lignes) }) }).catch(() => {});
  }, 1500);
}

export const notificationsPossibles = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// Demande l'autorisation au navigateur et renvoie l'abonnement à transmettre au serveur.
export async function activerNotifications() {
  if (!notificationsPossibles()) throw new Error('Votre navigateur ne gère pas les notifications. Sur iPhone, ajoutez d’abord le site à l’écran d’accueil.');
  const ok = await Notification.requestPermission();
  if (ok !== 'granted') throw new Error('Notifications refusées. Vous pouvez les autoriser dans les réglages du navigateur.');
  const { cle } = await fetch('/api/rappels/cle').then((r) => (r.ok ? r.json() : Promise.reject(new Error('Notifications indisponibles pour le moment.'))));
  const sw = await navigator.serviceWorker.register('/sw-rappels.js');
  await navigator.serviceWorker.ready;
  const brut = atob(cle.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (cle.length % 4)) % 4));
  const ab = (await sw.pushManager.getSubscription()) || await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(brut, (c) => c.charCodeAt(0)) });
  return ab.toJSON();
}

// Formulaire d'inscription. « apres » est appelé avec le jeton une fois inscrit (suivi d'un produit, panier…).
export function FormRappels({ source = 'site', apres, bouton = 'Je m’inscris', fin, jeton }) {
  const [etat, setEtat] = useState({});
  const [push, setPush] = useState(false);
  useEffect(() => setPush(notificationsPossibles()), []);

  async function inscrire(corps) {
    if (etat.envoi) return;
    setEtat({ envoi: true });
    try {
      const d = await poster('/api/rappels/abonnement', { ...corps, source, jeton: jeton || lireJeton() || undefined });
      garderJeton(d.jeton);
      if (apres) await apres(d.jeton);
      setEtat({ fini: d.emailAConfirmer ? 'C’est noté. Ouvrez l’email que nous venons de vous envoyer pour confirmer votre adresse.' : (fin || 'C’est noté, merci !') });
    } catch (e) { setEtat({ erreur: e.message }); }
  }

  function envoyer(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    inscrire({ nom: f.get('nom'), email: f.get('email'), whatsapp: f.get('whatsapp'), site: f.get('site'), accord: f.get('accord') === 'on',
      nouveautes: f.get('nouveautes') === 'on', promos: f.get('promos') === 'on' });
  }

  async function notifications(e) {
    const form = e.currentTarget.form;
    if (!form.elements.accord.checked) { setEtat({ erreur: 'Cochez la case pour accepter de recevoir nos messages.' }); return; }
    try {
      setEtat({ envoi: true });
      const ab = await activerNotifications();
      setEtat({});
      const c = form.elements;
      await inscrire({ push: ab, accord: true, nom: c.nom.value, nouveautes: c.nouveautes.checked, promos: c.promos.checked });
    } catch (err) { setEtat({ erreur: err.message }); }
  }

  if (etat.fini) return <p className="conseil" role="status">{etat.fini}</p>;
  return <form onSubmit={envoyer} className="formulaire rappels">
    <label>Prénom <small>(facultatif)</small><input name="nom" maxLength={60} autoComplete="given-name" /></label>
    <label>WhatsApp<input name="whatsapp" type="tel" placeholder="77 123 45 67" autoComplete="tel" /></label>
    <label>Email<input name="email" type="email" maxLength={120} placeholder="vous@exemple.com" autoComplete="email" /></label>
    <label className="case"><input type="checkbox" name="nouveautes" defaultChecked />Nouveaux produits</label>
    <label className="case"><input type="checkbox" name="promos" defaultChecked />Promos et offres étudiantes</label>
    <label className="case"><input type="checkbox" name="accord" required />J’accepte de recevoir les messages d’Univers Nibrace. Je peux me désinscrire à tout moment.</label>
    <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    <div className="boutons">
      <button className="btn" disabled={etat.envoi}>{etat.envoi ? 'Patientez…' : bouton}</button>
      {push && <button type="button" className="btn clair" disabled={etat.envoi} onClick={notifications}>Activer les notifications</button>}
    </div>
    <p className="note">Remplissez au moins le WhatsApp ou l’email, ou activez les notifications. Au plus un message publicitaire par jour, jamais la nuit.</p>
  </form>;
}

// Bloc du pied de page.
export function BlocRappels() {
  const actif = useRappelsActifs();
  const [deja, setDeja] = useState(false);
  useEffect(() => setDeja(!!lireJeton()), []);
  if (!actif) return null;
  if (deja) return <p><a href="/rappels">Gérer mes rappels (nouveautés, promos)</a></p>;
  return <details className="bloc-rappels">
    <summary className="btn blanc">Recevoir nos nouveautés et promos</summary>
    <FormRappels source="pied" />
  </details>;
}

// « Me prévenir » sur une fiche produit : baisse de prix, ou retour en stock si épuisé.
export function MePrevenir({ produit, epuise }) {
  const actif = useRappelsActifs();
  const [etat, setEtat] = useState({});
  if (!actif) return null;
  const texte = epuise ? 'Me prévenir du retour en stock' : 'Me prévenir si le prix baisse';
  const suivre = (jeton) => poster('/api/rappels/suivi', { jeton, produit });
  async function cliquer() {
    const jeton = lireJeton();
    if (!jeton) { setEtat({ form: true }); return; }
    setEtat({ envoi: true });
    try { await suivre(jeton); setEtat({ ok: true }); }
    catch (e) { if (/introuvable/.test(e.message)) { oublierJeton(); setEtat({ form: true }); } else setEtat({ erreur: e.message }); }
  }
  if (etat.ok) return <p className="note" role="status">C’est noté : nous vous prévenons{epuise ? ' dès son retour en stock' : ' si son prix baisse'}.</p>;
  if (etat.form) return <div className="conseil"><p><strong>{texte}</strong> : où voulez-vous être prévenu ?</p>
    <FormRappels source="produit" apres={suivre} bouton="Me prévenir" fin={`C’est noté : nous vous prévenons${epuise ? ' dès son retour en stock' : ' si son prix baisse'}.`} /></div>;
  return <p><button className="btn clair" disabled={etat.envoi} onClick={cliquer}>{etat.envoi ? 'Patientez…' : texte}</button>
    {etat.erreur && <span className="erreur" role="alert"> {etat.erreur}</span>}</p>;
}

// Panier : proposer un rappel au client qui n'est pas prêt à commander.
export function RappelPanier({ lignes }) {
  const actif = useRappelsActifs();
  const [deja, setDeja] = useState(true);
  useEffect(() => setDeja(!!lireJeton()), []);
  if (!actif || deja || !lignes.length) return null;
  return <details className="bloc-rappels section">
    <summary className="btn clair">Pas prêt à commander ? Recevez un rappel</summary>
    <FormRappels source="panier" bouton="Me rappeler mon panier" apres={(jeton) => poster('/api/rappels/panier', { jeton, articles: articlesPanier(lignes) })}
      fin="C’est noté : nous vous rappellerons votre panier." />
  </details>;
}
