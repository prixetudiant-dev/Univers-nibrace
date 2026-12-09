'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePanier } from './Panier';
import { fcfa } from '../lib/outils.mjs';
import { ADRESSE, WHATSAPP_AFFICHE, SITE, HORAIRES } from '../lib/config.mjs';
import { TVA, VALIDITE_JOURS, QTE_PROFORMA, NINEA, RC, totaux, numeroProforma, enLettres } from '../lib/proforma.mjs';

const montant = (n) => new Intl.NumberFormat('fr-FR').format(n);
const date = (d) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
const sansAccents = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Proforma({ catalogue, erreur }) {
  const panier = usePanier();
  const parId = useMemo(() => new Map(catalogue.map((p) => [p.id, p])), [catalogue]);
  const [lignes, setLignes] = useState([]); // { id, quantite }
  const [repris, setRepris] = useState(false);
  const [cherche, setCherche] = useState('');
  const [client, setClient] = useState({ nom: '', telephone: '', email: '', adresse: '', ninea: '' });
  const [avecTva, setAvecTva] = useState(false);
  const [doc, setDoc] = useState(null);
  const [alerte, setAlerte] = useState('');
  const cadre = useRef(null);

  // Sur téléphone, la feuille A4 est réduite pour tenir dans l'écran (l'impression reste en A4).
  useEffect(() => {
    if (!doc || !cadre.current) return;
    const ajuster = () => {
      const f = cadre.current?.firstElementChild;
      if (f) f.style.zoom = String(Math.min(1, cadre.current.clientWidth / 794));
    };
    ajuster();
    window.addEventListener('resize', ajuster);
    return () => window.removeEventListener('resize', ajuster);
  }, [doc]);

  // Reprend le panier du site, avec les prix de la base (pas ceux gardés dans le navigateur).
  useEffect(() => {
    if (repris || !panier.pret) return;
    setLignes(panier.lignes.filter((l) => parId.has(l.id)).map((l) => ({ id: l.id, quantite: l.quantite })));
    setRepris(true);
  }, [panier.pret, panier.lignes, parId, repris]);

  const choix = useMemo(() => {
    const q = sansAccents(cherche.trim());
    if (q.length < 2) return [];
    return catalogue.filter((p) => sansAccents(p.nom + ' ' + (p.ref || '')).includes(q)).slice(0, 8);
  }, [cherche, catalogue]);

  const fixer = (id, q) => setLignes((ls) => ls.map((l) => (l.id === id ? { ...l, quantite: Math.max(0, Math.min(QTE_PROFORMA, q)) } : l)).filter((l) => l.quantite > 0));
  const ajouter = (id) => {
    setLignes((ls) => (ls.some((l) => l.id === id) ? ls.map((l) => (l.id === id ? { ...l, quantite: Math.min(QTE_PROFORMA, l.quantite + 1) } : l)) : [...ls, { id, quantite: 1 }]));
    setCherche('');
  };

  const detail = lignes.map((l) => ({ ...parId.get(l.id), quantite: l.quantite })).filter((l) => l.nom);
  const t = totaux(detail, avecTva);

  function generer(e) {
    e.preventDefault();
    if (!detail.length) return setAlerte('Ajoutez au moins un article.');
    if (!client.nom.trim() || !client.telephone.trim()) return setAlerte('Le nom et le téléphone sont obligatoires.');
    setAlerte('');
    const maintenant = new Date();
    setDoc({ numero: numeroProforma(maintenant), date: maintenant, valable: new Date(maintenant.getTime() + VALIDITE_JOURS * 864e5), lignes: detail, totaux: t, avecTva, client: { ...client } });
    window.scrollTo(0, 0);
  }

  if (doc) {
    const lettres = enLettres(doc.totaux.ttc);
    return <div className="page pf-zone">
      <div className="pf-barre">
        <button className="btn clair" onClick={() => setDoc(null)}>← Modifier</button>
        <button className="btn" onClick={() => window.print()}>Télécharger en PDF / Imprimer</button>
      </div>
      <p className="note pf-barre">Sur téléphone, choisissez « Enregistrer en PDF » dans la fenêtre d’impression.</p>
      <div className="pf-cadre" ref={cadre}><article className="pf-feuille">
        <header className="pf-tete">
          <img src="/proforma/logo.jpg" alt="Univers Nibrace, prix étudiant, la qualité au meilleur prix" width="600" height="671" />
          <div className="pf-titre"><h1>FACTURE PRO-FORMA</h1><p>N° <b>{doc.numero}</b><br />Date : {date(doc.date)}<br />Valable jusqu’au : {date(doc.valable)}</p></div>
        </header>
        <div className="pf-parties">
          <div><h2>Émetteur</h2><p><b>UNIVERS NIBRACE</b><br />{ADRESSE}<br />WhatsApp : {WHATSAPP_AFFICHE}<br />{SITE.replace('https://', '')}</p></div>
          <div><h2>Client</h2><p><b>{doc.client.nom}</b><br />Tél : {doc.client.telephone}
            {doc.client.email && <><br />{doc.client.email}</>}{doc.client.adresse && <><br />{doc.client.adresse}</>}{doc.client.ninea && <><br />NINEA : {doc.client.ninea}</>}</p></div>
        </div>
        <table className="pf-articles">
          <thead><tr><th>#</th><th>Désignation</th><th className="n">Qté</th><th className="n">P.U. (FCFA)</th><th className="n">Montant (FCFA)</th></tr></thead>
          <tbody>{doc.lignes.map((l, i) => <tr key={l.id}><td>{i + 1}</td><td>{l.nom}{l.ref && <small><br />Réf. {l.ref}</small>}</td><td className="n">{l.quantite}</td><td className="n">{montant(l.prix)}</td><td className="n">{montant(l.prix * l.quantite)}</td></tr>)}</tbody>
        </table>
        <table className="pf-totaux"><tbody>
          {doc.avecTva ? <>
            <tr><td>Total HT</td><td className="n">{montant(doc.totaux.ht)} FCFA</td></tr>
            <tr><td>TVA ({TVA} %)</td><td className="n">{montant(doc.totaux.tva)} FCFA</td></tr>
            <tr className="pf-ttc"><td>Total TTC</td><td className="n">{montant(doc.totaux.ttc)} FCFA</td></tr>
          </> : <tr className="pf-ttc"><td>Total</td><td className="n">{montant(doc.totaux.ttc)} FCFA</td></tr>}
        </tbody></table>
        <p className="pf-lettres">Arrêtée la présente facture pro-forma à la somme de : <b>{lettres.charAt(0).toUpperCase() + lettres.slice(1)} francs CFA{doc.avecTva ? ' TTC' : ''}</b></p>
        <div className="pf-bas">
          <p className="pf-conditions"><b>Conditions :</b><br />
            Offre valable {VALIDITE_JOURS} jours, sous réserve de disponibilité des stocks.<br />
            Document indicatif, sans valeur de facture définitive.<br />
            Paiement : espèces en boutique, à la livraison, Wave ou Orange Money.<br />
            Ordinateurs garantis 6 mois. Remise étudiante non incluse (sur justificatif).</p>
          <div className="pf-cachet"><span>Cachet de l’entreprise</span><img src="/proforma/cachet.png" alt="Cachet Univers Nibrace" width="190" height="190" /></div>
        </div>
        <footer className="pf-pied">UNIVERS NIBRACE · {ADRESSE} · WhatsApp {WHATSAPP_AFFICHE} · {HORAIRES}<br />NINEA : {NINEA} · RC : {RC}</footer>
      </article></div>
    </div>;
  }

  return <div className="page etroite">
    <h1>Facture pro-forma</h1>
    <p>Choisissez vos articles, indiquez vos coordonnées et téléchargez votre pro-forma avec notre cachet.</p>
    {erreur && <p className="erreur" role="alert">Le catalogue ne se charge pas pour le moment. Réessayez dans un instant.</p>}

    <h2>1. Vos articles</h2>
    <label className="pf-recherche">Rechercher un produit<input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="Ex. HP EliteBook, iPhone 13…" /></label>
    {choix.length > 0 && <ul className="pf-choix">{choix.map((p) => <li key={p.id}>
      <span><strong>{p.nom}</strong><br />{fcfa(p.prix)}{p.dispo < 1 && ' · sur commande'}</span>
      <button className="btn clair" type="button" onClick={() => ajouter(p.id)}>Ajouter</button>
    </li>)}</ul>}
    {cherche.trim().length >= 2 && !choix.length && <p className="note">Aucun produit trouvé.</p>}

    {detail.length ? detail.map((l) => <div className="ligne" key={l.id}>
      <div><strong>{l.nom}</strong><br />{fcfa(l.prix)}</div>
      <div className="qte">
        <button type="button" aria-label={`Retirer un ${l.nom}`} onClick={() => fixer(l.id, l.quantite - 1)}>−</button>
        <span>{l.quantite}</span>
        <button type="button" aria-label={`Ajouter un ${l.nom}`} disabled={l.quantite >= QTE_PROFORMA} onClick={() => fixer(l.id, l.quantite + 1)}>+</button>
      </div>
    </div>) : <p className="note">Aucun article pour l’instant. Les articles de votre <Link href="/panier">panier</Link> sont repris automatiquement.</p>}

    <form onSubmit={generer} className="formulaire">
      <label className="case"><input type="checkbox" checked={avecTva} onChange={(e) => setAvecTva(e.target.checked)} />Ajouter la TVA ({TVA} %) sur la pro-forma</label>
      <p className="total"><span>{avecTva ? 'Total TTC' : 'Total'}</span><strong>{fcfa(t.ttc)}</strong></p>

      <h2>2. Vos coordonnées</h2>
      <label>Nom ou raison sociale<input required maxLength={120} autoComplete="organization" value={client.nom} onChange={(e) => setClient({ ...client, nom: e.target.value })} /></label>
      <label>Téléphone<input required type="tel" maxLength={30} autoComplete="tel" placeholder="77 123 45 67" value={client.telephone} onChange={(e) => setClient({ ...client, telephone: e.target.value })} /></label>
      <label>Email (facultatif)<input type="email" maxLength={120} autoComplete="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} /></label>
      <label>Adresse (facultatif)<input maxLength={200} autoComplete="street-address" value={client.adresse} onChange={(e) => setClient({ ...client, adresse: e.target.value })} /></label>
      <label>NINEA, pour les entreprises (facultatif)<input maxLength={30} value={client.ninea} onChange={(e) => setClient({ ...client, ninea: e.target.value })} /></label>
      {alerte && <p className="erreur" role="alert">{alerte}</p>}
      <button className="btn">Générer ma pro-forma</button>
      <p className="note">Vos coordonnées restent sur votre appareil : elles ne sont pas envoyées à la boutique.</p>
    </form>
  </div>;
}
