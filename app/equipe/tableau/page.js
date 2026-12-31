import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import Installer from '../../../components/Installer';
import MenuEquipe from '../../../components/MenuEquipe';
import Veille from '../../../components/Veille';
import { base } from '../../../lib/supabase.mjs';
import { jetonEquipe, lire, mesDroits, peut } from '../../../lib/session.mjs';
import { fcfa } from '../../../lib/outils.mjs';
import { seDeconnecter } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tableau de bord' };
const n = (v) => new Intl.NumberFormat('fr-FR').format(v || 0);

function Chiffre({ valeur, texte, lien, alerte }) {
  const c = <><b>{valeur}</b><span>{texte}</span></>;
  const classe = 'chiffre' + (alerte ? ' alerte' : '');
  return lien ? <Link prefetch={false} className={classe} href={lien}>{c}</Link> : <div className={classe}>{c}</div>;
}

export default async function Page() {
  const jeton = await jetonEquipe();
  const droits = await mesDroits(jeton);
  let t = {};
  try { t = await lire(() => base(jeton, 'rpc/team_dashboard', 'POST', {})) || {}; } catch (e) {
    unstable_rethrow(e); // redirection vers la connexion
    console.error('tableau', e.message);
  }
  const rev = peut(droits, 'revendeurs') ? await Promise.all([base(jeton, 'resellers?select=id&statut=eq.en_attente'), base(jeton, 'reseller_withdrawals?select=id&statut=in.(en_attente,approuve)'),
    base(jeton, 'reseller_commissions?select=id&suspect=not.is.null&controle=is.null&statut=neq.annulee')]).then((l) => l.map((x) => x.length)).catch((e) => { console.error('tableau', e.message); return null; }) : null;
  const ventes = 'ca_jour' in t, stock = 'produits_en_ligne' in t, gerant = peut(droits, 'parametres');
  const attente = (t.commandes_a_traiter || 0) + (t.cartes_en_attente || 0) + (t.assistance_en_attente || 0) + (rev ? rev[0] + rev[1] : 0);
  const signal = [t.derniere_commande, t.derniere_carte, t.derniere_assistance].join('|');
  return <div className="page etroite"><Veille signal={signal} attente={attente} titre="UN Gestion" />
    <MenuEquipe droits={droits} ici="tableau" /><h1>Tableau de bord</h1>
    <Installer />
    {ventes && <section className="section"><h2>Ventes</h2><div className="chiffres">
      <Chiffre valeur={fcfa(t.ca_jour)} texte={`Aujourd’hui (${n(t.ventes_jour)} vente${t.ventes_jour > 1 ? 's' : ''})`} lien="/equipe/commandes" />
      <Chiffre valeur={fcfa(t.ca_semaine)} texte="7 derniers jours" />
      <Chiffre valeur={fcfa(t.ca_mois)} texte="Ce mois-ci" />
    </div><p className="note">Commandes payées, en préparation, expédiées ou livrées passées par le site.</p></section>}
    <section className="section"><h2>À faire</h2><div className="chiffres">
      {ventes && <Chiffre valeur={n(t.commandes_a_traiter)} texte="Commandes à traiter" lien="/equipe/commandes" alerte={t.commandes_a_traiter > 0} />}
      {'cartes_en_attente' in t && <Chiffre valeur={n(t.cartes_en_attente)} texte="Cartes étudiantes à vérifier" lien="/equipe" alerte={t.cartes_en_attente > 0} />}
      {'assistance_en_attente' in t && <Chiffre valeur={n(t.assistance_en_attente)} texte={`Demandes d’assistance (${n(t.assistance_en_cours)} en cours)`} lien="/equipe/assistance" alerte={t.assistance_en_attente > 0} />}
      {rev && <Chiffre valeur={n(rev[0] + rev[1] + rev[2])} texte={`Revendeurs : ${rev[0]} inscription${rev[0] > 1 ? 's' : ''}, ${rev[1]} retrait${rev[1] > 1 ? 's' : ''}, ${rev[2]} vente${rev[2] > 1 ? 's' : ''} à vérifier`} lien="/equipe/revendeurs" alerte={rev[0] + rev[1] + rev[2] > 0} />}
      {stock && <Chiffre valeur={n(t.brouillons)} texte="Produits à finir" lien="/equipe/produits" />}
      {!ventes && !stock && !('cartes_en_attente' in t) && !('assistance_en_attente' in t) && <p>Rien à faire pour le moment.</p>}
    </div><p className="note">Cette page se met à jour toute seule et sonne quand une commande, une carte ou une demande arrive, tant que l’application est ouverte.</p></section>
    {stock && <section className="section"><h2>Stock</h2><div className="chiffres">
      <Chiffre valeur={n(t.produits_en_ligne)} texte="Produits en ligne" lien="/equipe/produits" />
      <Chiffre valeur={n(t.nb_stock_bas)} texte="Stock bas ou épuisé" lien="/equipe/produits" alerte={t.nb_stock_bas > 0} />
    </div>{t.stock_bas?.length > 0 && <dl>{t.stock_bas.map((p) => <div key={p.nom}><dt>{p.nom}</dt><dd>{p.reste > 0 ? `${n(p.reste)} restant${p.reste > 1 ? 's' : ''}` : 'Épuisé'}</dd></div>)}</dl>}</section>}
    {'visiteurs_jour' in t && <section className="section"><h2>Visiteurs</h2><div className="chiffres">
      <Chiffre valeur={n(t.visiteurs_jour)} texte="Aujourd’hui" lien="/equipe/visiteurs" />
      <Chiffre valeur={n(t.visiteurs_semaine)} texte="7 derniers jours" lien="/equipe/visiteurs" />
    </div></section>}
    {gerant && <section className="section"><h2>Gérer</h2><div className="boutons">
      <Link prefetch={false} className="btn blanc" href="/equipe/comptes">Comptes de l’équipe</Link>
      <Link prefetch={false} className="btn blanc" href="/equipe/reglages">Réglages du site</Link>
      <Link prefetch={false} className="btn blanc" href="/" target="_blank">Voir le site</Link>
    </div></section>}
    <form action={seDeconnecter} className="section"><button className="btn blanc">Se déconnecter</button></form>
  </div>;
}
