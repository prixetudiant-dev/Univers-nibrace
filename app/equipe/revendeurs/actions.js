'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { base, motDePasseProvisoire } from '../../../lib/supabase.mjs';
import { exiger } from '../../../lib/session.mjs';
import { entier, estUuid, texte } from '../../../lib/outils.mjs';

const MESSAGES = {
  NON_AUTORISE: 'Votre compte n’a pas ce droit.', INTROUVABLE: 'Introuvable. Rechargez la page.', DEJA_TRAITE: 'Déjà traité. Rechargez la page.', MOTIF_OBLIGATOIRE: 'Indiquez le motif.',
  REFERENCE_OBLIGATOIRE: 'Indiquez la référence du paiement.', SOLDE_INSUFFISANT: 'Le solde du revendeur ne couvre plus ce retrait (une commande a été remboursée). Refusez-le.',
  COMMISSION_ANNULEE: 'Cette commission est annulée.', MONTANT_INVALIDE: 'Le montant doit être entre 0 et le prix des ordinateurs.', TAUX_INVALIDE: 'Le taux doit être entre 0 et 30 %.', REGLAGE_INVALIDE: 'Vérifiez les valeurs saisies.',
};

async function executer(f, fonction, args, ok = 'Enregistré.') {
  const { jeton } = await exiger('revendeurs');
  if (f && !estUuid(f.get('id'))) return { erreur: MESSAGES.INTROUVABLE };
  try { await base(jeton, 'rpc/' + fonction, 'POST', args); } catch (e) {
    if (e.statut === 401) redirect('/equipe/connexion');
    if (!MESSAGES[e.message]) console.error('revendeurs', e.message);
    return { erreur: MESSAGES[e.message] || 'Non enregistré. Réessayez.' };
  }
  revalidatePath('/equipe', 'layout');
  return { ok };
}

export const decider = async (_a, f) => executer(f, 'reseller_decide', { p_id: f.get('id'), p_statut: texte(f.get('statut'), 20), p_motif: texte(f.get('motif'), 200) });
export const traiterRetrait = async (_a, f) => executer(f, 'reseller_process', { p_id: f.get('id'), p_statut: texte(f.get('statut'), 20), p_reference: texte(f.get('reference'), 80), p_motif: texte(f.get('motif'), 200) });
export const verifierVente = async (_a, f) => executer(f, 'reseller_verify', { p_commission: f.get('id'), p_ok: f.get('accord') === 'oui' });

export async function ajuster(_a, f) {
  const m = entier(f.get('montant'));
  if (m === null || Number.isNaN(m)) return { erreur: 'Indiquez le montant en chiffres.' };
  return executer(f, 'reseller_adjust', { p_commission: f.get('id'), p_montant: m, p_motif: texte(f.get('motif'), 200) });
}

export async function changerTaux(_a, f) {
  const v = texte(f.get('taux'), 6).replace(',', '.');
  if (v && !/^\d{1,2}(\.\d{1,2})?$/.test(v)) return { erreur: MESSAGES.TAUX_INVALIDE };
  return executer(f, 'reseller_set_rate', { p_id: f.get('id'), p_taux: v ? Number(v) : null, p_motif: texte(f.get('motif'), 200) });
}

export async function reglages(_a, f) {
  const [taux, jours, min] = ['taux', 'jours', 'retrait_min'].map((k) => entier(f.get(k)));
  if ([taux, jours, min].some((v) => v === null || Number.isNaN(v))) return { erreur: MESSAGES.REGLAGE_INVALIDE };
  const r = await executer(null, 'resellers_settings', { p_actif: f.get('actif') === 'on', p_taux: taux, p_jours: jours, p_retrait_min: min }, 'Enregistré. Le nouveau taux s’applique aux prochaines commandes.');
  if (r.ok) revalidatePath('/', 'layout'); // les pages publiques affichent le taux
  return r;
}

export async function motDePasse(_a, f) {
  const { jeton } = await exiger('revendeurs');
  const id = f.get('id');
  // La lecture passe par les droits de la base : seul un compte revendeur peut être changé ici.
  const [r] = estUuid(id) ? await base(jeton, `resellers?select=id,nom&id=eq.${id}`).catch(() => []) : [];
  if (!r) return { erreur: MESSAGES.INTROUVABLE };
  const nouveau = randomBytes(6).toString('hex');
  try { await motDePasseProvisoire(id, nouveau); } catch (e) { console.error('revendeurs', e.message); return { erreur: 'Mot de passe non changé. Réessayez.' }; }
  return { ok: `Mot de passe provisoire de ${r.nom} : ${nouveau} (affiché une seule fois ; il le changera dans son espace).` };
}
