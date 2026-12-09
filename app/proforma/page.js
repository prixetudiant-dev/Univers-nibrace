import Proforma from '../../components/Proforma';
import { produitsProforma } from '../../lib/supabase.mjs';
import { prix } from '../../lib/outils.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Facture pro-forma', description: 'Obtenez en ligne une facture pro-forma Univers Nibrace pour vos ordinateurs, téléphones et accessoires.' };

export default async function Page() {
  const liste = await produitsProforma().catch(() => null);
  const catalogue = (liste || []).map((p) => ({ id: p.id, ref: p.internal_ref, nom: p.name, prix: prix(p), dispo: p.available_quantity ?? 0 }));
  return <Proforma catalogue={catalogue} erreur={liste === null} />;
}
