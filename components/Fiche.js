import Link from 'next/link';
import { siWhatsapp } from 'simple-icons';
import Photo from './Photo';
import { BoutonAjouter } from './Panier';
import { fcfa, prix, prixEtudiant, sansRemise, lienWhatsApp } from '../lib/outils.mjs';
import { ordi } from '../lib/pages.mjs';

export const attribut = (p, cle) => p.product_attributes?.find((a) => a.key === cle)?.value;
export const ecran = (p) => [p.screen_inches && `${String(Number(p.screen_inches)).replace('.', ',')}"`, attribut(p, 'Écran')].filter(Boolean).join(' ');
export const memoire = (p) => [p.ram_gb && `${p.ram_gb} Go`, p.storage_gb && `${p.storage_type || ''} ${p.storage_gb} Go`.trim()].filter(Boolean).join(' · ');

export function Prix({ p }) {
  return <div className="prix">
    <strong>{fcfa(prix(p))}</strong>
    {p.promo_price_fcfa && <s>{fcfa(p.price_fcfa)}</s>}
    {!sansRemise(p) && <span className="etu">Étudiant : {fcfa(prixEtudiant(p))}</span>}
  </div>;
}

export function Actions({ p }) {
  return <div className="actions">
    <BoutonAjouter p={{ id: p.id, nom: p.name, prix: prix(p), dispo: p.available_quantity ?? 0, sansRemise: sansRemise(p) }} />
    <a className="btn whatsapp" href={lienWhatsApp(`Bonjour Univers Nibrace, je suis intéressé par : ${p.name} à ${fcfa(prix(p))}.`)}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={siWhatsapp.path} /></svg><span>WhatsApp</span></a>
  </div>;
}

export default function Fiche({ p }) {
  return <article className="fiche">
    <div className="haut">
      <Photo p={p} className="vignette" />
      <div className="infos">
        <h3><Link href={'/produit/' + p.slug}>{p.name}</Link></h3>
        {p.processor && <span>{p.processor}{p.cpu_generation && `, ${p.cpu_generation}`}</span>}
        <span>{memoire(p)}</span>
        <span>{ecran(p)}</span>
        {!ordi(p) && p.description && <span className="resume">{p.description}</span>}
        {p.warranty_months > 0 && <span className="garantie">Garantie {p.warranty_months} mois</span>}
      </div>
    </div>
    <Prix p={p} />
    <Actions p={p} />
  </article>;
}
