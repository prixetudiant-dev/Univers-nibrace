import Link from 'next/link';
import Formulaire from '../../components/Formulaire';
import { connexion } from '../actions-compte';

export const metadata = { title: 'Connexion' };
export default async function Page({ searchParams }) {
  const { desactive } = await searchParams;
  return <main style={{ maxWidth: 480 }}>
    <p><Link href="/">UN Gestion</Link></p>
    <h1>Se connecter</h1>
    {desactive && <p className="bandeau rouge">Votre compte a été désactivé par le gérant de la boutique.</p>}
    <Formulaire action={connexion} bouton="Se connecter">
      <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
      <label>Mot de passe<input name="motdepasse" type="password" required autoComplete="current-password" /></label>
    </Formulaire>
    <p>Pas encore de compte ? <Link href="/inscription">Essayer gratuitement</Link></p>
    <p className="note">Mot de passe oublié ? Vendeur : demandez à votre gérant. Gérant : écrivez-nous sur WhatsApp au 78 525 39 32.</p>
  </main>;
}
