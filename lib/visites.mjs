// Dakar est à l'heure UTC toute l'année.
export const jour = (d = new Date()) => d.toISOString().slice(0, 10);
export const jourAvant = (j, n) => jour(new Date(Date.parse(j) - n * 86400000));
export const robot = (agent) => !agent || /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i.test(agent);

// Lignes { jour, visiteurs, nouveaux } → chiffres affichés.
export function resume(lignes, ici = jour()) {
  const par = new Map(lignes.map((l) => [l.jour, l.visiteurs]));
  const le = (n) => par.get(jourAvant(ici, n)) || 0;
  const somme = (n) => Array.from({ length: n }, (_, i) => le(i)).reduce((a, b) => a + b, 0);
  return { aujourdhui: le(0), hier: le(1), semaine: somme(7), mois: somme(30), total: lignes.reduce((a, l) => a + l.nouveaux, 0),
    jours: Array.from({ length: 14 }, (_, i) => [jourAvant(ici, i), le(i)]) };
}
