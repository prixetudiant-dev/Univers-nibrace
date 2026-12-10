import Formulaire from '../../../components/Formulaire';
import { activerVendeur, ajouterVendeur } from '../actions';
import { lire } from '../../../lib/base.mjs';
import { gerant } from '../../../lib/session.mjs';

export const metadata = { title: 'Mes vendeurs' };
export default async function Page() {
  const s = await gerant();
  const membres = await lire(s.jeton, 'membres?select=user_id,nom,role,actif&order=role,nom');
  return <>
    <h1>Mes vendeurs</h1>
    <p className="note">Un vendeur peut vendre, faire des devis, encaisser les dettes et noter les arrivages. Il ne voit pas vos prix d’achat ni vos bénéfices et ne peut rien annuler.</p>
    <div className="liste">{membres.map((m) => <div key={m.user_id}>
      <span>{m.nom}<small>{m.role === 'gerant' ? 'Gérant' : m.actif ? 'Vendeur' : 'Vendeur désactivé'}</small></span>
      {m.role === 'vendeur' && <Formulaire action={activerVendeur} bouton={m.actif ? 'Désactiver' : 'Réactiver'} classe={'btn petit ' + (m.actif ? 'clair' : '')} className="">
        <input type="hidden" name="id" value={m.user_id} /><input type="hidden" name="actif" value={m.actif ? 'non' : 'oui'} /></Formulaire>}
    </div>)}</div>
    <h2>Ajouter un vendeur</h2>
    <Formulaire action={ajouterVendeur} bouton="Créer son compte" vider>
      <label>Nom<input name="nom" required maxLength={80} /></label>
      <label>E-mail (pour se connecter)<input name="email" type="email" required /></label>
      <label>Mot de passe de départ (8 caractères ou plus)<input name="motdepasse" required minLength={8} autoComplete="new-password" /></label>
      <p className="note" style={{ margin: 0 }}>Il pourra le changer dans « Plus », puis « Mon mot de passe ».</p>
    </Formulaire>
  </>;
}
