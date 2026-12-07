import { notFound } from 'next/navigation';
import Link from 'next/link';
import Photo from '../../../components/Photo';
import { Prix, Actions } from '../../../components/Fiche';
import { produit } from '../../../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const p = await produit((await params).slug).catch(() => null);
  return { title: p?.name || 'Produit' };
}

const ETATS = { neuf: 'Neuf', reconditionne: 'Reconditionné', occasion: 'Venant (occasion)' };

export default async function Page({ params }) {
  const p = await produit((await params).slug);
  if (!p) notFound();
  const specs = [
    ['Processeur', [p.processor, p.cpu_generation].filter(Boolean).join(', ')],
    ['Mémoire RAM', p.ram_gb && `${p.ram_gb} Go`],
    ['Stockage', p.storage_gb && `${p.storage_type || ''} ${p.storage_gb} Go`],
    ['Taille d’écran', p.screen_inches && `${String(Number(p.screen_inches)).replace('.', ',')} pouces`],
    ['État', ETATS[p.condition]],
    ['Garantie', p.warranty_months && `${p.warranty_months} mois`],
    ...(p.product_attributes || []).filter((a) => a.key !== 'Provenance').map((a) => [a.key === 'Mémoire' ? 'Type de mémoire' : a.key, a.value]),
  ].filter(([, v]) => v);
  return <div className="page detail">
    <Photo p={p} className="grande" />
    <div>
      <h1>{p.name}</h1>
      <Prix p={p} />
      <p className="note">Prix étudiant accordé après <Link href="/etudiant">vérification de votre carte</Link>.</p>
      <Actions p={p} />
      {p.description && <p>{p.description}</p>}
      <h2>Caractéristiques</h2>
      <dl>{specs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  </div>;
}
