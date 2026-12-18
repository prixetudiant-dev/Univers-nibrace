import { SUPABASE_URL } from '../lib/config.mjs';
import { pourClasse, optimisee } from '../lib/images.mjs';

// Photos livrées avec le site (nombre par produit), en attendant celles de la base :
// public/produits/slug.jpg, slug-2.jpg, slug-3.jpg…
const LOCALES = { 'dell-latitude-5300-2-en-1': 1, 'hp-elitebook-840-g7': 1, 'hp-elitebook-835-g7': 6, 'hp-elitebook-835-g8': 4, 'dell-latitude-3190-2-en-1': 5, 'acer-travelmate-spin': 4, 'hp-elitebook-840-g6': 2, 'hp-elitebook-x360-1030-g3': 4, 'hp-elitebook-x360-1030-g8': 5, 'casque-bluetooth-noir': 1, 'casque-logitech-h111': 1, 'macbook-pro-14-m1-pro-2021': 4, 'logitech-r400': 1, 'hub-usb-c-8-en-1': 1, 'boitier-orico-m2-usb-c': 1, 'iphone-13-128-go': 2,
  'haut-parleurs-hotmai-ht-919': 1, 'haut-parleurs-k2036': 1, 'casque-micro-usb': 1, 'casque-micro-jack': 1, 'casque-jiaminye': 1, 'routeur-tenda-f3': 1, 'lampadaire-solaire-camera-4g': 1, 'camera-solaire-4g': 1, 'hub-usb-c-11-en-1': 2, 'adaptateur-hdmi-vga': 1, 'cable-sata-usb': 1, 'table-appoint-ordinateur': 1, 'support-ordinateur-pliable': 1, 'box-tv-mx10': 1, 'mousse-nettoyante-handboss': 1, 'galaxy-tab-s6-lite-4g': 4,
  'antivirus-kaspersky-standard-4-appareils': 2, 'refroidisseur-ordinateur-portable-n88': 1, 'clavier-usb-kb-01': 1, 'dell-latitude-7400-tactile': 5,
  'chargeurs-dell-usb-c': 1, 'chargeurs-hp-classique': 1, 'chargeurs-hp-usb-c': 1, 'chargeurs-lenovo-classique': 1, 'chargeurs-lenovo-usb-c': 1, 'ipad-pro-11-m2': 1, 'ipad-pro-11-m5-cellular': 1, 'ipad-pro-12-9-a12z': 1, 'ipad-pro-12-9-m1-1to': 1, 'ipad-pro-12-9-m1-256go': 1, 'ipad-pro-13-m4-cellular': 1, 'ipad-pro-13-m4-wifi': 1 };
// Vidéos livrées avec le site : public/produits/slug-muet.mp4 (sans son). Celles de la base les remplacent.
const VIDEOS_LOCALES = ['iphone-13-128-go', 'hp-elitebook-x360-1030-g8', 'acer-travelmate-spin-4go', 'galaxy-tab-s6-lite-4g'];
// Versions d'un même modèle qui partagent les mêmes photos.
const MODELE = { 'acer-travelmate-spin-4go': 'acer-travelmate-spin', 'acer-travelmate-spin-8go': 'acer-travelmate-spin', 'hp-elitebook-840-g6-16go-512go': 'hp-elitebook-840-g6',
  'chargeur-dell-usb-c-65w': 'chargeurs-dell-usb-c', 'chargeur-dell-usb-c-90w': 'chargeurs-dell-usb-c', 'chargeur-dell-usb-c-130w': 'chargeurs-dell-usb-c',
  'chargeur-hp-classique-65w': 'chargeurs-hp-classique', 'chargeur-hp-classique-120w': 'chargeurs-hp-classique', 'chargeur-hp-classique-150w': 'chargeurs-hp-classique', 'chargeur-hp-classique-200w': 'chargeurs-hp-classique',
  'chargeur-hp-usb-c-65w': 'chargeurs-hp-usb-c', 'chargeur-hp-usb-c-90w': 'chargeurs-hp-usb-c',
  'chargeur-lenovo-classique-90w': 'chargeurs-lenovo-classique', 'chargeur-lenovo-classique-170w': 'chargeurs-lenovo-classique', 'chargeur-lenovo-classique-230w': 'chargeurs-lenovo-classique',
  'chargeur-lenovo-usb-c-65w': 'chargeurs-lenovo-usb-c', 'chargeur-lenovo-usb-c-100w': 'chargeurs-lenovo-usb-c', 'ipad-pro-m2-11-256go': 'ipad-pro-11-m2', 'ipad-pro-2025-m5-11-cellular-256go': 'ipad-pro-11-m5-cellular', 'ipad-pro-a12z-12-9-128go': 'ipad-pro-12-9-a12z', 'ipad-pro-m1-12-9-1to': 'ipad-pro-12-9-m1-1to', 'ipad-pro-m1-12-9-256go': 'ipad-pro-12-9-m1-256go', 'ipad-pro-2024-m4-13-cellular-256go': 'ipad-pro-13-m4-cellular', 'ipad-pro-2024-m4-13-wifi-256go': 'ipad-pro-13-m4-wifi' };

export function photos(p) {
  const base = [...(p.product_images || [])].sort((a, b) => a.sort_order - b.sort_order);
  if (base.length) return base.map((i) => ({ src: `${SUPABASE_URL}/storage/v1/object/public/product-images/${i.storage_path}`, alt: i.alt_text || p.name }));
  const nom = MODELE[p.slug] || p.slug;
  return Array.from({ length: LOCALES[nom] || 0 }, (_, i) => ({ src: `/produits/${nom}${i ? '-' + (i + 1) : ''}.jpg`, alt: i ? `${p.name}, photo ${i + 1}` : p.name }));
}

export const videos = (p) => [...(p.product_videos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  .map((v) => ({ id: v.id, src: `${SUPABASE_URL}/storage/v1/object/public/product-videos/${v.storage_path}` }));

const videosFiche = (p) => {
  const base = videos(p);
  return base.length || !VIDEOS_LOCALES.includes(p.slug) ? base : [{ id: p.slug, src: `/produits/${p.slug}-muet.mp4` }];
};

// « prioritaire » : photo visible dès l'ouverture de la page, chargée tout de suite (plus rapide sur mobile).
export default function Photo({ p, className, prioritaire }) {
  const [une] = photos(p);
  return une ? <img className={className} {...pourClasse(une.src, className)} alt={une.alt} loading={prioritaire ? 'eager' : 'lazy'} fetchPriority={prioritaire ? 'high' : undefined} decoding="async" />
    : <div className={className + ' sans-photo'}>Photo à venir</div>;
}

export function Galerie({ p }) {
  const autres = photos(p).slice(1);
  return <div className="galerie">
    <Photo p={p} className="grande" prioritaire />
    {videosFiche(p).map((v) => <video key={v.src} className="grande video" src={v.src} poster={photos(p)[0] && optimisee(photos(p)[0].src, 828)} controls playsInline preload="none" aria-label={`Vidéo : ${p.name}`} />)}
    {autres.map((i) => <img key={i.src} className="grande" {...pourClasse(i.src, 'grande')} alt={i.alt} loading="lazy" decoding="async" />)}
  </div>;
}
