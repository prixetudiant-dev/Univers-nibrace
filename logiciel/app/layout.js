import './globals.css';
import { NOM } from '../lib/config.mjs';

export const metadata = {
  title: { default: `${NOM} – stock, factures, devis et dettes de votre boutique`, template: `%s | ${NOM}` },
  description: 'Logiciel de gestion de boutique au Sénégal : stock, ventes, factures, devis et dettes clients, sur votre téléphone.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icone-192.png', apple: '/icone-180.png' },
  appleWebApp: { capable: true, title: NOM, statusBarStyle: 'default' },
};
export const viewport = { themeColor: '#0B1F44', width: 'device-width', initialScale: 1 };

export default function Layout({ children }) {
  return <html lang="fr"><body>{children}</body></html>;
}
