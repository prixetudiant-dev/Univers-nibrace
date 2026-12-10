'use client';
import { useMemo, useState } from 'react';
import Formulaire from './Formulaire';
import { fcfa, totaux } from '../lib/outils.mjs';
import { MODES } from '../lib/config.mjs';

const nombre = (v) => { const n = parseInt(String(v).replace(/\D/g, ''), 10); return Number.isFinite(n) ? n : 0; };

export default function Vente({ action, produits, clients, typeInitial }) {
  const [type, setType] = useState(typeInitial);
  const [lignes, setLignes] = useState([]);
  const [q, setQ] = useState('');
  const [remise, setRemise] = useState('');
  const [tva, setTva] = useState('0');
  const [paye, setPaye] = useState(null);
  const [client, setClient] = useState('');
  const trouves = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? produits.filter((p) => p.nom.toLowerCase().includes(t) || (p.reference || '').toLowerCase().includes(t)).slice(0, 8) : [];
  }, [q, produits]);
  const propres = lignes.map((l) => ({ ...l, quantite: nombre(l.quantite), prix_unitaire: nombre(l.prix_unitaire) }));
  const t = totaux(propres.filter((l) => l.quantite > 0), nombre(remise), nombre(tva));
  const montantPaye = paye === null ? t.total : nombre(paye);
  const fiche = clients.find((c) => c.id === client);

  const ajouter = (p) => {
    setLignes((ls) => ls.some((l) => l.produit_id === p.id) ? ls.map((l) => (l.produit_id === p.id ? { ...l, quantite: nombre(l.quantite) + 1 } : l))
      : [...ls, { produit_id: p.id, designation: p.nom, quantite: 1, prix_unitaire: p.prix_vente, stock: p.stock }]);
    setQ('');
  };
  const changer = (i, k, v) => setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v } : l)));

  return <>
    <div className="boutons" role="group" aria-label="Type de document">
      <button type="button" className={'btn ' + (type === 'facture' ? '' : 'clair')} onClick={() => setType('facture')} aria-pressed={type === 'facture'}>Vente / facture</button>
      <button type="button" className={'btn ' + (type === 'devis' ? '' : 'clair')} onClick={() => setType('devis')} aria-pressed={type === 'devis'}>Devis</button>
    </div>
    <div className="formulaire">
      <label>Ajouter un article<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom ou référence du produit" /></label>
      {trouves.length > 0 && <div className="liste" style={{ margin: 0 }}>{trouves.map((p) => <div key={p.id} role="button" tabIndex={0} style={{ cursor: 'pointer' }}
        onClick={() => ajouter(p)} onKeyDown={(e) => { if (e.key === 'Enter') ajouter(p); }}>
        <span>{p.nom}<small>{fcfa(p.prix_vente)}</small></span><span className={'badge ' + (p.stock > 0 ? 'vert' : 'rouge')}>{p.stock} en stock</span></div>)}</div>}
      {q.trim() && !trouves.length && <p className="note">Aucun produit trouvé.</p>}
      <button type="button" className="btn clair petit" onClick={() => setLignes((ls) => [...ls, { designation: '', quantite: 1, prix_unitaire: '' }])}>+ Ligne libre (service, article hors stock)</button>
      {lignes.length > 0 && <div>
        <div className="ligne-vente note"><span>Article</span><span>Qté</span><span>Prix</span><span /></div>
        {lignes.map((l, i) => <div className="ligne-vente" key={i}>
          {l.produit_id ? <span>{l.designation}{type === 'facture' && nombre(l.quantite) > l.stock && <small className="erreur" style={{ display: 'block' }}>Stock : {l.stock}</small>}</span>
            : <input aria-label="Désignation" value={l.designation} onChange={(e) => changer(i, 'designation', e.target.value)} placeholder="Désignation" />}
          <input aria-label="Quantité" inputMode="numeric" value={l.quantite} onChange={(e) => changer(i, 'quantite', e.target.value)} />
          <input aria-label="Prix unitaire" inputMode="numeric" value={l.prix_unitaire} onChange={(e) => changer(i, 'prix_unitaire', e.target.value)} />
          <button type="button" aria-label={`Retirer ${l.designation || 'la ligne'}`} onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))}>×</button>
        </div>)}
      </div>}
    </div>

    <Formulaire action={action} bouton={type === 'devis' ? 'Enregistrer le devis' : 'Enregistrer la vente'}>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="lignes" value={JSON.stringify(propres.map(({ produit_id, designation, quantite, prix_unitaire }) => ({ produit_id, designation, quantite, prix_unitaire })))} />
      <label>Client<select name="client_id" value={client} onChange={(e) => setClient(e.target.value)}>
        <option value="">{type === 'devis' ? 'Nouveau client' : 'Client de passage / nouveau client'}</option>
        {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}{c.telephone ? ` (${c.telephone})` : ''}</option>)}
      </select></label>
      {!fiche && <div className="deux">
        <label>Nom du client<input name="client_nom" maxLength={100} /></label>
        <label>Téléphone<input name="client_tel" type="tel" maxLength={30} /></label>
      </div>}
      <div className="deux">
        <label>Remise (F)<input name="remise" inputMode="numeric" value={remise} onChange={(e) => setRemise(e.target.value)} placeholder="0" /></label>
        <label>TVA<select name="tva" value={tva} onChange={(e) => setTva(e.target.value)}><option value="0">Sans TVA</option><option value="18">TVA 18 %</option></select></label>
      </div>
      <div>
        {(nombre(remise) > 0 || t.tva > 0) && <><div className="total note" style={{ fontSize: 16 }}><span>Sous-total</span><span>{fcfa(t.sousTotal)}</span></div>
          {nombre(remise) > 0 && <div className="total note" style={{ fontSize: 16 }}><span>Remise</span><span>−{fcfa(nombre(remise))}</span></div>}
          {t.tva > 0 && <div className="total note" style={{ fontSize: 16 }}><span>TVA {tva} %</span><span>{fcfa(t.tva)}</span></div>}</>}
        <div className="total"><span>Total</span><span>{fcfa(t.total)}</span></div>
      </div>
      {type === 'facture' ? <>
        <div className="deux">
          <label>Montant payé maintenant (F)<input name="paye" inputMode="numeric" value={paye === null ? String(t.total) : paye} onChange={(e) => setPaye(e.target.value)} /></label>
          <label>Moyen de paiement<select name="mode" defaultValue="especes">{Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        {montantPaye < t.total && <p className="bandeau" style={{ margin: 0 }}>Reste à payer : <strong>{fcfa(t.total - montantPaye)}</strong>, noté en dette{!fiche ? ' (indiquez le nom et le téléphone du client)' : ''}.</p>}
        {montantPaye < t.total && <label>Date prévue de paiement<input name="echeance" type="date" /></label>}
      </> : <label>Valable jusqu’au<input name="echeance" type="date" /></label>}
      <label>Note<input name="note" maxLength={500} /></label>
    </Formulaire>
  </>;
}
