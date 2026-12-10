'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exigerGerant } from '../../../lib/session.mjs';
import { contenu } from '../../../lib/equipe.mjs';
import { annonceValide, boutiqueValide } from '../../../lib/reglages.mjs';

// Seules ces deux clés peuvent être modifiées depuis cette page.
async function enregistrer(jeton, cle, value) {
  try {
    const r = await base(jeton, `site_settings?key=eq.${cle}`, 'PATCH', { value, updated_by: contenu(jeton).sub, updated_at: new Date().toISOString() });
    if (!r?.length) return { erreur: 'Votre compte n’a pas ce droit.' };
  } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('reglages', cle, e.message);
    return { erreur: 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/', 'layout'); // tout le site affiche la nouvelle valeur
  return null;
}

export async function enregistrerAnnonce(_a, f) {
  const { jeton } = await exigerGerant();
  const a = annonceValide(f.get('texte'), f.get('actif') === 'on');
  if (a.erreur) return a;
  return (await enregistrer(jeton, 'annonce', a.valeur)) || { ok: a.valeur.actif ? 'Bandeau affiché sur le site.' : 'Bandeau masqué.' };
}

export async function enregistrerBoutique(_a, f) {
  const { jeton } = await exigerGerant();
  const [ligne] = await base(jeton, 'site_settings?select=value&key=eq.boutique').catch(() => []);
  const b = boutiqueValide(ligne?.value, f.get('horaires'), f.get('adresse'));
  if (b.erreur) return b;
  return (await enregistrer(jeton, 'boutique', b.valeur)) || { ok: 'Horaires et adresse enregistrés.' };
}
