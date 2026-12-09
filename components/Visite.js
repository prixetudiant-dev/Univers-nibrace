'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { jour } from '../lib/visites.mjs';

// Compte chaque navigateur une fois par jour, sans identifiant. L'espace équipe n'est pas compté.
let envoyee = false;
export default function Visite() {
  const ici = usePathname();
  useEffect(() => {
    if (envoyee || ici === '/equipe' || ici.startsWith('/equipe/')) return;
    try {
      const avant = localStorage.getItem('visite'), j = jour();
      envoyee = true;
      if (avant === j) return;
      localStorage.setItem('visite', j);
      fetch('/api/visite', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nouveau: !avant }) }).catch(() => {});
    } catch { /* mémoire du navigateur bloquée : visite non comptée */ }
  }, [ici]);
  return null;
}
