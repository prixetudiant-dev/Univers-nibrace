'use client';
import { useEffect } from 'react';

// Lien d'un revendeur (?ref=CODE) : le serveur vérifie le code et le garde pour le panier.
export default function Parrain() {
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('ref');
    if (code) fetch('/api/parrainage', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => {});
  }, []);
  return null;
}
