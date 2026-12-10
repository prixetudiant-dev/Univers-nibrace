'use client';
export default function Imprimer({ texte = 'Imprimer / PDF' }) {
  return <button type="button" className="btn clair" onClick={() => window.print()}>{texte}</button>;
}
