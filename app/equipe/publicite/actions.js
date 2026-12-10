'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { entier } from '../../../lib/outils.mjs';
import { contenu } from '../../../lib/equipe.mjs';
import { budgetValide } from '../../../lib/publicite.mjs';

// Le mode reste « test » : seul un lancement confirmé par l'administrateur pourra le changer.
export async function enregistrerBudget(_a, f) {
  const { jeton } = await exiger('parametres');
  const b = budgetValide(entier(f.get('meta')) ?? 0, entier(f.get('tiktok')) ?? 0);
  if (b.erreur) return b;
  try {
    const r = await base(jeton, 'site_settings?key=eq.publicite', 'PATCH',
      { value: { mode: 'test', ...b.valeur }, updated_by: contenu(jeton).sub, updated_at: new Date().toISOString() });
    if (!r?.length) return { erreur: 'Votre compte n’a pas ce droit.' };
  } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    console.error('publicite budget', e.message);
    return { erreur: 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/equipe/publicite');
  return { ok: 'Budget enregistré. Toujours en mode test : aucune dépense.' };
}
