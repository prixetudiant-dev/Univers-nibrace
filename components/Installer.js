'use client';
import { useEffect, useState } from 'react';

// Propose d'installer l'application UN Gestion sur l'écran d'accueil du téléphone.
export default function Installer() {
  const [mode, setMode] = useState(null); // null, 'android', 'iphone'
  const [invite, setInvite] = useState(null);
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return; // déjà installée
    try { if (localStorage.getItem('un-gestion-cache')) return; } catch { /* stockage indisponible */ }
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { setMode('iphone'); return; }
    const f = (e) => { e.preventDefault(); setInvite(e); setMode('android'); };
    window.addEventListener('beforeinstallprompt', f);
    return () => window.removeEventListener('beforeinstallprompt', f);
  }, []);
  if (!mode) return null;
  const cacher = () => { try { localStorage.setItem('un-gestion-cache', '1'); } catch { /* ignoré */ } setMode(null); };
  return <section className="conseil installer">
    <img src="/gestion-192.png" alt="" width="56" height="56" />
    <div><p style={{ margin: '0 0 6px', fontWeight: 700 }}>Installer l’application UN Gestion</p>
      {mode === 'iphone'
        ? <ol className="note" style={{ margin: 0, paddingLeft: 18 }}>
            <li>Dans Safari, touchez <b>⋯</b> (à côté de l’adresse) ou l’icône <b>Partager</b>.</li>
            <li>Touchez <b>Partager</b>, puis faites défiler et touchez <b>Sur l’écran d’accueil</b> (parfois dans « Plus »).</li>
            <li>Laissez <b>Ouvrir comme app web</b> activé, puis touchez <b>Ajouter</b>.</li>
            <li>Ouvrez UN Gestion depuis l’écran d’accueil et connectez-vous une fois.</li>
          </ol>
        : <button className="btn" onClick={async () => { invite?.prompt(); await invite?.userChoice; setMode(null); }}>Installer</button>}
      <button type="button" className="note" onClick={cacher} style={{ display: 'block', marginTop: 8, background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline' }}>Ne plus afficher</button>
    </div>
  </section>;
}
