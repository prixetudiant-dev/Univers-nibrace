import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormAction from '../../../../components/FormAction';
import VideoProduit from '../../../../components/VideoProduit';
import { photos, videos } from '../../../../components/Photo';
import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../../lib/session.mjs';
import { estUuid } from '../../../../lib/outils.mjs';
import { ajouterPhoto, bougerStock, enregistrer, publier, retirerPhoto, retirerVideo } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Produit', robots: { index: false } };

export default async function Page({ params }) {
  const { jeton, droits } = await exiger('catalogue');
  const { id } = await params;
  const neuf = id === 'nouveau';
  if (!neuf && !estUuid(id)) notFound();
  const categories = await lire(() => base(jeton, 'categories?select=id,name&is_active=is.true&order=sort_order,name'));
  const [p] = neuf ? [{}] : await lire(() => base(jeton, `products?select=*,product_images(id,storage_path,alt_text,sort_order),product_videos(id,storage_path,created_at)&id=eq.${id}`));
  if (!p) notFound();
  const cache = neuf ? null : <input type="hidden" name="id" value={id} />;
  const enLigne = p.status === 'publie';
  const images = [...(p.product_images || [])].sort((a, b) => a.sort_order - b.sort_order);
  const vues = neuf ? [] : photos(p);
  const champ = (nom, titre, plus) => <label>{titre}<input name={nom} defaultValue={p[nom] ?? ''} {...plus} /></label>;
  const nombre = { inputMode: 'numeric' };
  return <div className="page etroite">
    <Link href="/equipe/produits">Retour aux produits</Link>
    <h1>{neuf ? 'Nouveau produit' : p.name}</h1>
    {!neuf && <>
      <p>{enLigne ? 'En ligne' : 'Masqué'} · {p.available_quantity} disponible(s), {p.reserved_quantity} réservé(s)</p>
      <FormAction action={publier} bouton={enLigne ? 'Masquer du site' : 'Publier sur le site'} classe={enLigne ? 'btn clair' : 'btn'}>{cache}
        <input type="hidden" name="publier" value={enLigne ? 'non' : 'oui'} /></FormAction>
      <h2 className="section">Photos</h2>
      {vues.length === 0 && <p>Aucune photo.</p>}
      {vues.map((v, i) => <div key={v.src}><img className="carte" src={v.src} alt={v.alt} />
        {images[i] && <FormAction action={retirerPhoto} bouton="Retirer cette photo" classe="btn contour"><input type="hidden" name="image" value={images[i].id} /></FormAction>}</div>)}
      {vues.length > 0 && images.length === 0 && <p className="note">Photo fournie avec le site. Elle sera remplacée par la première que vous ajoutez.</p>}
      <FormAction action={ajouterPhoto} bouton="Ajouter la photo" classe="btn clair" vider>{cache}
        <label>Nouvelle photo<input type="file" name="photo" accept="image/jpeg,image/png" required /></label></FormAction>
      <h2 className="section">Vidéos</h2>
      {videos(p).length === 0 && <p>Aucune vidéo.</p>}
      {videos(p).map((v) => <div key={v.id}><video className="carte" src={v.src} controls playsInline preload="metadata" />
        <FormAction action={retirerVideo} bouton="Retirer cette vidéo" classe="btn contour"><input type="hidden" name="video" value={v.id} /></FormAction></div>)}
      <VideoProduit id={id} />
      {peut(droits, 'stock') && <><h2 className="section">Stock</h2>
        <FormAction action={bougerStock} bouton="Mettre à jour le stock" classe="btn clair" vider>{cache}
          <label>Mouvement<select name="type"><option value="entree">Arrivage (ajouter)</option><option value="sortie">Sortie (retirer)</option></select></label>
          <label>Quantité<input name="quantite" required inputMode="numeric" /></label>
          <label>Motif (facultatif)<input name="motif" maxLength={200} /></label></FormAction></>}
      <h2 className="section">Informations</h2>
    </>}
    <FormAction action={enregistrer} bouton={neuf ? 'Créer le produit' : 'Enregistrer'}>{cache}
      {champ('name', 'Nom', { required: true, maxLength: 120 })}
      {champ('price_fcfa', 'Prix (FCFA)', { required: true, ...nombre })}
      {champ('promo_price_fcfa', 'Prix promo (facultatif)', nombre)}
      <label>Catégorie<select name="category_id" defaultValue={p.category_id || ''}><option value="">Choisissez…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>État<select name="condition" defaultValue={p.condition || ''}><option value="">Choisissez…</option><option value="neuf">Neuf</option><option value="reconditionne">Reconditionné</option><option value="occasion">Venant (occasion)</option></select></label>
      {champ('warranty_months', 'Garantie (mois)', nombre)}
      {champ('brand', 'Marque', { maxLength: 60 })}
      {champ('processor', 'Processeur', { maxLength: 100 })}
      {champ('cpu_generation', 'Génération du processeur', { maxLength: 60 })}
      {champ('ram_gb', 'RAM (Go)', nombre)}
      {champ('storage_gb', 'Stockage (Go)', nombre)}
      <label>Type de stockage<select name="storage_type" defaultValue={p.storage_type || ''}><option value="">Choisissez…</option>{['SSD', 'HDD', 'SSD+HDD', 'eMMC'].map((t) => <option key={t}>{t}</option>)}</select></label>
      {champ('screen_inches', 'Écran (pouces)', { inputMode: 'decimal' })}
      <label>Description<textarea name="description" rows={5} maxLength={3000} defaultValue={p.description || ''} /></label>
    </FormAction>
  </div>;
}
