'use client';
import { useEffect, useState } from 'react';

// Propose d'ajouter le logiciel à l'écran d'accueil du téléphone.
export default function Installer() {
  const [invite, setInvite] = useState(null);
  const [installe, setInstalle] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalle(true);
    const f = (e) => { e.preventDefault(); setInvite(e); };
    window.addEventListener('beforeinstallprompt', f);
    return () => window.removeEventListener('beforeinstallprompt', f);
  }, []);
  if (installe) return null;
  if (invite) return <button className="btn clair" onClick={async () => { invite.prompt(); await invite.userChoice; setInvite(null); }}>Installer sur ce téléphone</button>;
  return <p className="note">Pour l’avoir sur l’écran d’accueil : menu du navigateur, puis « Ajouter à l’écran d’accueil » (sur iPhone : bouton Partager).</p>;
}
