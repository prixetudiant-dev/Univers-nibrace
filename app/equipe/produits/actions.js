'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base, deposerPhoto, effacerPhoto, effacerVideo, lienDepotVideo, videoPresente } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { enSlug, entier, estUuid, texte, typeImage, typeVideo } from '../../../lib/outils.mjs';

async function tenter(appel) {
  try { return { valeur: await appel() }; } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('gestion produit', e.message);
    if (e.statut === 409) return { erreur: 'Un produit porte déjà ce nom.' };
    return { erreur: e.message === 'NON_AUTORISE' ? 'Votre compte n’a pas ce droit.' : 'Non enregistré. Réessayez.' };
  }
}

const ok = (message) => { revalidatePath('/', 'layout'); return { ok: message }; };

export async function enregistrer(_a, f) {
  const { jeton } = await exiger('catalogue');
  const id = f.get('id');
  if (id && !estUuid(id)) return { erreur: 'Produit introuvable.' };
  const p = {
    name: texte(f.get('name'), 120), brand: texte(f.get('brand'), 60) || null, description: texte(f.get('description'), 3000) || null,
    category_id: estUuid(f.get('category_id')) ? f.get('category_id') : null,
    price_fcfa: entier(f.get('price_fcfa')), promo_price_fcfa: entier(f.get('promo_price_fcfa')),
    processor: texte(f.get('processor'), 100) || null, cpu_generation: texte(f.get('cpu_generation'), 60) || null,
    ram_gb: entier(f.get('ram_gb')), storage_gb: entier(f.get('storage_gb')),
    storage_type: ['SSD', 'HDD', 'SSD+HDD', 'eMMC'].includes(f.get('storage_type')) ? f.get('storage_type') : null,
    screen_inches: texte(f.get('screen_inches'), 5).replace(',', '.') || null,
    condition: ['neuf', 'reconditionne', 'occasion'].includes(f.get('condition')) ? f.get('condition') : null,
    warranty_months: entier(f.get('warranty_months')),
  };
  if (p.name.length < 3 || !enSlug(p.name)) return { erreur: 'Indiquez le nom du produit.' };
  if (!(p.price_fcfa > 0)) return { erreur: 'Indiquez un prix en chiffres (exemple : 190000).' };
  if (p.promo_price_fcfa !== null && !(p.promo_price_fcfa > 0 && p.promo_price_fcfa < p.price_fcfa)) return { erreur: 'Le prix promo doit être plus bas que le prix normal.' };
  for (const k of ['ram_gb', 'storage_gb', 'warranty_months']) {
    if (p[k] !== null && !(p[k] >= (k === 'warranty_months' ? 0 : 1) && p[k] < 30000)) return { erreur: 'RAM, stockage et garantie doivent être des nombres.' };
  }
  if (p.screen_inches && !/^\d{1,2}(\.\d{1,2})?$/.test(p.screen_inches)) return { erreur: 'Taille d’écran invalide (exemple : 13,3).' };
  const r = await tenter(() => (id ? base(jeton, 'products?id=eq.' + id, 'PATCH', { ...p, updated_at: new Date().toISOString() })
    : base(jeton, 'products', 'POST', { ...p, slug: enSlug(p.name), status: 'en_attente', origin: 'manuel' })));
  if (r.erreur) return r;
  if (!r.valeur?.length) return { erreur: 'Produit introuvable.' };
  revalidatePath('/', 'layout');
  if (!id) redirect('/equipe/produits/' + r.valeur[0].id);
  return { ok: 'Produit enregistré.' };
}

export async function publier(_a, f) {
  const { jeton } = await exiger('catalogue');
  const id = f.get('id'), oui = f.get('publier') === 'oui';
  if (!estUuid(id)) return { erreur: 'Produit introuvable.' };
  const r = await tenter(() => base(jeton, `products?id=eq.${id}&slug=not.is.null&price_fcfa=not.is.null`, 'PATCH',
    oui ? { status: 'publie', published_at: new Date().toISOString() } : { status: 'en_attente' }));
  if (r.erreur) return r;
  if (!r.valeur?.length) return { erreur: 'Enregistrez d’abord un nom et un prix.' };
  return ok(oui ? 'Produit publié.' : 'Produit masqué.');
}

