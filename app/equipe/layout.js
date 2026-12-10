// Espace équipe = application « UN Gestion » installable sur le téléphone.
export const metadata = {
  manifest: '/gestion.webmanifest',
  appleWebApp: { capable: true, title: 'UN Gestion', statusBarStyle: 'black-translucent' },
  icons: { apple: '/gestion-180.png' },
  robots: { index: false },
};
export const viewport = { themeColor: '#0B1F44' };

export default function Layout({ children }) { return children; }
