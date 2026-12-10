'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { changerMotDePasse, creerUtilisateur, rpc, rpcServeur, supprimerUtilisateur } from '../../lib/base.mjs';
import { email, entier, estUuid, lignesValides, message, texte } from '../../lib/outils.mjs';
import { gerant, moi } from '../../lib/session.mjs';
import { MODES } from '../../lib/config.mjs';

const mode = (v) => (Object.hasOwn(MODES, v) ? v : 'especes');

export async function enregistrerProduit(_, f) {
  const s = await gerant();
  const id = f.get('id');
  const prix = entier(f.get('prix_vente')), achat = entier(f.get('prix_achat') || '0'), seuil = entier(f.get('seuil') || '2', 0, 100000);
  const stock = entier(f.get('stock') || '0', 0, 1000000);
  const nom = texte(f.get('nom'), 120);
  if (!nom) return { erreur: 'Indiquez le nom du produit.' };
  if (prix === null || achat === null || seuil === null || stock === null) return { erreur: 'Vérifiez les prix et quantités (nombres entiers).' };
  let nouveau;
  try {
    nouveau = await rpc(s.jeton, 'enregistrer_produit', {
      p_id: estUuid(id) ? id : null, p_nom: nom, p_reference: texte(f.get('reference'), 60), p_categorie: texte(f.get('categorie'), 60),
      p_prix_vente: prix, p_prix_achat: achat, p_seuil: seuil, p_stock_initial: stock, p_actif: f.get('actif') !== 'non',
    });
  } catch (e) { return { erreur: message(e) }; }
  revalidatePath('/b/stock');
  if (!estUuid(id)) redirect(`/b/stock/${nouveau}`);
  return { ok: 'Produit enregistré.' };
}

export async function mouvement(_, f) {
  const s = await moi();
  const id = f.get('id'), type = f.get('type'), q = entier(f.get('quantite'), 0, 1000000);
  if (!estUuid(id) || !['entree', 'sortie', 'ajustement'].includes(type) || q === null) return { erreur: 'Quantité invalide.' };
  try {
    const n = await rpc(s.jeton, 'mouvement_stock', { p_produit: id, p_type: type, p_quantite: q, p_note: texte(f.get('note'), 200) });
    revalidatePath(`/b/stock/${id}`);
    return { ok: `Enregistré. Stock : ${n}.` };
  } catch (e) { return { erreur: message(e) }; }
}

export async function creerDocument(_, f) {
  const s = await moi();
  const type = f.get('type') === 'devis' ? 'devis' : 'facture';
  const lignes = lignesValides(f.get('lignes'));
  if (!lignes) return { erreur: 'Ajoutez au moins un article avec une quantité et un prix.' };
  const remise = entier(f.get('remise') || '0'), tva = entier(f.get('tva') || '0', 0, 30), paye = entier(f.get('paye') || '0');
  if (remise === null || tva === null || paye === null) return { erreur: 'Vérifiez la remise, la TVA et le montant payé.' };
  const echeance = /^\d{4}-\d{2}-\d{2}$/.test(f.get('echeance') || '') ? f.get('echeance') : null;
  let id;
  try {
    id = await rpc(s.jeton, 'creer_document', {
      p_type: type, p_client_id: estUuid(f.get('client_id')) ? f.get('client_id') : null,
      p_client_nom: texte(f.get('client_nom'), 100), p_client_tel: texte(f.get('client_tel'), 30), p_lignes: lignes,
      p_remise: remise, p_tva_pct: tva, p_paye: type === 'facture' ? paye : 0, p_mode: mode(f.get('mode')), p_echeance: echeance, p_note: texte(f.get('note'), 500),
    });
  } catch (e) { return { erreur: message(e) }; }
  redirect(`/b/documents/${id}?nouveau=1`);
}

