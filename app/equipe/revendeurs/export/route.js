import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire } from '../../../../lib/session.mjs';
import { ETATS_COMMANDE } from '../../../../lib/etats.mjs';
import { COMMISSIONS, STATUTS, csv } from '../../../../lib/revendeurs.mjs';

export const dynamic = 'force-dynamic';
const jour = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { timeZone: 'Africa/Dakar' }) : '');

export async function GET(req) {
  const { jeton } = await exiger('revendeurs');
  const ventes = new URL(req.url).searchParams.get('type') === 'ventes';
  let lignes;
  if (ventes) {
    const l = [];
    for (let i = 0; ; i += 1000) { // la base renvoie 1000 lignes au plus par lecture
      const page = await lire(() => base(jeton, `reseller_commissions?select=*,resellers(nom,code),orders(order_number,status,total_fcfa,paid_at)&order=cree_at.desc,id&limit=1000&offset=${i}`));
      l.push(...page);
      if (page.length < 1000) break;
    }
    lignes = [['Date', 'Commande', 'État', 'Payée le', 'Revendeur', 'Code', 'Total commande', 'Prix des ordinateurs', 'Taux %', 'Commission', 'Statut commission', 'Alerte'],
      ...l.map((v) => [jour(v.cree_at), v.orders.order_number, ETATS_COMMANDE[v.orders.status], jour(v.orders.paid_at), v.resellers.nom, v.resellers.code, v.orders.total_fcfa, v.base_fcfa, String(v.taux).replace('.', ','), v.montant_fcfa, COMMISSIONS[v.statut], v.suspect])];
  } else {
    const l = await lire(() => base(jeton, 'rpc/resellers_list', 'POST', {}));
    lignes = [['Nom', 'Code', 'Statut', 'WhatsApp', 'E-mail', 'Ville', 'Quartier', 'Inscrit le', 'Clients', 'Commandes', 'Ventes confirmées', 'Chiffre d’affaires', 'Commissions en attente', 'Commissions gagnées', 'Déjà payé', 'Solde disponible'],
      ...l.map((r) => [r.nom, r.code, STATUTS[r.statut], r.whatsapp.replace('+', ''), r.email, r.ville, r.quartier, jour(r.cree_at), r.clients, r.commandes, r.commandes_validees, r.ca, r.attente, r.gains, r.paye, r.disponible])];
  }
  return new Response(csv(lignes), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${ventes ? 'ventes-revendeurs' : 'revendeurs'}.csv"`, 'Cache-Control': 'no-store' } });
}
