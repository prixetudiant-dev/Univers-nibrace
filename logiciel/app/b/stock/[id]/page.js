import Link from 'next/link';
import { notFound } from 'next/navigation';
import Formulaire from '../../../../components/Formulaire';
import FormProduit from '../../../../components/FormProduit';
import { mouvement } from '../../actions';
import { lire } from '../../../../lib/base.mjs';
import { moi } from '../../../../lib/session.mjs';
import { estUuid, fcfa, heure } from '../../../../lib/outils.mjs';

const TYPES = { entree: 'Entrée', sortie: 'Sortie', ajustement: 'Inventaire', vente: 'Vente', retour: 'Retour' };
export const metadata = { title: 'Produit' };
export default async function Page({ params }) {
  const s = await moi();
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const [[p], mvts, couts] = await Promise.all([
    lire(s.jeton, `produits?select=*&id=eq.${id}`),
    lire(s.jeton, `mouvements?select=type,quantite,stock_apres,note,created_at&produit_id=eq.${id}&order=created_at.desc&limit=30`),
    s.gerant ? lire(s.jeton, `produits_couts?select=prix_achat&produit_id=eq.${id}`) : [],
  ]);
  if (!p) notFound();
  const cache = <input type="hidden" name="id" value={id} />;
  return <>
    <p><Link href="/b/stock">Retour au stock</Link></p>
    <h1>{p.nom}</h1>
    <div className="cartes">
      <div className={'carte' + (p.stock <= p.seuil_alerte ? ' alerte' : '')}><span>En stock</span><strong>{p.stock}</strong></div>
      <div className="carte"><span>Prix de vente</span><strong>{fcfa(p.prix_vente)}</strong></div>
      {s.gerant && couts[0] && <div className="carte"><span>Marge par article</span><strong>{fcfa(p.prix_vente - couts[0].prix_achat)}</strong></div>}
    </div>
    <h2>Mouvement de stock</h2>
    <Formulaire action={mouvement} bouton="Enregistrer" vider>
      {cache}
      <label>Type<select name="type" defaultValue="entree">
        <option value="entree">Entrée (arrivage)</option>
        {s.gerant && <option value="sortie">Sortie (perte, casse, usage)</option>}
        {s.gerant && <option value="ajustement">Inventaire (quantité comptée)</option>}
      </select></label>
      <label>Quantité<input name="quantite" inputMode="numeric" required /></label>
      <label>Note<input name="note" maxLength={200} placeholder="Fournisseur, raison…" /></label>
    </Formulaire>
    {s.gerant && <><h2>Modifier le produit</h2><FormProduit p={p} cout={couts[0]?.prix_achat} /></>}
    <h2>Historique</h2>
    {mvts.length ? <div className="liste">{mvts.map((m, i) => <div key={i}>
      <span>{TYPES[m.type]} {m.quantite > 0 ? '+' : ''}{m.quantite}<small>{heure(m.created_at)}{m.note ? ` · ${m.note}` : ''}</small></span>
      <span className="droite">Reste {m.stock_apres}</span></div>)}</div> : <p className="note">Aucun mouvement.</p>}
  </>;
}