export async function bougerStock(_a, f) {
  const { jeton } = await exiger('stock');
  const id = f.get('id'), type = f.get('type'), n = entier(f.get('quantite'));
  if (!estUuid(id) || !['entree', 'sortie'].includes(type)) return { erreur: 'Demande invalide.' };
  if (!(n > 0 && n <= 1000)) return { erreur: 'Indiquez une quantité entre 1 et 1000.' };
  if (type === 'sortie') {
    const l = await tenter(() => base(jeton, 'products?select=available_quantity&id=eq.' + id));
    if (l.erreur) return l;
    if (!(l.valeur?.[0]?.available_quantity >= n)) return { erreur: 'Pas assez d’articles disponibles.' };
  }
  const r = await tenter(() => base(jeton, 'rpc/adjust_stock', 'POST', { p_product_id: id, p_type: type, p_qty: n, p_reason: texte(f.get('motif'), 200) || 'Espace équipe' }));
  return r.erreur ? r : ok('Stock mis à jour.');
}

export async function ajouterPhoto(_a, f) {
  const { jeton } = await exiger('catalogue');
  const id = f.get('id'), photo = f.get('photo');
  if (!estUuid(id)) return { erreur: 'Produit introuvable.' };
  if (!photo || typeof photo === 'string' || !photo.size || photo.size > 3_500_000) return { erreur: 'Photo manquante ou trop lourde.' };
  const octets = new Uint8Array(await photo.arrayBuffer());
  const type = typeImage(octets);
  if (!type) return { erreur: 'Choisissez une photo JPEG ou PNG.' };
  const chemin = `${id}/${randomUUID()}.${type[1]}`;
  const r = await tenter(async () => {
    const deja = await base(jeton, `product_images?select=sort_order&product_id=eq.${id}&order=sort_order.desc&limit=1`);
    await deposerPhoto(jeton, chemin, octets, type[0]);
    try {
      return await base(jeton, 'product_images', 'POST', { product_id: id, storage_path: chemin, sort_order: deja.length ? deja[0].sort_order + 1 : 0, source: 'upload' });
    } catch (e) { await effacerPhoto(chemin).catch(() => {}); throw e; }
  });
  return r.erreur ? r : ok('Photo ajoutée.');
}

export async function retirerPhoto(_a, f) {
  const { jeton } = await exiger('catalogue');
  const id = f.get('image');
  if (!estUuid(id)) return { erreur: 'Photo introuvable.' };
  const r = await tenter(() => base(jeton, 'product_images?id=eq.' + id, 'DELETE'));
  if (r.erreur) return r;
  if (!r.valeur?.length) return { erreur: 'Photo introuvable.' };
  await effacerPhoto(r.valeur[0].storage_path).catch((e) => console.error('photo', e.message));
  return ok('Photo retirée.');
}

export async function preparerVideo(id, nom) {
  const { jeton } = await exiger('catalogue');
  const type = typeVideo(nom);
  if (!estUuid(id) || !type) return { erreur: 'Choisissez une vidéo MP4, MOV ou WebM.' };
  const chemin = `${id}/${randomUUID()}.${type[1]}`;
  const r = await tenter(() => lienDepotVideo(jeton, chemin));
  return r.erreur ? r : { url: r.valeur, chemin };
}

export async function confirmerVideo(id, chemin) {
  const { jeton } = await exiger('catalogue');
  const [dossier, fichier, ...reste] = String(chemin).split('/');
  const [nom, ext, ...plus] = String(fichier).split('.');
  if (!estUuid(id) || dossier !== id || reste.length || plus.length || !estUuid(nom) || !['mp4', 'mov', 'webm'].includes(ext)) return { erreur: 'Vidéo introuvable.' };
  const r = await tenter(async () => {
    if (!(await videoPresente(chemin))) throw new Error('VIDEO_ABSENTE');
    return base(jeton, 'product_videos', 'POST', { product_id: id, storage_path: chemin });
  });
  return r.erreur ? r : ok('Vidéo ajoutée.');
}

export async function retirerVideo(_a, f) {
  const { jeton } = await exiger('catalogue');
  const id = f.get('video');
  if (!estUuid(id)) return { erreur: 'Vidéo introuvable.' };
  const r = await tenter(() => base(jeton, 'product_videos?id=eq.' + id, 'DELETE'));
  if (r.erreur) return r;
  if (!r.valeur?.length) return { erreur: 'Vidéo introuvable.' };
  await effacerVideo(r.valeur[0].storage_path).catch((e) => console.error('video', e.message));
  return ok('Vidéo retirée.');
}
