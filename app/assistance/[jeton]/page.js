import { notFound } from 'next/navigation';
import SuiviAssistance from '../../../components/SuiviAssistance';
import { rpcServeur } from '../../../lib/supabase.mjs';
import { empreinte } from '../../../lib/jeton.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mon assistance', robots: { index: false }, referrer: 'no-referrer' };

export default async function Page({ params }) {
  const { jeton } = await params;
  const h = empreinte(jeton);
  const d = h && await rpcServeur('support_client', { p_token_hash: h });
  if (!d) notFound();
  return <div className="page etroite"><SuiviAssistance jeton={jeton} depart={d} /></div>;
}
