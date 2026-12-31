// Facture pro-forma : calculs partagés par la page et les tests.
export const TVA = 18;
export const VALIDITE_JOURS = 15;
export const QTE_PROFORMA = 99;
export const NINEA = '008322604';
export const RC = 'SN DKR 2021 A 1810';

export function totaux(lignes, avecTva) {
  const ht = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);
  const tva = avecTva ? Math.round((ht * TVA) / 100) : 0;
  return { ht, tva, ttc: ht + tva };
}

// Lignes modifiables par l'équipe. Le prix reste du texte pendant la saisie.
export const configuration = (p) => [
  [p.processor, p.cpu_generation].filter(Boolean).join(', '),
  p.ram_gb && `${p.ram_gb} Go RAM`,
  p.storage_gb && [`${p.storage_gb} Go`, p.storage_type].filter(Boolean).join(' '),
  p.screen_inches && `écran ${String(p.screen_inches).replace('.', ',')} pouces`,
].filter(Boolean).join(', ');
export const ligneEquipe = (p) => ({ id: p.id, ref: p.ref, nom: p.nom, config: p.config || '', prix: new Intl.NumberFormat('fr-FR').format(p.prix), prixSite: p.prix, quantite: 1 });
let libres = 0;
export const ligneLibre = () => ({ id: `libre-${++libres}`, ref: null, nom: '', config: '', prix: '', prixSite: null, quantite: 1 });
export function erreurLignes(lignes) {
  if (lignes.some((l) => !l.nom)) return 'Indiquez la désignation de chaque article.';
  const l = lignes.find((x) => !(x.prix > 0));
  return l ? `Indiquez un prix correct, en chiffres, pour : ${l.nom}.` : null;
}

export function numeroProforma(d = new Date(), hasard = Math.random()) {
  const p = (n) => String(n).padStart(2, '0');
  return `PF-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${String(Math.floor(hasard * 900) + 100)}`;
}

const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const D = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
function moins100(n) {
  if (n <= 16) return U[n];
  if (n < 20) return 'dix-' + U[n - 10];
  if (n < 70) { const r = n % 10; return D[Math.floor(n / 10)] + (r === 0 ? '' : r === 1 ? ' et un' : '-' + U[r]); }
  if (n < 80) return n === 71 ? 'soixante et onze' : 'soixante-' + moins100(n - 60);
  if (n === 80) return 'quatre-vingts';
  return 'quatre-vingt-' + moins100(n - 80);
}
function moins1000(n, final = true) {
  const c = Math.floor(n / 100), r = n % 100;
  let s = c === 0 ? '' : c === 1 ? 'cent' : U[c] + ' cent' + (r === 0 && final ? 's' : '');
  if (r) s += (s ? ' ' : '') + (final ? moins100(r) : moins100(r).replace(/vingts$/, 'vingt'));
  return s;
}
// Montant en toutes lettres (orthographe traditionnelle).
export function enLettres(n) {
  n = Math.floor(n);
  if (n === 0) return 'zéro';
  const parts = [];
  const mds = Math.floor(n / 1e9), mls = Math.floor((n % 1e9) / 1e6), mil = Math.floor((n % 1e6) / 1000), reste = n % 1000;
  if (mds) parts.push(moins1000(mds) + ' milliard' + (mds > 1 ? 's' : ''));
  if (mls) parts.push(moins1000(mls) + ' million' + (mls > 1 ? 's' : ''));
  if (mil) parts.push(mil === 1 ? 'mille' : moins1000(mil, false) + ' mille');
  if (reste) parts.push(moins1000(reste));
  return parts.join(' ');
}
