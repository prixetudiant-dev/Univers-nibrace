// L'adresse et la clé « publishable » sont publiques par nature (protégées par les règles RLS).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pqvsnvaqgkmxrdtcaquh.supabase.co';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_oQIAWrHHkddZdH51B5hKjw_RGdvpavx';
export const SITE = 'https://www.universnibrace.com';
export const WHATSAPP = '221785253932';
export const WHATSAPP_AFFICHE = '+221 78 525 39 32';
// Même numéro pour les appels.
export const TELEPHONE = '+221785253932';
export const RESEAUX = [
  ['Facebook', 'https://www.facebook.com/profile.php?id=254341861865406'],
  ['Instagram', 'https://www.instagram.com/univers_nibrace'],
  ['TikTok', 'https://www.tiktok.com/@universnibrace'],
];
// Catégorie « Smartphones » dans la base.
export const CATEGORIE_TELEPHONES = '1e88e28f-7f32-45e4-8366-5bff2aa291f1';
// Catégorie « Tablettes » dans la base.
export const CATEGORIE_TABLETTES = 'ee69399b-96ce-43a0-9ffb-cc8f22328472';
// Catégorie « Imprimantes » dans la base.
export const CATEGORIE_IMPRIMANTES = '0866aad4-0f85-48a9-a7fb-a5426beb0e4b';
// Itinéraire Google Maps vers la boutique.
// Position exacte de la boutique (donnée par le gérant).
export const GEO = { latitude: 14.683974, longitude: -17.452272 };
export const MAPS = `https://www.google.com/maps/search/?api=1&query=${GEO.latitude},${GEO.longitude}`;
export const ADRESSE = 'Médina, rue 37 angle Blaise Diagne, Dakar';
export const HORAIRES = 'Du lundi au samedi, de 9 h à 20 h';
export const REMISE = 10;
export const QTE_MAX = 5;
// Livraison : prix fixe à Dakar, à discuter ailleurs.
export const LIVRAISON_DAKAR = 2000;
export const PAIEMENTS = 'espèces en boutique, à la livraison, Wave ou Orange Money';
