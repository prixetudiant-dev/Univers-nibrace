'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import FormCarte from '../../components/FormCarte';
import { usePanier } from '../../components/Panier';
import { fcfa, lienWhatsApp } from '../../lib/outils.mjs';
import { PAIEMENTS } from '../../lib/config.mjs';

export default function Page() {
  const { lignes, pret, fixer, vider } = usePanier();
  const [etat, setEtat] = useState({});
  const [enLigne, setEnLigne] = useState(false);
  const [mode, setMode] = useState('whatsapp');
  const [etudiant, setEtudiant] = useState(false);
  useEffect(() => {
    fetch('/api/paiement').then((r) => r.json()).then((d) => { if (d.disponible) { setEnLigne(true); setMode('en_ligne'); } }).catch(() => {});
  }, []);
  const payerEnLigne = enLigne && mode === 'en_ligne' && !etudiant;
  const total = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);

  async function commander(e) {
    e.preventDefault();
    if (etat.envoi) return;
    const f = new FormData(e.currentTarget);
    setEtat({ envoi: true });
    try {
      const r = await fetch('/api/commande', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        nom: f.get('nom'), telephone: f.get('telephone'), adresse: f.get('adresse'), site: f.get('site'),
        etudiant: f.get('etudiant') === 'on', paiement: payerEnLigne ? 'en_ligne' : 'whatsapp', articles: lignes.map((l) => ({ product_id: l.id, quantity: l.quantite })),
      }) });
      const d = await r.json();
      if (r.status >= 500) {
        // Le site ne peut pas enregistrer la commande : le client l'envoie directement sur WhatsApp.
        setEtat({ erreur: 'L’enregistrement ne marche pas pour le moment. Envoyez votre commande sur WhatsApp :', secours: lienWhatsApp(
          'Bonjour Univers Nibrace, je souhaite commander :\n' + lignes.map((l) => `- ${l.quantite} x ${l.nom}`).join('\n')
          + `\nTotal hors livraison : ${fcfa(total)}\nNom : ${f.get('nom')}\nTéléphone : ${f.get('telephone')}\nAdresse : ${f.get('adresse')}`
          + (f.get('etudiant') === 'on' ? '\nJe demande la remise étudiante.' : '')) });
        return;
      }
      if (!r.ok) throw new Error(d.erreur);
      if (d.paiement) { vider(); window.location.assign(d.paiement); return; }
      const message = `Bonjour Univers Nibrace, je confirme ma commande ${d.numero} :\n`
        + lignes.map((l) => `- ${l.quantite} x ${l.nom}`).join('\n') + `\nTotal hors livraison : ${fcfa(d.total)}`
        + (d.remise === 'demandee' ? '\nJe demande la remise étudiante.' : '');
      vider();
      setEtat({ fini: d, lien: lienWhatsApp(message), client: { nom: f.get('nom'), telephone: f.get('telephone') } });
    } catch (err) {
      setEtat({ erreur: err instanceof TypeError || !err.message ? 'Connexion impossible. Réessayez.' : err.message });
    }
  }

  if (etat.fini) return <div className="page etroite">
    <h1>Commande {etat.fini.numero} enregistrée</h1>
    <p>Total hors livraison : <strong>{fcfa(etat.fini.total)}</strong>. Vos articles sont réservés 48 heures.</p>
    {etat.fini.remise === 'demandee' && <>
      <h2>Votre carte d’étudiant</h2>
      <p>Ajoutez-la pour demander vos −10 % (hors téléphones).</p>
      <FormCarte client={etat.client} />
      <h2>Confirmer la commande</h2></>}
    {etat.fini.horsLigne && <p className="conseil">Le paiement en ligne ne marche pas pour le moment : vous paierez à la livraison, en boutique, par Wave ou Orange Money. Vos articles restent réservés.</p>}
    <p>Dernière étape : envoyez votre commande sur WhatsApp pour que nous la confirmions.</p>
    <a className="btn" href={etat.lien}>Envoyer sur WhatsApp</a>
  </div>;
  if (!pret) return <div className="page etroite"><h1>Mon panier</h1></div>;
  if (!lignes.length) return <div className="page etroite"><h1>Mon panier</h1><p>Votre panier est vide.</p><Link className="btn" href="/">Voir les ordinateurs</Link></div>;

  return <div className="page etroite">
    <h1>Mon panier</h1>
    {lignes.map((l) => <div className="ligne" key={l.id}>
      <div><strong>{l.nom}</strong><br />{fcfa(l.prix)}</div>
      <div className="qte">
        <button aria-label={`Retirer un ${l.nom}`} onClick={() => fixer(l.id, l.quantite - 1)}>−</button>
        <span>{l.quantite}</span>
        <button aria-label={`Ajouter un ${l.nom}`} disabled={l.quantite >= l.max} onClick={() => fixer(l.id, l.quantite + 1)}>+</button>
      </div>
    </div>)}
    <p className="total"><span>Total hors livraison</span><strong>{fcfa(total)}</strong></p>
    <form onSubmit={commander} className="formulaire">
      <label>Nom complet<input name="nom" required maxLength={100} autoComplete="name" /></label>
      <label>Téléphone<input name="telephone" type="tel" required placeholder="77 123 45 67" autoComplete="tel" /></label>
      <label>Adresse de livraison<textarea name="adresse" required rows={2} maxLength={300} autoComplete="street-address" /></label>
      {lignes.every((l) => l.sansRemise) ? <p className="note">Pas de remise étudiante sur les téléphones.</p>
        : <label className="case"><input type="checkbox" name="etudiant" checked={etudiant} onChange={(e) => setEtudiant(e.target.checked)} />Je suis étudiant(e) : je demande −10 %{lignes.some((l) => l.sansRemise) && ' (hors téléphones)'}</label>}
      <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {enLigne ? <fieldset className="choix-paiement">
        <legend>Paiement</legend>
        <label className="case"><input type="radio" name="mode" value="en_ligne" checked={mode === 'en_ligne' && !etudiant} disabled={etudiant} onChange={() => setMode('en_ligne')} />
          Payer maintenant : Wave, Orange Money, Free Money ou carte bancaire</label>
        <label className="case"><input type="radio" name="mode" value="whatsapp" checked={mode === 'whatsapp' || etudiant} onChange={() => setMode('whatsapp')} />
          Payer plus tard : {PAIEMENTS}, après confirmation sur WhatsApp</label>
        {etudiant && <p className="note">Avec la remise étudiante, vous payez après la vérification de votre carte.</p>}
        <p className="note">La livraison se règle à part, selon votre quartier.</p>
      </fieldset>
        : <p className="conseil paiement"><strong>Paiement :</strong> {PAIEMENTS}. Vous réglez après confirmation de votre commande sur WhatsApp.</p>}
      {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
      {etat.secours && <a className="btn" href={etat.secours}>Commander sur WhatsApp</a>}
      <button className={etat.secours ? 'btn clair' : 'btn'} disabled={etat.envoi}>{etat.envoi ? 'Envoi…' : etat.secours ? 'Réessayer' : payerEnLigne ? 'Commander et payer' : 'Commander'}</button>
      <p className="note">Vos coordonnées servent uniquement à traiter votre commande.</p>
    </form>
    <p className="note">Besoin d’un devis pour votre entreprise ou votre école ? <Link href="/proforma">Obtenir une facture pro-forma</Link></p>
  </div>;
}
