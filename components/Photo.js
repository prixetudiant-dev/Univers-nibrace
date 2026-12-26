import { SUPABASE_URL } from '../lib/config.mjs';
import { pourClasse, optimisee } from '../lib/images.mjs';

// Photos livrées avec le site (nombre par produit), en attendant celles de la base :
// public/produits/slug.jpg, slug-2.jpg, slug-3.jpg…
const LOCALES = { 'dell-latitude-5300-2-en-1': 1, 'hp-elitebook-840-g7': 1, 'hp-elitebook-835-g7': 6, 'hp-elitebook-835-g8': 4, 'dell-latitude-3190-2-en-1': 5, 'acer-travelmate-spin': 4, 'hp-elitebook-840-g6': 2, 'hp-elitebook-x360-1030-g3': 4, 'hp-elitebook-x360-1030-g8': 5, 'casque-bluetooth-noir': 1, 'casque-logitech-h111': 1, 'macbook-pro-14-m1-pro-2021': 4, 'logitech-r400': 1, 'hub-usb-c-8-en-1': 1, 'boitier-orico-m2-usb-c': 1, 'iphone-13-128-go': 2,
  'haut-parleurs-hotmai-ht-919': 1, 'haut-parleurs-k2036': 1, 'casque-micro-usb': 1, 'casque-micro-jack': 1, 'casque-jiaminye': 1, 'routeur-tenda-f3': 1, 'lampadaire-solaire-camera-4g': 1, 'camera-solaire-4g': 1, 'hub-usb-c-11-en-1': 2, 'adaptateur-hdmi-vga': 1, 'cable-sata-usb': 1, 'table-appoint-ordinateur': 1, 'support-ordinateur-pliable': 1, 'box-tv-mx10': 1, 'mousse-nettoyante-handboss': 1, 'galaxy-tab-s6-lite-4g': 4,
  'antivirus-kaspersky-standard-4-appareils': 2, 'refroidisseur-ordinateur-portable-n88': 1, 'clavier-usb-kb-01': 1, 'dell-latitude-7400-tactile': 5,
  'chargeurs-dell-usb-c': 1, 'chargeurs-hp-classique': 1, 'chargeurs-hp-usb-c': 1, 'chargeurs-lenovo-classique': 1, 'chargeurs-lenovo-usb-c': 1, 'ipad-pro-11-m2': 1, 'ipad-pro-11-m5-cellular': 1, 'ipad-pro-12-9-a12z': 1, 'ipad-pro-12-9-m1-1to': 1, 'ipad-pro-12-9-m1-256go': 1, 'ipad-pro-13-m4-cellular': 1, 'ipad-pro-13-m4-wifi': 1,
  // Arrivage du 24 décembre 2026 : ordinateurs filmés en boutique.
  'macbook-pro-m1-pro-32go-512go': 5, 'macbook-air-m4-24go-512go': 5, 'dell-xps-13-9350-core-ultra-7': 5, 'hp-elite-x2-g8-i5-16go-256go': 5,
  // Arrivage du 25 décembre 2026 : ordinateurs filmés en boutique.
  'macbook-neo-8go-256go': 5, 'dell-latitude-7210-2-en-1-i7-16go-256go': 5, 'dell-latitude-7430-2-en-1-i7-16go-512go': 5,
  // Vente flash du 26 décembre 2026.
  'lenovo-thinkpad-11e-yoga-m3-8go-128go': 5, 'hp-elitebook-830-g8-i5-8go-256go': 5,
  // Arrivage du 18 décembre 2026 : accessoires, imprimantes, tablettes, ThinkBook.
  'dji-rs-5-combo': 1, 'dji-rs-5': 1, 'dji-mic-mini-2s': 1, 'samsung-t7-shield-4-to': 1, 'hollyland-lark-m2s-ultimate-combo': 1, 'imprimante-hp-laser-108w': 1, 'sandisk-extreme-pro-microsd-256-go': 1, 'imprimante-hp-laserjet-mfp-m141w': 1, 'sandisk-extreme-pro-ssd-2-to': 1, 'sandisk-extreme-playstation-2-to': 1, 'samsung-t7-shield-2-to': 1, 'sony-fe-70-200-mm-f2-8-gm-oss-ii': 1, 'dji-mic-mini-2': 1, 'lexar-sl300-2-to': 1, 'dji-mic-3': 1, 'lexar-sl500-2-to-magnetic-set': 1, 'sandisk-extreme-pro-sd-64-go': 1, 'imprimante-hp-officejet-pro-9730': 1, 'dji-osmo-pocket-4-standard-combo': 1, 'imprimante-hp-laserjet-pro-4103dw': 1, 'lenovo-thinkbook-14-g8-core-ultra-5': 1, 'imprimante-hp-color-laserjet-pro-m454dw': 1, 'sandisk-ultra-go-microsd-64-go': 1, 'imprimante-hp-laser-mfp-136w': 1, 'lemorele-wireless-video-extender-r1040': 1, 'sandisk-extreme-pro-microsd-128-go': 1, 'sandisk-extreme-pro-microsd-64-go': 1, 'dji-rs-3-mini': 1, 'sony-fx3-cinema-line-poignee-xlr': 1, 'sandisk-portable-ssd-1-to': 1, 'imprimante-hp-color-laser-mfp-178nw': 1, 'imprimante-hp-laserjet-m111a': 1, 'imprimante-hp-color-laserjet-pro-m182n': 1, 'sandisk-ultra-microsd-256-go': 1, 'dji-osmo-pocket-4p-vlog-combo': 1, 'imprimante-hp-officejet-pro-9720': 1, 'imprimante-hp-laserjet-pro-4103fdw': 1, 'imprimante-hp-color-laser-150a': 1, 'samsung-t7-shield-1-to': 1, 'dji-rs-4': 1, 'hollyland-lark-m2': 1, 'sandisk-portable-ssd-2-to': 1, 'dji-osmo-pocket-4p-standard-combo': 1, 'sandisk-extreme-pro-ssd-1-to': 1, 'lemorele-wireless-video-extender-r1030': 1, 'oteeto-tab-7': 1, 'oteeto-tab8-pro-max': 1, 'oteeto-tab77': 1, 'oteeto-k77': 1, 'oteeto-tab4': 1, 'oteeto-tab14-pro-stylus': 1, 'oteeto-k4': 1, 'oteeto-tab82-pro': 1, 'telzeal-p801-8-pouces': 1, 'telzeal-p701-7-pouces': 1, 'telzeal-p602-7-pouces': 1, 'telzeal-p600-7-pouces': 1, 'telzeal-p102-10-1-pouces': 1 };
