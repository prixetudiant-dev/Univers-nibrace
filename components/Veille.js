'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

// Recharge la page toutes les 10 secondes ; sonne et modifie le titre si quelque chose de nouveau attend.
export default function Veille({ signal, attente = 0 }) {
  const router = useRouter();
  const avant = useRef(signal);
  useEffect(() => { const t = setInterval(() => router.refresh(), 10000); return () => clearInterval(t); }, [router]);
  useEffect(() => {
    if (avant.current === signal) return;
    avant.current = signal;
    document.title = `(${attente || '!'}) Assistance | Univers Nibrace`;
    try {
      const c = new AudioContext(), o = c.createOscillator(), g = c.createGain();
      g.gain.value = 0.15; o.frequency.value = 880; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.5);
      o.onended = () => c.close();
    } catch { /* son bloqué par le navigateur */ }
  }, [signal, attente]);
  return null;
}
