import Link from 'next/link';
import { HORAIRES, MAPS, PAIEMENTS, REMISE, WHATSAPP_AFFICHE } from '../../lib/config.mjs';

export const metadata = { title: 'Conditions de vente', description: 'Prix, paiement, livraison, retour sous 24 heures et garantie de 6 mois chez Univers Nibrace, à la Médina, Dakar.' };

export default function Page() {
  return <div className="page etroite">
    <h1>Conditions de vente</h1>
    <p>Ces conditions s’appliquent à tous les achats chez Univers Nibrace, en boutique, sur ce site ou sur WhatsApp.</p>

    <section className="section">
      <h2>Retour sous 24 heures</h2>
      <p>Vous pouvez nous rapporter votre produit dans les 24 heures qui suivent l’achat ou la livraison :</p>
      <ul>
        <li>s’il ne correspond pas à ce que vous avez vu (photos, description, caractéristiques) ;</li>
        <li>ou s’il ne fonctionne pas.</li>
      </ul>
      <p>Prévenez-nous sur WhatsApp au {WHATSAPP_AFFICHE} et rapportez le produit en boutique, complet, avec sa facture.</p>
    </section>

    <section className="section">
      <h2>Garantie</h2>
      <p>Nos ordinateurs sont garantis 6 mois. La garantie est indiquée sur votre facture : gardez-la, elle vous sera demandée.</p>
    </section>

    <section className="section">
      <h2>Prix</h2>
      <p>Les prix sont affichés en francs CFA (FCFA). Le prix étudiant (−{REMISE} %) est accordé après vérification de votre <Link href="/etudiant">carte d’étudiant</Link> ; il ne s’applique pas aux téléphones.</p>
    </section>

    <section className="section">
      <h2>Commande, paiement et livraison</h2>
      <p>Vous commandez sur ce site, sur WhatsApp ou en boutique ; nous confirmons avec vous la disponibilité du produit. Paiement : {PAIEMENTS}. Nous livrons à Dakar : le délai et les frais de livraison vous sont confirmés au moment de la commande.</p>
    </section>

    <section className="section">
      <h2>Nous trouver</h2>
      <p>Univers Nibrace, Médina, rue 37 angle Blaise Diagne, Dakar (<a href={MAPS} target="_blank" rel="noreferrer">voir sur Google Maps</a>). Ouvert {HORAIRES.charAt(0).toLowerCase() + HORAIRES.slice(1)}. WhatsApp : {WHATSAPP_AFFICHE}.</p>
    </section>
  </div>;
}
