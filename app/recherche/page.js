import Fiche from '../../components/Fiche';
import { produits } from '../../lib/supabase.mjs';
import { rechercher } from '../../lib/recherche.mjs';
import { lienWhatsApp } from '../../lib/outils.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Rechercher un produit', robots: { index: false } };

export default async function Page({ searchParams }) {
  const q = String((await searchParams).q || '').slice(0, 80).trim();
  let liste = [];
  if (q) try { liste = rechercher(await produits(), q); } catch (e) { console.error('recherche', e.message); }
  return <div className="page">
    <h1>Rechercher</h1>
    <form className="recherche" action="/recherche" role="search">
      <input type="search" name="q" defaultValue={q} placeholder="Ex. : Dell i7, chargeur HP, clavier…" aria-label="Rechercher un produit" autoFocus={!q} />
      <button className="btn" type="submit">Rechercher</button>
    </form>
    {q && (liste.length
      ? <><p>{liste.length} résultat{liste.length > 1 ? 's' : ''} pour « {q} »</p>
        <div className="grille">{liste.map((p) => <div key={p.id}><Fiche p={p} /></div>)}</div></>
      : <p>Aucun produit trouvé pour « {q} ». <a href={lienWhatsApp(`Bonjour Univers Nibrace, je cherche : ${q}.`)}>Demandez-nous sur WhatsApp</a>, nous l’avons peut-être en boutique.</p>)}
  </div>;
}
