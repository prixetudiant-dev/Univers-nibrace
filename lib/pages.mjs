import { prix } from './outils.mjs';

// Pages de recherche (Google) : chacune affiche les produits publiés qui correspondent.
const ordi = (p) => Boolean(p.processor);
const ecranTactile = (p) => (p.product_attributes || []).some((a) => a.key === 'Écran' && /tactile/i.test(a.value));

export const PAGES = {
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