// Vidéos livrées avec le site : public/produits/slug-muet.mp4 (sans son). Celles de la base les remplacent.
const VIDEOS_LOCALES = ['iphone-13-128-go', 'hp-elitebook-x360-1030-g8', 'acer-travelmate-spin-4go', 'galaxy-tab-s6-lite-4g'];
// Vidéos avec la voix : public/produits/slug.mp4.
const VIDEOS_AVEC_VOIX = ['macbook-pro-m1-pro-32go-512go', 'macbook-air-m4-24go-512go', 'dell-xps-13-9350-core-ultra-7', 'hp-elite-x2-g8-i5-16go-256go',
  'macbook-neo-8go-256go', 'dell-latitude-7210-2-en-1-i7-16go-256go', 'dell-latitude-7430-2-en-1-i7-16go-512go', 'lenovo-thinkpad-11e-yoga-m3-8go-128go', 'hp-elitebook-830-g8-i5-8go-256go'];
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
  if (base.length) return base;
  if (VIDEOS_AVEC_VOIX.includes(p.slug)) return [{ id: p.slug, src: `/produits/${p.slug}.mp4` }];
  return VIDEOS_LOCALES.includes(p.slug) ? [{ id: p.slug, src: `/produits/${p.slug}-muet.mp4` }] : [];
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
