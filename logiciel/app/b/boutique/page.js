import Formulaire from '../../../components/Formulaire';
import { modifierBoutique } from '../actions';
import { gerant } from '../../../lib/session.mjs';

export const metadata = { title: 'Ma boutique' };
export default async function Page() {
  const { boutique: b } = await gerant();
  return <>
    <h1>Ma boutique</h1>
    <p className="note">Ces informations apparaissent en haut de vos factures et devis.</p>
    <Formulaire action={modifierBoutique} bouton="Enregistrer">
      <label>Nom<input name="nom" required maxLength={80} defaultValue={b.nom} /></label>
      <label>Téléphone<input name="telephone" maxLength={30} defaultValue={b.telephone ?? ''} /></label>
      <label>Adresse<input name="adresse" maxLength={200} defaultValue={b.adresse ?? ''} /></label>
      <div className="deux"><label>NINEA<input name="ninea" maxLength={40} defaultValue={b.ninea ?? ''} /></label><label>RCCM<input name="rccm" maxLength={60} defaultValue={b.rccm ?? ''} /></label></div>
      <label>Bas de page des factures<textarea name="pied" rows={3} maxLength={400} defaultValue={b.pied_facture ?? ''} placeholder="Ex. : Les marchandises vendues ne sont ni reprises ni échangées. Merci de votre confiance." /></label>
    </Formulaire>
  </>;
}
