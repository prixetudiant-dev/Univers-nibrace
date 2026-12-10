import { rpcServeur } from '../../../lib/supabase.mjs';
import { telephone, texte, panierValide } from '../../../lib/outils.mjs';
import { ouvrirPaiement, retourWhatsApp } from '../../../lib/paiement.mjs';
import { paiementEnLigne } from '../../../lib/paydunya.mjs';

const refus = (erreur, status = 400) => Response.json({ erreur }, { status });

export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b || b.site) return refus('Demande invalide.');
  const nom = texte(b.nom, 100), adresse = texte(b.adresse, 300), tel = telephone(b.telephone), items = panierValide(b.articles);
  if (nom.length < 2) return refus('Indiquez votre nom complet.');
  if (!tel) return refus('Numéro de téléphone sénégalais invalide (exemple : 77 123 45 67).');
  if (adresse.length < 3) return refus('Indiquez votre adresse de livraison.');
  if (!items) return refus('Panier invalide.');
  const enLigne = b.paiement === 'en_ligne' && paiementEnLigne();
  try {
    // Prix, stock et remise sont recalculés par la base : rien ne vient du navigateur.
    const r = await rpcServeur('create_order', {
      p_full_name: nom, p_phone: tel, p_address: adresse, p_channel: enLigne ? 'paiement_en_ligne' : 'whatsapp', p_items: items, p_student: b.etudiant === true,
    });
    const o = Array.isArray(r) ? r[0] : r;
    const rep = { numero: o.order_number, total: o.total_fcfa, remise: o.student_discount_status, suivi: o.tracking_token };
    // Remise étudiante à vérifier : la commande suit le chemin WhatsApp (paiement après vérification).
    if (!enLigne || o.status !== 'en_attente_paiement') return Response.json(rep);
    try {
      return Response.json({ ...rep, paiement: await ouvrirPaiement(o.tracking_token) });
    } catch (e) {
      console.error('paiement', e.message);
      await retourWhatsApp(o.id).catch(() => {});
      return Response.json({ ...rep, horsLigne: true });
    }
  } catch (e) {
    if (e.message.startsWith('STOCK_INSUFFISANT')) return refus('Stock insuffisant pour un article de votre panier.', 409);
    if (e.message === 'TROP_DE_COMMANDES') return refus('Vous avez déjà des commandes en cours. Écrivez-nous sur WhatsApp pour les confirmer.', 429);
    if (e.message === 'PRODUIT_INDISPONIBLE') return refus('Un article de votre panier n’est plus disponible. Retirez-le.', 409);
    console.error('commande', e.message);
    return refus('Commande impossible pour le moment. Écrivez-nous sur WhatsApp.', 500);
  }
}
