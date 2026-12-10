'use server';
import { redirect } from 'next/navigation';
import { ouvrirAbonnement } from '../../../lib/abonnement.mjs';
import { gerant } from '../../../lib/session.mjs';

export async function payer() {
  const s = await gerant();
  let url;
  try { url = await ouvrirAbonnement(s.boutique); } catch (e) {
    console.error('abonnement', e.message);
    return { erreur: 'Le paiement en ligne est indisponible pour le moment. Écrivez-nous sur WhatsApp au 78 525 39 32.' };
  }
  redirect(url);
}
