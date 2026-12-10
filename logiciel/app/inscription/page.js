import Link from 'next/link';
import Formulaire from '../../components/Formulaire';
import { inscription } from '../actions-compte';
import { ESSAI_JOURS, PRIX_MENSUEL } from '../../lib/config.mjs';
import { fcfa } from '../../lib/outils.mjs';

export const metadata = { title: 'Créer mon compte' };
export default function Page() {
  return <main style={{ maxWidth: 480 }}>
    <p><Link href="/">UN Gestion</Link></p>
    <h1>Créer mon compte</h1>
    <p>{ESSAI_JOURS} jours gratuits, puis {fcfa(PRIX_MENSUEL)} par mois si vous continuez. Aucun paiement maintenant.</p>
    <Formulaire action={inscription} bouton="Créer ma boutique">
      <label>Nom de la boutique<input name="boutique" required maxLength={80} /></label>
      <label>Votre nom<input name="nom" required maxLength={80} autoComplete="name" /></label>
      <label>Téléphone de la boutique<input name="telephone" type="tel" maxLength={30} autoComplete="tel" /></label>
      <label>Adresse<input name="adresse" maxLength={200} /></label>
      <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
      <label>Mot de passe (8 caractères ou plus)<input name="motdepasse" type="password" required minLength={8} autoComplete="new-password" /></label>
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
    </Formulaire>
    <p>Déjà un compte ? <Link href="/connexion">Se connecter</Link></p>
  </main>;
}
