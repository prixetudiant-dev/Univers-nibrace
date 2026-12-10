'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const I = {
  accueil: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  vendre: 'M12 5v14M5 12h14',
  stock: 'M3 7l9-4 9 4-9 4-9-4zm0 5l9 4 9-4M3 17l9 4 9-4',
  factures: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  plus: 'M5 12h.01M12 12h.01M19 12h.01',
};
const LIENS = [['/b', 'Accueil', 'accueil'], ['/b/vendre', 'Vendre', 'vendre'], ['/b/stock', 'Stock', 'stock'], ['/b/documents', 'Factures', 'factures'], ['/b/plus', 'Plus', 'plus']];

export default function Menu() {
  const p = usePathname();
  return <nav className="menu" aria-label="Menu">{LIENS.map(([h, t, i]) => {
    const actif = h === '/b' ? p === '/b' : p.startsWith(h) || (h === '/b/plus' && /^\/b\/(dettes|equipe|abonnement|boutique|compte)/.test(p));
    return <Link key={h} href={h} aria-current={actif ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={i === 'plus' ? 4 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[i]} /></svg>{t}</Link>;
  })}</nav>;
}
