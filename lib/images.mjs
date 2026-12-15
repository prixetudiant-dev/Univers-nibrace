// Photos allégées : on passe par l'optimiseur d'images de Next.js (Vercel),
// qui redimensionne et convertit en WebP/AVIF selon le téléphone du client.
// Les largeurs doivent faire partie de deviceSizes/imageSizes (valeurs par défaut de Next).
export const QUALITE = 75;

export const optimisee = (src, largeur) => `/_next/image?url=${encodeURIComponent(src)}&w=${largeur}&q=${QUALITE}`;

// Renvoie src + srcSet + sizes à étaler sur une balise <img>.
export function attributsImage(src, largeurs, sizes) {
  if (!src || src.startsWith('data:')) return { src };
  return {
    src: optimisee(src, largeurs[largeurs.length - 1]),
    srcSet: largeurs.map((w) => `${optimisee(src, w)} ${w}w`).join(', '),
    sizes,
  };
}

// Tailles d'affichage, d'après globals.css.
export const FORMATS = {
  // .vignette : 120 px sur mobile, ~400 px dans la grille à partir de 700 px.
  vignette: { largeurs: [256, 640, 828], sizes: '(min-width: 700px) 400px, 120px' },
  // .tuile de la vitrine (accueil, grand écran) : ~230 px.
  image: { largeurs: [256, 640], sizes: '240px' },
  // .grande : pleine largeur sur la fiche produit.
  grande: { largeurs: [640, 828, 1080], sizes: '(min-width: 900px) 600px, 100vw' },
};

export const pourClasse = (src, classe) => {
  const f = FORMATS[classe] || FORMATS.grande;
  return attributsImage(src, f.largeurs, f.sizes);
};
