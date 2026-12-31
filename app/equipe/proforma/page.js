import MenuEquipe from '../../../components/MenuEquipe';
import Proforma from '../../../components/Proforma';
import { produitsProforma } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { prix } from '../../../lib/outils.mjs';
import { configuration } from '../../../lib/proforma.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Pro-forma', robots: { index: false } };

// Même pro-forma que sur le site, avec prix, désignation et configuration modifiables.
export default async function Page() {
  const { droits } = await exiger('commandes');
  const liste = await produitsProforma().catch(() => null);
  const catalogue = (liste || []).map((p) => ({ id: p.id, ref: p.internal_ref, nom: p.name, prix: prix(p), dispo: p.available_quantity ?? 0, config: configuration(p) }));
  return <>
    <div className="page etroite pf-barre pf-menu"><MenuEquipe droits={droits} ici="proforma" /></div>
    <Proforma catalogue={catalogue} erreur={liste === null} equipe />
  </>;
}
