'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import FormCarte from '../../components/FormCarte';
import { usePanier } from '../../components/Panier';
import { RappelPanier } from '../../components/Rappels';
import { fcfa, lienWhatsApp } from '../../lib/outils.mjs';
import { PAIEMENTS, REMISE, LIVRAISON_DAKAR } from '../../lib/config.mjs';

export default function Page() {
  const { lignes, pret, fixer, vider } = usePanier();
  const [etat, setEtat] = useState({});
  const [coche, setEtudiant] = useState(false);
  const [code, setCode] = useState('');
  const avecCode = code.trim() !== '';
  const etudiant = coche && !avecCode; // pas de remise étudiante avec un code revendeur
  // Client venu par le lien d'un revendeur : son code est déjà rempli.
  useEffect(() => { fetch('/api/parrainage').then((r) => r.json()).then((d) => { if (d.code) setCode((c) => c || d.code); }).catch(() => {}); }, []);
  const total = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);
  // Estimation seulement : la base recalcule la remise et l'équipe la valide après vérification de la carte.
  const remise = lignes.filter((l) => !l.sansRemise).reduce((s, l) => s + Math.floor((l.prix * REMISE) / 100) * l.quantite, 0);
  // Après la commande, on remonte en haut pour que le client voie la confirmation.
  useEffect(() => { if (etat.fini) window.scrollTo(0, 0); }, [etat.fini]);

  async function commander(e) {
    e.preventDefault();
    if (etat.envoi) return;
    const f = new FormData(e.currentTarget);
    setEtat({ envoi: true });
    try {
      const r = await fetch('/api/commande', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        nom: f.get('nom'), telephone: f.get('telephone'), adresse: f.get('adresse'), site: f.get('site'),
        etudiant, code: code.trim(), articles: lignes.map((l) => ({ product_id: l.id, quantity: l.quantite })),
      }) });
      const d = await r.json();
      if (r.status >= 500) {
        // Le site ne peut pas enregistrer la commande : le client l'envoie directement sur WhatsApp.
        setEtat({ erreur: 'L’enregistrement ne marche pas pour le moment. Envoyez votre commande sur WhatsApp :', secours: lienWhatsApp(
          'Bonjour Univers Nibrace, je souhaite commander :\n' + lignes.map((l) => `- ${l.quantite} x ${l.nom}`).join('\n')
          + `\nTotal hors livraison : ${fcfa(total)}\nNom : ${f.get('nom')}\nTéléphone : ${f.get('telephone')}\nAdresse : ${f.get('adresse')}`
          + (avecCode ? `\nCode revendeur : ${code.trim()}` : '') + (etudiant ? '\nJe demande la remise étudiante.' : '')) });
        return;
      }
      if (!r.ok) throw new Error(d.erreur);
      const message = `Bonjour Univers Nibrace, je confirme ma commande ${d.numero} :\n`
        + lignes.map((l) => `- ${l.quantite} x ${l.nom}`).join('\n') + `\nTotal hors livraison : ${fcfa(d.total)}`
        + `\nNom : ${f.get('nom')}\nTéléphone : ${f.get('telephone')}\nAdresse : ${f.get('adresse')}`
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
    <p className="note">Livraison : {fcfa(LIVRAISON_DAKAR)} à Dakar ; hors de Dakar, prix à discuter sur WhatsApp.</p>
    {etat.fini.remise === 'demandee' && <>
      <h2>Votre carte d’étudiant</h2>
      <p>Ajoutez-la pour demander vos −10 % (hors téléphones).</p>
      <FormCarte client={etat.client} />
      <h2>Confirmer la commande</h2></>}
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
        <button className="supprimer" aria-label={`Supprimer ${l.nom} du panier`} title="Supprimer" onClick={() => fixer(l.id, 0)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg></button>
      </div>
    </div>)}
    <p className="total"><span>Total hors livraison</span><strong>{fcfa(total)}</strong></p>
    {etudiant && remise > 0 && <p className="total etu-total"><span>Prix étudiant estimé (−{REMISE} %)</span><strong>{fcfa(total - remise)}</strong></p>}
    {etudiant && remise > 0 && <p className="note">Remise accordée après vérification de votre carte d’étudiant{lignes.some((l) => l.sansRemise) && ', hors produits sans remise'}.</p>}
    <p className="note"><strong>Livraison :</strong> {fcfa(LIVRAISON_DAKAR)} à Dakar ; hors de Dakar, le prix se discute sur WhatsApp. Retrait possible à la boutique de la Médina.</p>
    <form onSubmit={commander} className="formulaire">
      <label>Nom complet<input name="nom" required maxLength={100} autoComplete="name" /></label>
      <label>Téléphone<input name="telephone" type="tel" required placeholder="77 123 45 67" autoComplete="tel" /></label>
      <label>Adresse de livraison<textarea name="adresse" required rows={2} maxLength={300} autoComplete="street-address" /></label>
      <label>Code revendeur (facultatif)<input name="code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} placeholder="Ex. LAMINE10" autoComplete="off" autoCapitalize="characters" /></label>
      {lignes.every((l) => l.sansRemise) ? <p className="note">Pas de remise étudiante sur ces produits.</p>
        : avecCode ? <p className="note">La remise étudiante ne se cumule pas avec un code revendeur. Vous êtes étudiant(e) ? Effacez le code pour la demander.</p>
        : <label className="case"><input type="checkbox" name="etudiant" checked={etudiant} onChange={(e) => setEtudiant(e.target.checked)} />Je suis étudiant(e) : je demande −10 %{lignes.some((l) => l.sansRemise) && ' (hors produits sans remise)'}</label>}
      <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <p className="conseil paiement"><strong>Paiement :</strong> {PAIEMENTS}. Vous réglez après confirmation de votre commande sur WhatsApp.</p>
      {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
      {etat.secours && <a className="btn" href={etat.secours}>Commander sur WhatsApp</a>}
      <button className={etat.secours ? 'btn clair' : 'btn'} disabled={etat.envoi}>{etat.envoi ? 'Envoi…' : etat.secours ? 'Réessayer' : 'Commander'}</button>
      <p className="note">Vos coordonnées servent uniquement à traiter votre commande.</p>
    </form>
    <RappelPanier lignes={lignes} />
    <p className="note">Besoin d’un devis pour votre entreprise ou votre école ? <Link href="/proforma">Obtenir une facture pro-forma</Link></p>
  </div>;
}
