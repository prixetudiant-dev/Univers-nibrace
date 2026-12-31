import './globals.css';
import Link from 'next/link';
import { siFacebook, siInstagram, siTiktok, siWhatsapp } from 'simple-icons';
import { PanierProvider, LienPanier } from '../components/Panier';
import Onglets from '../components/Onglets';
import Visite from '../components/Visite';
import Parrain from '../components/Parrain';
import { RappelsProvider, BlocRappels } from '../components/Rappels';
import Retour from '../components/Retour';
import { SITE, RESEAUX, WHATSAPP_AFFICHE, TELEPHONE, MAPS } from '../lib/config.mjs';
import { lienWhatsApp } from '../lib/outils.mjs';
import { PAGES } from '../lib/pages.mjs';
import { NINEA, RC } from '../lib/proforma.mjs';
import { reglagesPublics } from '../lib/supabase.mjs';
import { adresse, annonce, horaires } from '../lib/reglages.mjs';
import { reglagesRevendeurs } from '../lib/revendeurs.mjs';

const LOGOS = { Facebook: siFacebook, Instagram: siInstagram, TikTok: siTiktok };

export const metadata = {
  metadataBase: new URL(SITE),
  verification: { google: ['F7JfUheZYnUwUCS3LL8vBmrjC-O7Ht3S8IQs4IGFwIc', 'd47DMpeU3Z6VNERmbGu280dvC86U8pLdAmQsBLVeLf8'] },
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: 'Univers Nibrace', locale: 'fr_SN', images: [{ url: '/partage.jpg', width: 1200, height: 630, alt: 'Univers Nibrace, ordinateurs à prix étudiant' }] },
  twitter: { card: 'summary_large_image' },
  title: { default: 'Univers Nibrace, ordinateurs et iPhone à Dakar', template: '%s | Univers Nibrace' },
  description: "Ordinateurs portables garantis 6 mois, iPhone et accessoires à la Médina, Dakar. Paiement à la livraison, Wave ou Orange Money.",
};

export default async function Layout({ children }) {
  const r = await reglagesPublics();
  const message = annonce(r.annonce), h = horaires(r.boutique);
  return <html lang="fr"><body><RappelsProvider actif={r.rappels_public?.actif === true}><PanierProvider>
    <header className="tete"><Link href="/" className="marque"><img src="/logo.png" alt="" width="38" height="36" />UNIVERS NIBRACE</Link><div className="tete-droite"><Link href="/recherche" className="lien-recherche" aria-label="Rechercher un produit"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg><span>Rechercher</span></Link><LienPanier /></div></header>
    {message && <p className="annonce" role="status">{message}</p>}
    <Onglets />
    <Visite />
    <Parrain />
    <Retour />
    <main>{children}</main>
    <footer><div>
      <h2>Une question ?</h2>
      <a className="btn whatsapp" href={lienWhatsApp('Bonjour Univers Nibrace, ')}><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={siWhatsapp.path} /></svg>WhatsApp {WHATSAPP_AFFICHE}</a> <a className="btn blanc" href={'tel:' + TELEPHONE}>Appeler</a>
      <BlocRappels />
      <nav aria-label="Réseaux sociaux">{RESEAUX.map(([n, u]) => <a key={n} className="btn blanc reseau" href={u} target="_blank" rel="noreferrer">
        {LOGOS[n] && <svg viewBox="0 0 24 24" width="20" height="20" fill={'#' + LOGOS[n].hex} aria-hidden="true"><path d={LOGOS[n].path} /></svg>}{n}
      </a>)}</nav>
      <nav aria-label="Nos produits"><Link href="/assistance">Assistance à distance</Link><Link href="/proforma">Facture pro-forma</Link>{Object.entries(PAGES).map(([n, c]) => <Link key={n} href={'/ordinateurs/' + n}>{c.lien}</Link>)}</nav>
      <p>Univers Nibrace, {adresse(r.boutique)} · <a href={MAPS} target="_blank" rel="noreferrer">Voir sur Google Maps</a><br />Ouvert {h.charAt(0).toLowerCase() + h.slice(1)}<br />RC : {RC} · NINEA : {NINEA}</p>
      <nav aria-label="Informations"><Link href="/conditions">Conditions de vente, garantie et retours</Link><Link href="/confidentialite">Confidentialité</Link></nav>
      <nav aria-label="Revendeurs et équipe">{reglagesRevendeurs(r.revendeurs).actif && <Link href="/devenir-revendeur">Devenir revendeur</Link>}<Link href="/revendeur" prefetch={false}>Espace revendeur</Link><Link href="/equipe">Espace équipe</Link></nav>
    </div></footer>
  </PanierProvider></RappelsProvider></body></html>;
}
