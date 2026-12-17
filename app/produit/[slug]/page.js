import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Galerie, photos } from '../../../components/Photo';
import { Prix, Actions } from '../../../components/Fiche';
import { MePrevenir } from '../../../components/Rappels';
import { fcfa, prix, sansRemise } from '../../../lib/outils.mjs';
import { SITE, PAIEMENTS, LIVRAISON_DAKAR } from '../../../lib/config.mjs';
import { ordi, tablette, PAGES } from '../../../lib/pages.mjs';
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
  const base = [
    ['Processeur', [p.processor, p.cpu_generation].filter(Boolean).join(', ')],
    ['Mémoire RAM', p.ram_gb && `${p.ram_gb} Go`],
    ['Stockage', p.storage_gb && `${p.storage_type || ''} ${p.storage_gb} Go`.trim()],
    ['Taille d’écran', p.screen_inches && `${String(Number(p.screen_inches)).replace('.', ',')} pouces`],
    ['État', ETATS[p.condition]],
    ['Garantie', p.warranty_months && `${p.warranty_months} mois`],
  ].filter(([, v]) => v);
  // Un attribut qui porte le même nom qu'une ligne déjà affichée (ex. « Stockage : extensible à 512 Go ») la complète au lieu d'être répété.
  const specs = [...base];
  for (const a of (p.product_attributes || []).filter((x) => x.key !== 'Provenance' && x.value)) {
    const cle = a.key === 'Mémoire' ? 'Type de mémoire' : a.key;
    const deja = specs.find(([k]) => k === cle);
    if (deja) deja[1] = `${deja[1]} (${a.value.charAt(0).toLowerCase() + a.value.slice(1)})`;
    else specs.push([cle, a.value]);
  }
  const fiche = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || undefined,
    brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined, image: photos(p).map((i) => new URL(i.src, SITE).href),
    offers: { '@type': 'Offer', price: prix(p), priceCurrency: 'XOF', url: `${SITE}/produit/${p.slug}`, itemCondition: p.condition ? 'https://schema.org/' + ({ neuf: 'NewCondition', reconditionne: 'RefurbishedCondition' }[p.condition] || 'UsedCondition') : undefined, availability: 'https://schema.org/' + (p.available_quantity > 0 ? 'InStock' : 'OutOfStock'),
      seller: { '@type': 'Organization', name: 'Univers Nibrace', url: SITE },
      // Livraison à Dakar (hors Dakar, prix à discuter) et retour sous 24 heures en boutique (voir /conditions).
      shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: LIVRAISON_DAKAR, currency: 'XOF' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'SN', addressRegion: 'Dakar' } },
      hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'SN', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 1, returnMethod: 'https://schema.org/ReturnInStore' } },
  };
  // Fil d'Ariane lu par Google : Accueil › rayon › produit.
  const rayon = ordi(p) ? 'ordinateur-portable-dakar' : tablette(p) ? 'tablette-dakar' : Object.keys(PAGES).find((k) => k !== 'ordinateur-portable-dakar' && k !== 'tablette-dakar' && PAGES[k].filtre?.(p));
  const ariane = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { name: 'Accueil', item: SITE + '/' }, rayon && { name: PAGES[rayon].lien, item: `${SITE}/ordinateurs/${rayon}` }, { name: p.name, item: `${SITE}/produit/${p.slug}` },
  ].filter(Boolean).map((e, i) => ({ '@type': 'ListItem', position: i + 1, ...e })) };
  return <div className="page detail">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([fiche, ariane]).replace(/</g, '\\u003c') }} />
    <Galerie p={p} />
    <div>
      <h1>{p.name}</h1>
      <Prix p={p} />
      {!sansRemise(p) && <p className="note">Prix étudiant accordé après <Link href="/etudiant">vérification de votre carte</Link>.</p>}
      <Actions p={p} />
      <MePrevenir produit={p.id} epuise={!(p.available_quantity > 0)} />
      <p><a className="btn clair" href={`https://wa.me/?text=${encodeURIComponent(`${p.name} à ${fcfa(prix(p))} chez Univers Nibrace : ${SITE}/produit/${p.slug}`)}`} target="_blank" rel="noreferrer">Partager à un ami</a></p>
      <p className="note">Paiement : {PAIEMENTS}.</p>
      {p.description && <p>{p.description}</p>}
      <h2>Caractéristiques</h2>
      <dl>{specs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  </div>;
}
