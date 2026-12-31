import Link from 'next/link';
import FormAction from '../../../components/FormAction';
import { lienWhatsApp } from '../../../lib/outils.mjs';
import { seConnecter } from '../actions';

export const metadata = { title: 'Connexion revendeur' };

export default function Page() {
  return <div className="page etroite"><h1>Espace revendeur</h1>
    <FormAction action={seConnecter} bouton="Se connecter">
      <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
      <label>Mot de passe<input name="motdepasse" type="password" required autoComplete="current-password" /></label>
    </FormAction>
    <p>Pas encore inscrit ? <Link href="/devenir-revendeur">Devenir revendeur</Link></p>
    <p><a href={lienWhatsApp('Bonjour Univers Nibrace, j’ai oublié le mot de passe de mon espace revendeur.')}>Mot de passe oublié ? Écrivez-nous sur WhatsApp</a></p>
  </div>;
}
