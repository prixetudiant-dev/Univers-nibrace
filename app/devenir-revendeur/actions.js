'use server';
import { redirect } from 'next/navigation';
import { connexion, creerCompte, effacerCompte, reglagesPublics, rpcServeur } from '../../lib/supabase.mjs';
import { inscriptionValide, reglagesRevendeurs } from '../../lib/revendeurs.mjs';
import { ouvrirRevendeur } from '../../lib/session-revendeur.mjs';

const MESSAGES = { TROP_DE_DEMANDES: 'Beaucoup d’inscriptions en ce moment. Réessayez dans une heure.', NUMERO_DEJA_INSCRIT: 'Ce numéro WhatsApp est déjà inscrit. Connectez-vous à votre espace revendeur.' };

export async function sInscrire(_a, f) {
  if (f.get('site')) return { erreur: 'Demande invalide.' }; // champ piège
  if (!reglagesRevendeurs((await reglagesPublics()).revendeurs).actif) return { erreur: 'Les inscriptions sont fermées pour le moment.' };
  const { erreur, valeur: v } = inscriptionValide(f);
  if (erreur) return { erreur };
  let id;
  try { id = (await creerCompte(v.email, v.motdepasse, v.nom)).id; } catch (e) {
    if (e.statut === 422) return { erreur: 'Inscription impossible avec cette adresse e-mail ou ce mot de passe. Si vous avez déjà un compte, connectez-vous ; sinon, essayez un autre mot de passe.' };
    console.error('revendeur', e.message);
    return { erreur: 'Inscription impossible pour le moment. Réessayez.' };
  }
  try {
    await rpcServeur('reseller_register', { p_user: id, p_nom: v.nom, p_whatsapp: v.whatsapp, p_email: v.email, p_ville: v.ville, p_quartier: v.quartier });
  } catch (e) {
    await effacerCompte(id).catch((x) => console.error('revendeur', x.message));
    if (!MESSAGES[e.message]) console.error('revendeur', e.message);
    return { erreur: MESSAGES[e.message] || 'Inscription impossible pour le moment. Réessayez.' };
  }
  try { await ouvrirRevendeur(await connexion(v.email, v.motdepasse)); } catch { redirect('/revendeur/connexion'); }
  redirect('/revendeur');
}
