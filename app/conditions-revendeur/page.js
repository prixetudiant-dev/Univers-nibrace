import Link from 'next/link';
import { WHATSAPP_AFFICHE } from '../../lib/config.mjs';
import { fcfa } from '../../lib/outils.mjs';
import { reglagesPublics } from '../../lib/supabase.mjs';
import { reglagesRevendeurs } from '../../lib/revendeurs.mjs';

export const metadata = { title: 'Conditions du programme revendeurs', description: 'Commission, ordinateurs concernés, retraits et règles du programme revendeurs Univers Nibrace.' };

export default async function Page() {
  const r = reglagesRevendeurs((await reglagesPublics()).revendeurs);
  return <div className="page texte">
    <h1>Conditions du programme revendeurs</h1>
    <h2>Inscription</h2>
    <p>L’inscription est gratuite. Univers Nibrace vérifie chaque demande et peut la refuser.</p>
    <h2>Commission</h2>
    <ul>
      <li>La commission standard est de <strong>{r.taux} %</strong> du prix réellement payé par le client, hors livraison. Le taux appliqué est celui en vigueur le jour de la commande.</li>
      <li>Elle concerne uniquement les ordinateurs. Les tablettes, téléphones, imprimantes, accessoires et autres produits n’en donnent pas.</li>
      <li>Elle devient disponible quand la commande est livrée et entièrement payée.</li>
      <li>Une commande annulée, retournée ou remboursée ne donne pas de commission. Si la commission était déjà payée, le montant est déduit de vos prochains gains.</li>
    </ul>
    <h2>À qui appartient la vente</h2>
    <ul>
      <li>La vente est à vous si le client commande sur universnibrace.com avec votre code, ou dans les {r.jours} jours après avoir ouvert votre lien, sur le même appareil.</li>
      <li>Si le client a ouvert plusieurs liens, le dernier compte. Le client peut changer ou effacer le code dans son panier.</li>
      <li>Un achat en boutique ou directement sur WhatsApp, sans commande sur le site, ne donne pas de commission.</li>
      <li>La remise étudiante ne se cumule pas avec un code revendeur.</li>
    </ul>
    <h2>Retraits</h2>
    <p>Vous pouvez demander un retrait à partir de {fcfa(r.retraitMin)}, par Wave, Orange Money ou virement bancaire. Univers Nibrace vérifie chaque demande avant de payer.</p>
    <h2>Règles à respecter</h2>
    <ul>
      <li>Les prix sont fixés par Univers Nibrace : ne promettez pas un autre prix ni une autre garantie.</li>
      <li>N’utilisez pas votre code pour vos propres achats, et n’envoyez pas de messages en masse à des personnes qui n’ont rien demandé.</li>
      <li>Une vente suspecte peut être bloquée le temps d’une vérification. En cas de fraude ou de non-respect de ces conditions, Univers Nibrace peut refuser une commission ou suspendre le compte.</li>
    </ul>
    <p>Une question ? Écrivez-nous sur WhatsApp au {WHATSAPP_AFFICHE}. <Link href="/devenir-revendeur">Devenir revendeur</Link></p>
  </div>;
}
