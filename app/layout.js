import './globals.css';
import Link from 'next/link';
import { siFacebook, siInstagram, siTiktok } from 'simple-icons';
import { PanierProvider, LienPanier } from '../components/Panier';
import { RESEAUX, WHATSAPP_AFFICHE } from '../lib/config.mjs';
import { lienWhatsApp } from '../lib/outils.mjs';

const LOGOS = { Facebook: siFacebook, Instagram: siInstagram, TikTok: siTiktok };

export const metadata = {
  title: { default: 'Univers Nibrace, ordinateurs à prix étudiant à Dakar', template: '%s | Univers Nibrace' },
  description: "Ordinateurs portables garantis à la Médina, Dakar. 10 % de remise avec une carte d'étudiant vérifiée.",
};

export default function Layout({ children }) {
  return <html lang="fr"><body><PanierProvider>
    <header className="tete"><Link href="/" className="marque"><img src="/logo.png" alt="" width="38" height="36" />UNIVERS NIBRACE</Link><LienPanier /></header>
    <main>{children}</main>
    <footer><div>
      <h2>Une question ?</h2>
      <a className="btn" href={lienWhatsApp('Bonjour Univers Nibrace, ')}>WhatsApp {WHATSAPP_AFFICHE}</a>
      <nav aria-label="Réseaux sociaux">{RESEAUX.map(([n, u]) => <a key={n} className="btn blanc reseau" href={u} target="_blank" rel="noreferrer">
        {LOGOS[n] && <svg viewBox="0 0 24 24" width="20" height="20" fill={'#' + LOGOS[n].hex} aria-hidden="true"><path d={LOGOS[n].path} /></svg>}{n}
      </a>)}</nav>
      <p>Univers Nibrace, Médina, rue 37 angle Blaise Diagne, Dakar</p>
      <Link href="/equipe">Espace équipe</Link>
    </div></footer>
  </PanierProvider></body></html>;
}
