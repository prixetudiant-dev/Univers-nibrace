import Link from 'next/link';
import FormProduit from '../../../../components/FormProduit';
import { gerant } from '../../../../lib/session.mjs';

export const metadata = { title: 'Nouveau produit' };
export default async function Page() {
  await gerant();
  return <><p><Link href="/b/stock">Retour au stock</Link></p><h1>Nouveau produit</h1><FormProduit /></>;
}
