'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { confirmerVideo, preparerVideo } from '../app/equipe/produits/actions';
import { typeVideo, VIDEO_MAX } from '../lib/outils.mjs';

// La vidéo part directement du téléphone vers le stockage (trop lourde pour passer par le site).
function deposer(url, fichier, type, avance) {
  return new Promise((ok, non) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('Content-Type', type);
    x.upload.onprogress = (e) => e.lengthComputable && avance(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status < 300 ? ok() : non(new Error('ENVOI ' + x.status)));
    x.onerror = () => non(new Error('RESEAU'));
    x.send(fichier);
  });
}

export default function VideoProduit({ id }) {
  const [etat, setEtat] = useState(null);
  const occupe = useRef(false);
  const routeur = useRouter();
  async function envoyer(e) {
    e.preventDefault();
    if (occupe.current) return;
    const form = e.currentTarget, fichier = form.elements.video.files[0];
    const type = fichier && typeVideo(fichier.name);
    if (!type) return setEtat({ erreur: 'Choisissez une vidéo MP4, MOV ou WebM.' });
    if (fichier.size > VIDEO_MAX) return setEtat({ erreur: 'Vidéo trop lourde (50 Mo maximum). Filmez 20 à 30 secondes.' });
    occupe.current = true;
    setEtat({ avance: 0 });
    try {
      const d = await preparerVideo(id, fichier.name);
      if (d.erreur) return setEtat(d);
      await deposer(d.url, fichier, type[0], (avance) => setEtat({ avance }));
      const r = await confirmerVideo(id, d.chemin);
      setEtat(r);
      if (r.ok) { form.reset(); routeur.refresh(); }
    } catch { setEtat({ erreur: 'Envoi interrompu. Vérifiez votre connexion et réessayez.' }); }
    finally { occupe.current = false; }
  }
  const envoi = etat?.avance !== undefined;
  return <form onSubmit={envoyer} className="formulaire">
    <label>Nouvelle vidéo (50 Mo maximum)<input type="file" name="video" accept="video/mp4,video/quicktime,video/webm" required disabled={envoi} /></label>
    {etat?.erreur && <p className="erreur" role="alert">{etat.erreur}</p>}
    {etat?.ok && <p className="note" role="status">{etat.ok}</p>}
    <button className="btn clair" disabled={envoi}>{envoi ? `Envoi… ${etat.avance} %` : 'Ajouter la vidéo'}</button>
  </form>;
}
