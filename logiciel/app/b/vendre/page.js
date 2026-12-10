import Vente from '../../../components/Vente';
import { creerDocument } from '../actions';
import { lire } from '../../../lib/base.mjs';
import { moi } from '../../../lib/session.mjs';

export const metadata = { title: 'Vendre' };
export default async function Page({ searchParams }) {
  const s = await moi();
  const { type } = await searchParams;
  const [produits, clients] = await Promise.all([
    lire(s.jeton, 'produits?select=id,nom,reference,prix_vente,stock&actif=is.true&order=nom&limit=2000'),
    lire(s.jeton, 'clients?select=id,nom,telephone&order=nom&limit=2000'),
  ]);
  return <>
    <h1>{type === 'devis' ? 'Nouveau devis' : 'Nouvelle vente'}</h1>
    <Vente action={creerDocument} produits={produits} clients={clients} typeInitial={type === 'devis' ? 'devis' : 'facture'} />
  </>;
}
