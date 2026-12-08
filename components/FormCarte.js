'use client';
import { useState } from 'react';

// Réduit la photo sur le téléphone : envoi plus rapide, et les données GPS sont retirées.
async function reduire(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const img = new Image();
    await new Promise((ok, non) => { img.onload = ok; img.onerror = non; img.src = url; });
    const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
    if (!b) throw new Error();
    return b;
  } catch { throw new Error('Photo illisible. Choisissez une image JPEG ou PNG.'); } finally { URL.revokeObjectURL(url); }
}

// client : { nom, telephone } déjà saisis dans la commande, pour ne pas les redemander.
export default function FormCarte({ client }) {
  const [etat, setEtat] = useState({});
  async function envoyer(e) {
    e.preventDefault();
    if (etat.envoi) return;
    const f = new FormData(e.currentTarget);
    setEtat({ envoi: true });
    try {
      f.set('carte', await reduire(f.get('carte')), 'carte.jpg');
      const r = await fetch('/api/carte', { method: 'POST', body: f });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erreur);
      setEtat({ fini: true });
    } catch (err) { setEtat({ erreur: err instanceof TypeError || !err.message ? 'Connexion impossible. Réessayez.' : err.message }); }
  }
  if (etat.fini) return <p role="status"><strong>Carte reçue.</strong> Notre équipe la vérifie. Si elle est validée, la remise s’applique à votre commande en cours.</p>;
  return <form onSubmit={envoyer} className="formulaire">
    {client ? <><input type="hidden" name="nom" value={client.nom} /><input type="hidden" name="telephone" value={client.telephone} /></> : <>
      <label>Nom complet<input name="nom" required maxLength={100} autoComplete="name" /></label>
      <label>Téléphone<input name="telephone" type="tel" required placeholder="77 123 45 67" autoComplete="tel" /></label></>}
    <label>École ou université<input name="ecole" required maxLength={120} /></label>
    <label>Photo de la carte<input name="carte" type="file" accept="image/jpeg,image/png" required /></label>
    <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {etat.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    <button className="btn" disabled={etat.envoi}>{etat.envoi ? 'Envoi…' : 'Envoyer ma carte'}</button>
    <p className="note">Seule notre équipe de vérification peut voir cette photo.</p>
  </form>;
}
