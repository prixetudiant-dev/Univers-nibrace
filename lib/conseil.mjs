// Conseils par métier : configuration minimale et modèles à viser.
const LEGER = ['HP EliteBook 830 / 840', 'Dell Latitude 5300 / 7400', 'Lenovo ThinkPad T490 / X1 Carbon'];
const TACTILE = ['Dell Latitude 5300 2-en-1', 'HP EliteBook x360', 'Lenovo ThinkPad Yoga'];
const COSTAUD = ['HP EliteBook 840 (16 Go)', 'Dell Latitude 5410 / 7410 (16 Go)', 'Lenovo ThinkPad T14 (16 Go)'];
const STATION = ['Dell Precision', 'HP ZBook', 'Lenovo ThinkPad série P'];
const simple = { ram: 8, stockage: 256, gen: 8, modeles: LEGER };
const pro = { ram: 16, stockage: 512, gen: 8, modeles: COSTAUD };
const graphique = { ram: 16, stockage: 512, gen: 8, gpu: true, modeles: STATION };

export const METIERS = [
  { id: 'etudiant', nom: 'Étudiant (cours, mémoire)', pourquoi: 'Pour Word, les recherches et les cours en ligne, 8 Go de mémoire suffisent. Pour l’architecture, la vidéo ou l’informatique, choisissez plutôt ce métier dans la liste.', ...simple },
  { id: 'secretariat', nom: 'Secrétariat, administration', pourquoi: 'Word, Excel, mails et visioconférence : un PC professionnel simple et fiable convient.', ...simple },
  { id: 'comptable', nom: 'Comptable, gestion, banque', pourquoi: 'Excel et les logiciels de comptabilité demandent un PC réactif, avec un SSD.', ...simple },
  { id: 'commercant', nom: 'Commerçant, gérant de boutique', pourquoi: 'Pour le stock, les factures et WhatsApp Web, inutile de payer plus cher.', ...simple },
  { id: 'commercial', nom: 'Commercial, métier de terrain', pourquoi: 'Vous vous déplacez : privilégiez un petit écran, léger à transporter.', ...simple, petit: true },
  { id: 'enseignant', nom: 'Enseignant, formateur', pourquoi: 'Un écran tactile est pratique pour annoter et présenter vos cours.', ...simple, modeles: TACTILE, tactile: true },
  { id: 'sante', nom: 'Santé (médecin, infirmier, pharmacie)', pourquoi: 'Dossiers et logiciels de gestion sont légers. Le tactile est un plus en consultation.', ...simple, modeles: TACTILE, tactile: true },
  { id: 'communication', nom: 'Journaliste, community manager', pourquoi: 'Rédaction, Canva et réseaux sociaux : 8 Go suffisent. Pour de la vidéo, choisissez « Monteur vidéo ».', ...simple },
  { id: 'developpeur', nom: 'Développeur, informaticien', pourquoi: 'Les outils de développement utilisent beaucoup de mémoire : visez 16 Go.', ...pro },
  { id: 'data', nom: 'Statisticien, analyste de données', pourquoi: 'Les gros fichiers se chargent en mémoire : 16 Go évitent les blocages.', ...pro },
  { id: 'graphiste', nom: 'Graphiste, photographe', pourquoi: 'Photoshop et Illustrator demandent 16 Go de mémoire et un bon écran Full HD.', ...pro },
  { id: 'video', nom: 'Monteur vidéo', pourquoi: 'Le montage demande une carte graphique dédiée et beaucoup d’espace.', ...graphique },
  { id: 'architecte', nom: 'Architecte, génie civil, 3D', pourquoi: 'AutoCAD 3D, Revit et ArchiCAD demandent une carte graphique dédiée.', ...graphique },
];

export const BUDGETS = [['Jusqu’à 150 000 F', 150000], ['Jusqu’à 200 000 F', 200000], ['Jusqu’à 250 000 F', 250000], ['Plus de 250 000 F', Infinity]];

export const besoin = (m) => [`${m.ram} Go de RAM`, `SSD ${m.stockage} Go`, `Intel Core i5, ${m.gen}e génération ou plus`, m.gpu && 'carte graphique dédiée', m.tactile && 'écran tactile de préférence', m.petit && '14 pouces maximum de préférence'].filter(Boolean);

// p : { ram, stockage, gen, gpu, tactile, pouces, prix, dispo }
export function convient(p, m, budget) {
  return p.dispo > 0 && p.ram >= m.ram && p.stockage >= m.stockage && p.gen >= m.gen && (!m.gpu || !!p.gpu) && p.prix <= budget;
}
export function conseiller(liste, m, budget) {
  const bonus = (p) => (m.tactile && p.tactile ? 1 : 0) + (m.petit && p.pouces && p.pouces <= 14 ? 1 : 0);
  return liste.filter((p) => convient(p, m, budget)).sort((a, b) => bonus(b) - bonus(a) || a.prix - b.prix).slice(0, 3);
}
