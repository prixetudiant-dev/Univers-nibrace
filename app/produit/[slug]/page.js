import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Galerie, photos } from '../../../components/Photo';
import { Prix, Actions } from '../../../components/Fiche';
import { fcfa, prix, sansRemise } from '../../../lib/outils.mjs';
import { SITE, PAIEMENTS } from '../../../lib/config.mjs';
import { produit } from '../../../lib/supabase.mjs';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const p = await produit((await params).slug).catch(() => null);
  if (!p) return { title: 'Produit' };
  const description = [`${p.name} à ${fcfa(prix(p))} à Dakar`, p.processor, p.ram_gb && `${p.ram_gb} Go de RAM`, p.storage_gb && `${p.storage_type || ''} ${p.storage_gb} Go`.trim(), p.warranty_months && `garantie ${p.warranty_months} mois`].filter(Boolean).join(', ') + '.';
  const [img] = photos(p);
  return { title: p.name, description, openGraph: { type: 'website', siteName: 'Univers Nibrace', locale: 'fr_SN', title: p.name, description, images: [img ? { url: img.src, alt: p.name } : '/partage.jpg'] } };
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
  const fiche = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || undefined,
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined, image: photos(p).map((i) => new URL(i.src, SITE).href),
    offers: { '@type': 'Offer', price: prix(p), priceCurrency: 'XOF', url: `${SITE}/produit/${p.slug}`, itemCondition: p.condition ? 'https://schema.org/' + ({ neuf: 'NewCondition', reconditionne: 'RefurbishedCondition' }[p.condition] || 'UsedCondition') : undefined, availability: 'https://schema.org/' + (p.available_quantity > 0 ? 'InStock' : 'OutOfStock') },
  };
  return <div className="page detail">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(fiche).replace(/</g, '\\u003c') }} />
    <Galerie p={p} />
    <div>
      <h1>{p.name}</h1>
      <Prix p={p} />
      {!sansRemise(p) && <p className="note">Prix étudiant accordé après <Link href="/etudiant">vérification de votre carte</Link>.</p>}
      <Actions p={p} />
      <p><a className="btn clair" href={`https://wa.me/?text=${encodeURIComponent(`${p.name} à ${fcfa(prix(p))} chez Univers Nibrace : ${SITE}/produit/${p.slug}`)}`} target="_blank" rel="noreferrer">Partager à un ami</a></p>
      <p className="note">Paiement : {PAIEMENTS}.</p>
      {p.description && <p>{p.description}</p>}
      <h2>Caractéristiques</h2>
      <dl>{specs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  </div>;
}
