'use client';
import Link from 'next/link';
import { createContext, useContext, useEffect, useState } from 'react';
import { QTE_MAX } from '../lib/config.mjs';
import { copierPanier } from './Rappels';

const Ctx = createContext(null);
export const usePanier = () => useContext(Ctx);

export function PanierProvider({ children }) {
  const [lignes, setLignes] = useState([]);
  const [pret, setPret] = useState(false);
  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem('panier') || '[]');
      if (Array.isArray(l)) setLignes(l.filter((x) => x && x.id && x.quantite > 0));
    } catch { /* panier illisible : on repart de zéro */ }
    setPret(true);
  }, []);
  useEffect(() => {
    if (!pret) return;
    try { localStorage.setItem('panier', JSON.stringify(lignes)); } catch { /* stockage indisponible */ }
    copierPanier(lignes); // client inscrit aux rappels : rappel si le panier est oublié
  }, [lignes, pret]);
  const fixer = (id, q) => setLignes((ls) => ls
    .map((l) => (l.id === id ? { ...l, quantite: Math.min(q, l.max || QTE_MAX) } : l)).filter((l) => l.quantite > 0));
  const ajouter = (p) => setLignes((ls) => {
    const max = Math.min(QTE_MAX, p.dispo);
    const l = ls.find((x) => x.id === p.id);
    if (l) return ls.map((x) => (x.id === p.id ? { ...x, prix: p.prix, sansRemise: p.sansRemise, max, quantite: Math.min(x.quantite + 1, max) } : x));
    return [...ls, { id: p.id, nom: p.nom, prix: p.prix, sansRemise: p.sansRemise, max, quantite: 1 }];
  });
  return <Ctx.Provider value={{ lignes, pret, fixer, ajouter, vider: () => setLignes([]) }}>{children}</Ctx.Provider>;
}

export function LienPanier() {
  const n = usePanier().lignes.reduce((s, l) => s + l.quantite, 0);
  return <Link href="/panier" className="lien-panier">Panier{n > 0 && <span>{n}</span>}</Link>;
}

export function BoutonAjouter({ p }) {
  const { ajouter } = usePanier();
  const [ok, setOk] = useState(false);
  if (p.dispo < 1) return <button className="btn" disabled>Épuisé</button>;
  return <button className="btn" aria-live="polite" onClick={() => { ajouter(p); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? 'Ajouté' : 'Ajouter au panier'}</button>;
}
