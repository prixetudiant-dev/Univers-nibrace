import Formulaire from '../../components/Formulaire';
import { creerBoutique } from '../actions-compte';
import { moi } from '../../lib/session.mjs';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Ma boutique' };
export default async function Page() {
  const s = await moi({ boutiqueObligatoire: false });
  if (s.membre) redirect('/b');
  return <main style={{ maxWidth: 480 }}>
    <h1>Votre boutique</h1>
    <Formulaire action={creerBoutique} bouton="Créer ma boutique">
      <label>Nom de la boutique<input name="boutique" required maxLength={80} /></label>
      <label>Votre nom<input name="nom" required maxLength={80} /></label>
      <label>Téléphone<input name="telephone" type="tel" maxLength={30} /></label>
      <label>Adresse<input name="adresse" maxLength={200} /></label>
    </Formulaire>
  </main>;
}
