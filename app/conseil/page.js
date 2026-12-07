import Fiche, { attribut } from '../../components/Fiche';
import Conseil from '../../components/Conseil';
import { produits } from '../../lib/supabase.mjs';
import { prix } from '../../lib/outils.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Quel ordinateur pour mon métier ?', description: 'Choisissez votre métier et votre budget : on vous conseille l’ordinateur qu’il vous faut, disponible à Dakar.' };

export default async function Page() {
  let liste = null;
  try { liste = await produits(); } catch (e) { console.error('produits', e.message); }
  const fiches = (liste || []).map((p) => ({
    id: p.id, vue: <Fiche p={p} />, ram: p.ram_gb || 0, stockage: p.storage_gb || 0, gen: parseInt(p.cpu_generation, 10) || 0,
    gpu: p.gpu, tactile: /tactile/i.test(attribut(p, 'Écran') || ''), pouces: Number(p.screen_inches) || 0, prix: prix(p), dispo: p.available_quantity ?? 0,
  }));
  return <div className="page etroite">
    <h1>Quel ordinateur pour mon métier ?</h1>
    <p>Deux réponses, et on vous dit quel modèle il vous faut.</p>
    <Conseil fiches={fiches} panne={liste === null} />
  </div>;
}
