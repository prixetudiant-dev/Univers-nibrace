'use client';
import { startTransition, useActionState, useEffect, useRef } from 'react';

// Réduit les photos du téléphone avant l'envoi.
async function reduire(fichier) {
  const img = await createImageBitmap(fichier);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error())), 'image/jpeg', 0.85));
}

export default function FormAction({ action, bouton, classe = 'btn', vider, children }) {
  const [etat, lancer, envoi] = useActionState(action, null);
  const form = useRef(null);
  const occupe = useRef(false);
  useEffect(() => { occupe.current = false; if (etat?.ok && vider) form.current?.reset(); }, [etat, vider]);
  async function envoyer(e) {
    e.preventDefault(); // garde la saisie en cas d'erreur
    if (occupe.current || envoi) return;
    occupe.current = true;
    const f = new FormData(e.currentTarget);
    const photo = f.get('photo');
    if (photo instanceof File && photo.size) {
      try { f.set('photo', await reduire(photo), 'photo.jpg'); } catch { /* le serveur vérifiera le fichier */ }
    }
    startTransition(() => lancer(f));
  }
  return <form ref={form} onSubmit={envoyer} className="formulaire">
    {children}
    {etat?.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    {etat?.ok && <p className="note" role="status">{etat.ok}</p>}
    <button className={classe} disabled={envoi}>{envoi ? 'Patientez…' : bouton}</button>
  </form>;
}
