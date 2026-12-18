import { CATEGORIE_IMPRIMANTES, CATEGORIE_TABLETTES, CATEGORIE_TELEPHONES, CATEGORIES_ORDINATEURS } from './config.mjs';
import { prix, sansRemise } from './outils.mjs';

// Pages de recherche (Google) : chacune affiche les produits publiés qui correspondent.
export const tablette = (p) => p.category_id === CATEGORIE_TABLETTES;
// Un ordinateur : rangé dans une catégorie « Ordinateurs … », ou avec un processeur renseigné.
// Les tablettes ont un processeur mais ne sont pas des ordinateurs.
export const ordi = (p) => (CATEGORIES_ORDINATEURS.includes(p.category_id) || Boolean(p.processor)) && !tablette(p);
const imprimante = (p) => p.category_id === CATEGORIE_IMPRIMANTES;
// Caméras de surveillance, webcams… : repérées par leur nom, quelle que soit leur catégorie.
export const camera = (p) => /cam[ée]ra|webcam/i.test(p.name || '');
const ecranTactile = (p) => (p.product_attributes || []).some((a) => a.key === 'Écran' && /tactile/i.test(a.value));

export const PAGES = {
  'ordinateur-portable-dakar': {
    lien: 'Ordinateur portable', titre: 'Ordinateur portable à Dakar : prix et modèles',
    description: 'Ordinateurs portables HP, Dell, Acer et MacBook à Dakar, garantis 6 mois. Prix en FCFA, paiement à la livraison, boutique à la Médina.',
    intro: 'Voici tous nos ordinateurs portables avec leur prix en FCFA, du moins cher au plus cher. Ils sont garantis 6 mois et vous pouvez payer à la livraison.',
    conseils: ['Pour les cours et Internet, 8 Go de RAM suffisent. Pour la vidéo ou le design, prenez 16 Go.', 'Un disque SSD démarre bien plus vite qu’un disque dur classique.', 'Choisissez le clavier qui vous convient : AZERTY ou QWERTY.'],
    filtre: ordi,
  },
  'tablette-dakar': {
    lien: 'Tablettes', titre: 'Tablettes à Dakar : prix et modèles', sansConseil: true,
    description: 'Tablettes Samsung et autres à Dakar. Prix en FCFA, −10 % avec une carte d’étudiant, paiement à la livraison, boutique à la Médina.',
    intro: 'Voici nos tablettes avec leur prix en FCFA, de la moins chère à la plus chère. Le prix étudiant est accordé après vérification de votre carte.',
    conseils: ['Pour suivre vos cours partout, prenez une version 4G : elle fonctionne avec une carte SIM, sans Wi-Fi.', 'Pour prendre des notes à la main, choisissez un modèle compatible avec un stylet.', 'Regardez si la garantie est incluse : elle est indiquée sur chaque fiche.'],
    filtre: tablette,
  },
  'accessoires-dakar': {
    lien: 'Accessoires', titre: 'Accessoires informatiques à Dakar', sansConseil: true,
    description: 'Casques, chargeurs, hubs USB-C, haut-parleurs et routeurs à Dakar. Prix en FCFA, paiement à la livraison, boutique à la Médina.',
    intro: 'Voici tous nos accessoires avec leur prix en FCFA, du moins cher au plus cher. Le prix étudiant est accordé après vérification de votre carte.',
    conseils: ['Chargeur : envoyez-nous le modèle de votre ordinateur sur WhatsApp avant de commander.', 'Casque : vérifiez si votre ordinateur a une prise jack, sinon prenez un modèle USB ou Bluetooth.', 'Hub USB-C : votre ordinateur doit avoir un port USB-C qui gère l’affichage pour brancher un écran.'],
    filtre: (p) => !ordi(p) && !tablette(p) && p.category_id !== CATEGORIE_TELEPHONES && !imprimante(p) && !camera(p),
  },
  'camera-dakar': {
    lien: 'Caméras', titre: 'Caméras de surveillance à Dakar : prix et modèles', sansConseil: true,
    description: 'Caméras de surveillance 4G, solaires et Wi-Fi à Dakar. Prix en FCFA, paiement à la livraison, boutique à la Médina.',
    intro: 'Voici nos caméras avec leur prix en FCFA, de la moins chère à la plus chère. Vous les suivez en direct depuis votre téléphone.',
    conseils: ['Sans Wi-Fi sur place (champ, chantier, boutique), prenez une caméra 4G avec une carte SIM.', 'Sans électricité, une caméra solaire fonctionne de jour comme de nuit grâce à sa batterie.', 'Ajoutez une carte microSD pour garder les enregistrements.'],
    filtre: camera,
  },
  'imprimante-dakar': {
    lien: 'Imprimantes', titre: 'Imprimantes à Dakar : prix et modèles', sansConseil: true,
    description: 'Imprimantes à Dakar pour la maison, les études et le bureau. Commande sur WhatsApp, paiement à la livraison, boutique à la Médina.',
    intro: 'Dites-nous ce que vous imprimez (cours, photos, documents de bureau) et nous vous aidons à choisir.',
    conseils: ['Pour beaucoup de pages en noir, une imprimante laser revient souvent moins cher.', 'Pour les photos et la couleur, prenez plutôt un modèle à jet d’encre.', 'Avant d’acheter, comparez aussi le prix des cartouches ou du toner.'],
    filtre: imprimante,
  },
  'iphone-dakar': {
    lien: 'iPhone', titre: 'iPhone à Dakar : prix et modèles', telephone: true,
    description: 'iPhone en vente à Dakar. Prix affichés en FCFA, paiement à la livraison, Wave ou Orange Money. Boutique à la Médina.',
    intro: 'Voici les iPhone disponibles dans notre boutique de la Médina, avec leur prix en FCFA. Commandez en ligne ou sur WhatsApp.',
    conseils: ['Pour beaucoup de photos et de vidéos, prenez au moins 128 Go : la mémoire ne s’augmente pas ensuite.', 'À l’achat, vérifiez que l’ancien compte iCloud a bien été retiré.', 'Regardez l’état de la batterie dans Réglages, puis Batterie.'],
    filtre: (p) => sansRemise(p) && /iphone/i.test(p.name),
  },
  'pc-portable-etudiant-dakar': {
    lien: 'PC portable étudiant', titre: 'PC portable étudiant pas cher à Dakar',
    description: 'PC portables pour étudiants à Dakar, garantis 6 mois. 10 % de remise avec une carte d’étudiant vérifiée. Boutique à la Médina.',
    intro: 'Cours, exposés, recherches, mémoire : voici nos ordinateurs les plus accessibles, du moins cher au plus cher. Le prix étudiant affiché est accordé après vérification de votre carte.',
    conseils: ['Pour la bureautique et Internet, 8 Go de RAM et un SSD suffisent.', 'Pour programmer ou faire du design, visez plutôt 16 Go de RAM.', 'Pour prendre des notes, regardez les modèles tactiles.'],
    filtre: (p) => ordi(p) && prix(p) <= 220000,
  },
  'macbook-dakar': {
    lien: 'MacBook', titre: 'MacBook à Dakar',
    description: 'MacBook en vente à Dakar, garantis 6 mois. Prix affichés en FCFA, commande sur WhatsApp, boutique à la Médina.',
    intro: 'Voici les MacBook disponibles dans notre boutique de la Médina, garantis 6 mois. Vous pouvez venir les essayer avant d’acheter.',
    conseils: ['Les puces Apple (M1 et suivantes) sont rapides et consomment peu.', 'La mémoire et le stockage ne s’augmentent pas ensuite : choisissez-les dès l’achat.', 'Vérifiez que vos logiciels existent sur Mac, surtout ceux demandés par votre école.'],
    filtre: (p) => ordi(p) && /^apple$/i.test(p.brand || ''),
  },
  'ipad-dakar': {
    lien: 'iPad', titre: 'iPad Pro à Dakar',
    description: 'iPad Pro neufs et d’occasion premium à Dakar, avec stylets, claviers et étuis. Commande sur WhatsApp, boutique à la Médina.',
    intro: 'Nos iPad Pro, neufs ou d’occasion premium, du moins cher au plus cher. Vous pouvez venir les essayer dans notre boutique de la Médina.',
    conseils: ['Pour prendre des notes et dessiner, choisissez un modèle compatible avec l’Apple Pencil.', 'Les puces M1 et suivantes sont compatibles avec Apple Intelligence.', 'Les modèles « Cellular » acceptent une carte SIM ou une eSIM pour Internet partout.'],
    accessoires: { image: '/visuels/accessoires-ipad.jpg', texte: 'Stylets (Apple Pencil, Goui), claviers Magic Keyboard et étuis : nous avons des accessoires pour tous les iPad. Demandez-nous le prix pour votre modèle.' },
    filtre: (p) => /^ipad/i.test(p.name),
  },
  'hp-elitebook-dakar': {
    lien: 'HP EliteBook', titre: 'HP EliteBook à Dakar',
    description: 'HP EliteBook en vente à Dakar, garantis 6 mois. Prix affichés en FCFA, commande sur WhatsApp, boutique à la Médina.',
    intro: 'Les EliteBook sont les ordinateurs professionnels de HP. Comparez ici les modèles disponibles dans notre boutique de la Médina.',
    conseils: ['Plus le numéro G est élevé (G6, G7, G8), plus le modèle est récent.', 'Les 830 et 835 font 13,3 pouces, les 840 font 14 pouces.', 'Les modèles x360 ont un écran tactile qui pivote.'],
    filtre: (p) => ordi(p) && /elitebook/i.test(p.name),
  },
  'pc-tactile-dakar': {
    lien: 'PC tactile', titre: 'PC portable tactile à Dakar',
    description: 'PC portables tactiles à Dakar, garantis 6 mois. Prix affichés en FCFA, commande sur WhatsApp, boutique à la Médina.',
    intro: 'Un écran tactile sert à naviguer, lire et annoter plus facilement. Sur les modèles 2-en-1, il pivote pour utiliser le PC comme une tablette.',
    conseils: ['Un écran de 11,6 pouces se transporte partout, un 13,3 pouces est plus confortable pour écrire.', 'Pour plusieurs logiciels à la fois, prenez au moins 8 Go de RAM.', 'Avant d’acheter un stylet, demandez-nous s’il est compatible avec le modèle.'],
    filtre: (p) => ordi(p) && ecranTactile(p),
  },
};

export const produitsDe = (page, liste) => liste.filter(page.filtre).sort((a, b) => prix(a) - prix(b));
