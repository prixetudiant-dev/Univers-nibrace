import Link from 'next/link';
import { PAIEMENTS, HORAIRES, WHATSAPP_AFFICHE, MAPS, LIVRAISON_DAKAR } from '../../lib/config.mjs';
import { fcfa, lienWhatsApp } from '../../lib/outils.mjs';

export const metadata = {
  title: 'Conditions de vente, garantie et retours',
  description: 'Garantie 6 mois sur les ordinateurs, retour sous 24 heures (échange ou remboursement), paiement à la livraison, Wave ou Orange Money. Univers Nibrace, Médina, Dakar.',
};

export default function Conditions() {
  return <div className="page texte">
    <h1>Conditions de vente</h1>
    <p>Ces conditions s’appliquent à tous les achats chez Univers Nibrace, en boutique, sur ce site ou sur WhatsApp.</p>

    <h2>Retour sous 24 heures</h2>
    <p>Vous pouvez nous rapporter un produit dans les <strong>24 heures</strong> qui suivent l’achat ou la livraison :</p>
    <ul>
      <li>s’il ne correspond pas à ce que vous avez vu sur le site, sur nos réseaux ou en boutique ;</li>
      <li>ou s’il ne fonctionne pas.</li>
    </ul>
    <p>Prévenez-nous d’abord sur <a href={lienWhatsApp('Bonjour Univers Nibrace, je souhaite retourner un produit acheté le ')}>WhatsApp ({WHATSAPP_AFFICHE})</a>, puis rapportez le produit en boutique avec tous ses accessoires. Nous vous proposons alors un <strong>échange ou un remboursement</strong>.</p>

    <h2>Garantie</h2>
    <p>Tous nos ordinateurs sont garantis <strong>6 mois</strong>. La durée de garantie de chaque produit est indiquée sur sa fiche. Gardez votre facture : elle sert de preuve d’achat.</p>

    <h2>Prix et paiement</h2>
    <p>Les prix sont indiqués en francs CFA (FCFA), hors frais de livraison. Paiement : {PAIEMENTS}.</p>

    <h2>Prix étudiant</h2>
    <p>La remise de 10 % est accordée après vérification de votre carte d’étudiant. Elle s’applique uniquement aux ordinateurs et ne se cumule pas avec un code revendeur. <Link href="/etudiant">En savoir plus.</Link></p>

    <h2>Commande et livraison</h2>
    <p>Les commandes passées sur le site sont confirmées sur WhatsApp. Vos articles sont réservés 48 heures. Livraison : {fcfa(LIVRAISON_DAKAR)} à Dakar. Hors de Dakar, le prix de la livraison se discute sur WhatsApp avant de confirmer la commande. Vous pouvez aussi retirer votre commande à la boutique.</p>

    <h2>Boutique</h2>
    <p>Univers Nibrace, Médina, rue 37 angle Blaise Diagne, Dakar (<a href={MAPS} target="_blank" rel="noreferrer">voir sur Google Maps</a>). {HORAIRES}.</p>
  </div>;
}
