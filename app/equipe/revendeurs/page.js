import Link from 'next/link';
import FormAction from '../../../components/FormAction';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire } from '../../../lib/session.mjs';
import { fcfa } from '../../../lib/outils.mjs';
import { MOYENS, RETRAITS, STATUTS, reglagesRevendeurs } from '../../../lib/revendeurs.mjs';
import { reglages } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Revendeurs' };
const simple = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default async function Page({ searchParams }) {
  const { jeton, droits } = await exiger('revendeurs');
  const p = await searchParams;
  const q = typeof p.q === 'string' ? p.q.trim().slice(0, 60) : '', statut = Object.hasOwn(STATUTS, String(p.statut)) ? p.statut : '';
  const [tous, retraits, [reg]] = await lire(() => Promise.all([base(jeton, 'rpc/resellers_list', 'POST', {}),
    base(jeton, 'reseller_withdrawals?select=id,montant_fcfa,moyen,statut,reseller_id,resellers(nom)&statut=in.(en_attente,approuve)&order=cree_at'), base(jeton, 'site_settings?select=value&key=eq.revendeurs')]));
  const r = reglagesRevendeurs(reg?.value);
  const mots = simple(q), chiffres = q.replace(/\D/g, '');
  const liste = tous.filter((x) => (!statut || x.statut === statut) && (!q || simple(x.nom).includes(mots) || simple(x.code).includes(mots.replace(/\s/g, '')) || (chiffres.length > 2 && x.whatsapp.includes(chiffres))));
  const total = (k) => tous.reduce((s, x) => s + x[k], 0), attente = tous.filter((x) => x.statut === 'en_attente').length, averifier = tous.filter((x) => x.a_verifier > 0);
  return <div className="page etroite"><MenuEquipe droits={droits} ici="revendeurs" /><h1>Revendeurs</h1>
    <div className="chiffres">
      <div className="chiffre"><b>{tous.filter((x) => x.statut === 'actif').length}</b><span>Revendeurs actifs</span></div>
      <div className="chiffre"><b>{fcfa(total('ca'))}</b><span>Ventes confirmées apportées</span></div>
      <div className="chiffre"><b>{fcfa(tous.reduce((s, x) => s + Math.max(0, x.disponible) + x.retraits_en_cours, 0))}</b><span>Commissions à payer</span></div>
      <div className="chiffre"><b>{fcfa(total('paye'))}</b><span>Commissions déjà payées</span></div>
    </div>
    {retraits.length > 0 && <section className="section"><h2>Retraits à traiter</h2>{retraits.map((w) => <Link prefetch={false} className="ligne" key={w.id} href={`/equipe/revendeurs/${w.reseller_id}#retraits`}>
      <span><strong>{w.resellers.nom}</strong><br />{MOYENS[w.moyen]}</span><span><strong>{fcfa(w.montant_fcfa)}</strong><br />{RETRAITS[w.statut]}</span></Link>)}</section>}
    {averifier.length > 0 && <section className="section"><h2>Ventes à vérifier</h2>{averifier.map((x) => <Link prefetch={false} className="ligne" key={x.id} href={`/equipe/revendeurs/${x.id}#ventes`}><span><strong>{x.nom}</strong></span><span>{x.a_verifier} vente{x.a_verifier > 1 ? 's' : ''}</span></Link>)}</section>}
    <section className="section"><h2>Liste</h2>
      <form className="formulaire" action="/equipe/revendeurs"><label>Nom, téléphone ou code<input name="q" type="search" defaultValue={q} maxLength={60} /></label>{statut && <input type="hidden" name="statut" value={statut} />}<button className="btn clair">Rechercher</button></form>
      <nav className="filtres section" aria-label="Statut"><Link prefetch={false} href="/equipe/revendeurs" aria-current={statut ? undefined : 'page'}>Tous ({tous.length})</Link>
        {Object.entries(STATUTS).map(([k, t]) => <Link prefetch={false} key={k} href={'/equipe/revendeurs?statut=' + k} aria-current={k === statut ? 'page' : undefined}>{t}{k === 'en_attente' && attente > 0 && ` (${attente})`}</Link>)}</nav>
      {liste.length === 0 && <p>Aucun revendeur ici.</p>}
      {liste.map((x) => <Link prefetch={false} className="ligne" key={x.id} href={'/equipe/revendeurs/' + x.id}><span><strong>{x.nom}</strong><br />{x.code} · {STATUTS[x.statut]}<br /><small>{x.ville}, {x.quartier}</small></span>
        <span><strong>{fcfa(x.ca)}</strong><br />{x.commandes_validees} vente{x.commandes_validees > 1 ? 's' : ''}</span></Link>)}
      <div className="boutons"><a className="btn clair" href="/equipe/revendeurs/export?type=revendeurs">Exporter les revendeurs</a><a className="btn clair" href="/equipe/revendeurs/export?type=ventes">Exporter les ventes</a></div>
      <p className="note">Fichiers CSV, à ouvrir avec Excel.</p></section>
    <details><summary>Réglages du programme</summary><FormAction action={reglages} bouton="Enregistrer">
      <label className="case"><input type="checkbox" name="actif" defaultChecked={r.actif} />Programme ouvert (décochez pour arrêter les inscriptions et les codes)</label>
      <label>Commission standard (%)<input name="taux" inputMode="numeric" required defaultValue={r.taux} /></label>
      <label>Durée du lien (jours)<input name="jours" inputMode="numeric" required defaultValue={r.jours} /></label>
      <label>Retrait minimum (FCFA)<input name="retrait_min" inputMode="numeric" required defaultValue={r.retraitMin} /></label>
    </FormAction></details>
  </div>;
}
