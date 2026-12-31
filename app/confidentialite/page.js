import { WHATSAPP_AFFICHE } from '../../lib/config.mjs';

export const metadata = { title: 'Confidentialité', description: 'Quelles informations Univers Nibrace reçoit, pourquoi, et comment demander leur suppression.' };

export default function Page() {
  return <div className="page etroite">
    <h1>Vos données personnelles</h1>
    <p>Univers Nibrace ne demande que les informations nécessaires pour vous servir, et ne les vend à personne.</p>

    <section className="section">
      <h2>Ce que nous recevons</h2>
      <ul>
        <li><strong>Commandes :</strong> votre nom, votre numéro de téléphone et votre adresse de livraison, pour préparer et livrer votre commande.</li>
        <li><strong>Carte d’étudiant :</strong> votre nom, votre école, votre téléphone et la photo de votre carte, uniquement pour vérifier votre droit au prix étudiant. Seule l’équipe chargée de la vérification voit la photo.</li>
        <li><strong>Rappels (si vous vous inscrivez) :</strong> votre prénom, votre email, votre numéro WhatsApp ou l’autorisation de notification de votre navigateur, les produits que vous suivez et une copie de votre panier, pour vous envoyer nos nouveautés, nos promos et vos rappels. Désinscription en un clic depuis chaque message ou sur la page <a href="/rappels">Mes rappels</a> : vos adresses sont alors effacées.</li>
        <li><strong>Revendeurs (si vous vous inscrivez) :</strong> votre nom, votre numéro WhatsApp, votre email, votre ville et votre quartier, puis vos coordonnées de paiement quand vous demandez un retrait. Si un client commande avec votre code, vous voyez le numéro et le montant de la commande, jamais son nom ni son téléphone.</li>
        <li><strong>Assistance à distance :</strong> votre téléphone, la description de votre problème et l’identifiant de connexion que vous nous donnez, pour vous dépanner. Le technicien n’accède à votre ordinateur qu’avec votre accord.</li>
      </ul>
    </section>

    <section className="section">
      <h2>Sur votre appareil</h2>
      <p>Votre panier est gardé dans votre navigateur, pas chez nous. Si vous arrivez par le lien d’un revendeur, son code est gardé 30 jours au plus dans un cookie pour lui attribuer votre commande ; vous pouvez l’effacer dans le panier. Nous comptons les visites du site sans savoir qui vous êtes : chaque téléphone ou ordinateur compte une seule fois par jour. Nous n’utilisons pas de publicité ciblée sur ce site.</p>
    </section>

    <section className="section">
      <h2>Vos droits</h2>
      <p>Vous pouvez demander à voir, corriger ou supprimer vos informations à tout moment sur WhatsApp au {WHATSAPP_AFFICHE}.</p>
    </section>
  </div>;
}
