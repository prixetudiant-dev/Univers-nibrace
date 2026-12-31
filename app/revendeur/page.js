import Link from 'next/link';
import { redirect } from 'next/navigation';
import Copier from '../../components/Copier';
import FormAction from '../../components/FormAction';
import { fcfa, lienWhatsApp } from '../../lib/outils.mjs';
import { ETATS_COMMANDE, quand } from '../../lib/etats.mjs';
import { COMMISSIONS, MOYENS, RETRAITS, lienRevendeur, nomDuMois, texteDePartage } from '../../lib/revendeurs.mjs';
import { jetonRevendeur, monEspace } from '../../lib/session-revendeur.mjs';
import { nouveauMotDePasse, retirer, seDeconnecter } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mon espace revendeur' };
const Chiffre = ({ valeur, texte }) => <div className="chiffre"><b>{valeur}</b><span>{texte}</span></div>;
const ETAT = {
  en_attente: 'Votre demande est en cours de vérification. Votre code et votre lien apparaîtront ici dès l’activation.',
  refuse: 'Votre demande a été refusée.',
  suspendu: 'Votre compte est suspendu : votre code ne marche plus et les retraits sont bloqués.',
};

export default async function Page() {
  const jeton = await jetonRevendeur();
  let r;
  try { r = await monEspace(jeton); } catch (e) { if (e.statut === 401) redirect('/revendeur/connexion'); throw e; }
  if (!r) redirect('/revendeur/connexion');
  const c = r.chiffres, max = Math.max(1, ...r.mois.map((m) => m.commissions)), actif = r.statut === 'actif';
  return <div className="page etroite"><h1>Bonjour {r.nom.split(' ')[0]}</h1>
    {!actif && <div className="conseil" role="status"><p><strong>{ETAT[r.statut]}</strong></p>{r.motif && <p>Motif : {r.motif}</p>}
      <p><a className="btn whatsapp" href={lienWhatsApp(`Bonjour Univers Nibrace, c’est ${r.nom}, au sujet de mon compte revendeur.`)}>Écrire sur WhatsApp</a></p></div>}
    {actif && <section className="conseil"><h2>Votre code : {r.code}</h2>
      <p className="rev-lien">{lienRevendeur(r.code)}</p>
      <div className="boutons"><a className="btn whatsapp" href={'https://wa.me/?text=' + encodeURIComponent(texteDePartage(r.code))}>Partager sur WhatsApp</a><Copier texte={lienRevendeur(r.code)}>Copier le lien</Copier></div>
      <p className="note">Commission : {String(r.taux).replace('.', ',')} % sur chaque ordinateur commandé sur le site avec votre lien ou votre code.</p></section>}

    <section className="section"><h2>Mes commissions</h2><div className="chiffres">
      <Chiffre valeur={fcfa(c.disponible)} texte="Disponible pour un retrait" />
      <Chiffre valeur={fcfa(c.attente)} texte="En attente" />
      <Chiffre valeur={fcfa(c.paye)} texte="Déjà payé" />
      <Chiffre valeur={fcfa(c.gains)} texte="Total gagné depuis l’inscription" />
    </div>{c.disponible < 0 && <p className="note">Une commande déjà payée a été remboursée : ce montant sera déduit de vos prochains gains.</p>}</section>
    <section className="section"><h2>Mes ventes</h2><div className="chiffres">
      <Chiffre valeur={c.clients} texte="Clients apportés" />
      <Chiffre valeur={c.commandes} texte="Commandes générées" />
      <Chiffre valeur={c.commandes_attente} texte="Commandes en attente" />
      <Chiffre valeur={c.commandes_validees} texte="Commandes validées" />
    </div></section>

    <section className="section"><h2>Mes 6 derniers mois</h2>
      <ul className="rev-mois" aria-label="Commissions par mois">{r.mois.map((m) => <li key={m.mois}>
        <span>{nomDuMois(m.mois)}</span><i aria-hidden="true"><b style={{ width: `${(m.commissions / max) * 100}%` }} /></i><span><strong>{fcfa(m.commissions)}</strong><small>{m.ventes} vente{m.ventes > 1 ? 's' : ''}</small></span></li>)}</ul>
      <p className="note">Commissions par mois de commande, sans les commandes annulées.</p></section>

    {actif && <section className="section"><h2>Demander un retrait</h2>
      {c.disponible < r.retrait_min ? <p>Le retrait est possible à partir de {fcfa(r.retrait_min)}. Vous avez {fcfa(Math.max(0, c.disponible))} disponibles.</p>
        : <FormAction key={c.disponible} action={retirer} bouton="Demander le retrait">
          <label>Montant (de {fcfa(r.retrait_min)} à {fcfa(c.disponible)})<input name="montant" inputMode="numeric" required maxLength={12} defaultValue={c.disponible} /></label>
          <label>Moyen de paiement<select name="moyen" required defaultValue=""><option value="">Choisir…</option>{Object.entries(MOYENS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label>Nom du bénéficiaire<input name="beneficiaire" required maxLength={100} defaultValue={r.nom} /></label>
          <label>Numéro de téléphone ou compte bancaire<input name="coordonnees" required minLength={6} maxLength={60} autoComplete="off" /></label>
        </FormAction>}
      {r.retraits.length > 0 && <dl className="section">{r.retraits.map((w) => <div key={w.cree_at}><dt>{quand(w.cree_at)}<br />{MOYENS[w.moyen]}</dt>
        <dd>{fcfa(w.montant)} · {RETRAITS[w.statut]}{w.reference && <><br /><small>Référence : {w.reference}</small></>}{w.motif && <><br /><small>Motif : {w.motif}</small></>}</dd></div>)}</dl>}</section>}

    <section className="section"><h2>Historique des ventes</h2>
      {r.ventes.length === 0 ? <p>Aucune vente pour l’instant.{actif && ' Partagez votre lien pour commencer.'}</p>
        : <dl>{r.ventes.map((v) => <div key={v.numero}><dt><strong>{v.numero}</strong><br />{quand(v.cree_at)}<br />{fcfa(v.total)} · {ETATS_COMMANDE[v.commande]}</dt>
          <dd>{v.montant > 0 ? <>{fcfa(v.montant)}<br /><small>{COMMISSIONS[v.statut]}{v.verification && v.statut !== 'annulee' && ', en vérification'}</small></> : <small>Pas de commission</small>}</dd></div>)}</dl>}</section>
    <section className="section"><h2>Messages</h2>{r.messages.map((m, i) => <div className="ligne" key={i}><div><strong>{m.titre}</strong><br />{m.message}<br /><small>{quand(m.cree_at)}</small></div></div>)}</section>

    <details><summary>Changer mon mot de passe</summary><FormAction action={nouveauMotDePasse} bouton="Changer" vider>
      <label>Mot de passe actuel<input name="actuel" type="password" required autoComplete="current-password" /></label>
      <label>Nouveau mot de passe<input name="nouveau" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></label>
    </FormAction></details>
    <p><Link href="/conditions-revendeur">Conditions du programme</Link></p>
    <form action={seDeconnecter} className="section"><button className="btn clair">Se déconnecter</button></form>
  </div>;
}
