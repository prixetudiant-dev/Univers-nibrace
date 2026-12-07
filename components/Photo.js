import { SUPABASE_URL } from '../lib/config.mjs';

// Photos provisoires livrées avec le site, en attendant celles de la base.
const LOCALES = new Set(['dell-latitude-5300-2-en-1', 'hp-elitebook-840-g7']);

export default function Photo({ p, className }) {
  const img = [...(p.product_images || [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  const src = img ? `${SUPABASE_URL}/storage/v1/object/public/product-images/${img.storage_path}`
    : LOCALES.has(p.slug) ? `/produits/${p.slug}.jpg` : null;
  return src ? <img className={className} src={src} alt={img?.alt_text || p.name} loading="lazy" />
    : <div className={className + ' sans-photo'}>Photo à venir</div>;
}
