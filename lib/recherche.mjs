// Recherche de produits : sans accents ni majuscules, chaque mot doit apparaître quelque part dans la fiche.
export const normaliser = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const texte = (p) => normaliser([p.name, p.brand, p.model, p.description, p.processor, p.cpu_generation, p.gpu,
  p.ram_gb && p.ram_gb + ' go', p.storage_gb && p.storage_gb + ' go', p.storage_type,
  ...(p.product_attributes || []).map((a) => a.value)].filter(Boolean).join(' '));

export function rechercher(liste, q) {
  const mots = normaliser(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!mots.length) return [];
  return liste.filter((p) => { const t = texte(p); return mots.every((m) => t.includes(m)); });
}
