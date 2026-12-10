import Formulaire from './Formulaire';
import { enregistrerProduit } from '../app/b/actions';

export default function FormProduit({ p, cout }) {
  return <Formulaire action={enregistrerProduit} bouton={p ? 'Enregistrer' : 'Ajouter le produit'}>
    {p && <input type="hidden" name="id" value={p.id} />}
    <label>Nom du produit<input name="nom" required maxLength={120} defaultValue={p?.nom} /></label>
    <div className="deux">
      <label>Prix de vente (F)<input name="prix_vente" inputMode="numeric" required defaultValue={p?.prix_vente} /></label>
      <label>Prix d’achat (F)<input name="prix_achat" inputMode="numeric" defaultValue={cout ?? ''} placeholder="Pour vos bénéfices" /></label>
    </div>
    <div className="deux">
      {!p && <label>Quantité en stock<input name="stock" inputMode="numeric" defaultValue="0" /></label>}
      <label>Alerte quand il reste<input name="seuil" inputMode="numeric" defaultValue={p?.seuil_alerte ?? 2} /></label>
    </div>
    <div className="deux">
      <label>Référence<input name="reference" maxLength={60} defaultValue={p?.reference ?? ''} /></label>
      <label>Catégorie<input name="categorie" maxLength={60} defaultValue={p?.categorie ?? ''} /></label>
    </div>
    {p && <label>Statut<select name="actif" defaultValue={p.actif ? 'oui' : 'non'}><option value="oui">En vente</option><option value="non">Retiré (n’apparaît plus)</option></select></label>}
  </Formulaire>;
}
