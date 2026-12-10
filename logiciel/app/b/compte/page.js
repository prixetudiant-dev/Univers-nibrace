import Formulaire from '../../../components/Formulaire';
import { motDePasse } from '../actions';
import { moi } from '../../../lib/session.mjs';

export const metadata = { title: 'Mon mot de passe' };
export default async function Page() {
  const s = await moi();
  return <>
    <h1>Mon mot de passe</h1>
    <p className="note">Compte : {s.email}</p>
    <Formulaire action={motDePasse} bouton="Changer le mot de passe" vider>
      <label>Nouveau mot de passe (8 caractères ou plus)<input name="motdepasse" type="password" required minLength={8} autoComplete="new-password" /></label>
    </Formulaire>
  </>;
}
