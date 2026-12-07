import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function jetonEquipe() {
  const j = (await cookies()).get('equipe')?.value;
  if (!j) redirect('/equipe/connexion');
  return j;
}