export async function reglement(_, f) {
  const s = await moi();
  const id = f.get('id'), m = entier(f.get('montant'), 1);
  if (!estUuid(id) || m === null) return { erreur: 'Montant invalide.' };
  try {
    const reste = await rpc(s.jeton, 'ajouter_reglement', { p_document: id, p_montant: m, p_mode: mode(f.get('mode')) });
    revalidatePath(`/b/documents/${id}`);
    return { ok: reste > 0 ? `Paiement noté. Reste à payer : ${new Intl.NumberFormat('fr-FR').format(reste)} F.` : 'Facture soldée.' };
  } catch (e) { return { erreur: message(e) }; }
}

export async function convertir(_, f) {
  const s = await moi();
  const id = f.get('id'), paye = entier(f.get('paye') || '0');
  if (!estUuid(id) || paye === null) return { erreur: 'Montant invalide.' };
  let fid;
  try { fid = await rpc(s.jeton, 'convertir_devis', { p_devis: id, p_paye: paye, p_mode: mode(f.get('mode')) }); } catch (e) { return { erreur: message(e) }; }
  redirect(`/b/documents/${fid}?nouveau=1`);
}

export async function annuler(_, f) {
  const s = await gerant();
  const id = f.get('id');
  if (!estUuid(id)) return { erreur: 'Demande invalide.' };
  try { await rpc(s.jeton, 'annuler_document', { p_document: id, p_motif: texte(f.get('motif'), 200) }); } catch (e) { return { erreur: message(e) }; }
  revalidatePath(`/b/documents/${id}`);
  return { ok: 'Document annulé.' };
}

export async function modifierBoutique(_, f) {
  const s = await gerant();
  const nom = texte(f.get('nom'), 80);
  if (nom.length < 2) return { erreur: 'Indiquez le nom de la boutique.' };
  try {
    await rpc(s.jeton, 'modifier_boutique', { p_nom: nom, p_telephone: texte(f.get('telephone'), 30), p_adresse: texte(f.get('adresse'), 200),
      p_ninea: texte(f.get('ninea'), 40), p_rccm: texte(f.get('rccm'), 60), p_pied: texte(f.get('pied'), 400) });
  } catch (e) { return { erreur: message(e) }; }
  revalidatePath('/b', 'layout');
  return { ok: 'Enregistré.' };
}

export async function ajouterVendeur(_, f) {
  const s = await gerant();
  if (!s.active) return { erreur: message(new Error('ABONNEMENT_EXPIRE')) };
  const nom = texte(f.get('nom'), 80), e = email(f.get('email')), p = String(f.get('motdepasse') || '');
  if (nom.length < 2 || !e) return { erreur: 'Indiquez le nom et un e-mail valide.' };
  if (p.length < 8) return { erreur: 'Mot de passe : au moins 8 caractères.' };
  let u;
  try { u = await creerUtilisateur(e, p, nom); } catch (err) {
    return { erreur: err.statut === 422 || /already|registered|exists/i.test(err.message) ? 'Cet e-mail a déjà un compte.' : 'Création impossible pour le moment.' };
  }
  try { await rpcServeur('ajouter_vendeur', { p_boutique: s.boutique.id, p_user: u.id, p_nom: nom }); } catch {
    await supprimerUtilisateur(u.id).catch(() => {});
    return { erreur: 'Création impossible pour le moment.' };
  }
  revalidatePath('/b/equipe');
  return { ok: `Compte créé. Donnez à ${nom} son e-mail et son mot de passe pour se connecter.` };
}

export async function activerVendeur(_, f) {
  const s = await gerant();
  const id = f.get('id');
  if (!estUuid(id)) return { erreur: 'Demande invalide.' };
  try { await rpc(s.jeton, 'modifier_membre', { p_user: id, p_actif: f.get('actif') === 'oui' }); } catch (e) { return { erreur: message(e) }; }
  revalidatePath('/b/equipe');
  return { ok: 'Enregistré.' };
}

export async function motDePasse(_, f) {
  const s = await moi();
  const p = String(f.get('motdepasse') || '');
  if (p.length < 8) return { erreur: 'Au moins 8 caractères.' };
  try { await changerMotDePasse(s.jeton, p); } catch { return { erreur: 'Changement impossible. Reconnectez-vous puis réessayez.' }; }
  return { ok: 'Mot de passe changé.' };
}
