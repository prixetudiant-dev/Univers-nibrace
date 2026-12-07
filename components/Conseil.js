'use client';
import { useState } from 'react';
import { METIERS, BUDGETS, besoin, conseiller } from '../lib/conseil.mjs';
import { lienWhatsApp } from '../lib/outils.mjs';

export default function Conseil({ fiches, panne }) {
  const [id, setId] = useState('');
  const [budget, setBudget] = useState(null);
  const m = METIERS.find((x) => x.id === id);
  const b = BUDGETS.find(([n]) => n === budget);
  const choix = m && b ? conseiller(fiches, m, b[1]) : [];
  const message = m && b ? `Bonjour Univers Nibrace, je cherche un ordinateur. Métier : ${m.nom}. Budget : ${budget.toLowerCase()}. Conseil du site : ${besoin(m).join(', ')}.` : '';
  return <div className="formulaire">
    <label>1. Votre métier
      <select value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">Choisissez…</option>
        {METIERS.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
      </select>
    </label>
    <a href={lienWhatsApp('Bonjour Univers Nibrace, mon métier est : ')}>Mon métier n’est pas dans la liste</a>
    <div>
      <p className="titre-champ" id="budget">2. Votre budget</p>
      <div className="filtres" role="group" aria-labelledby="budget">
        {BUDGETS.map(([n]) => <button key={n} type="button" aria-pressed={n === budget} onClick={() => setBudget(n)}>{n}</button>)}
      </div>
    </div>
    <div aria-live="polite">{m && b && <>
      <section className="conseil">
        <h2>Ce qu’il vous faut</h2>
        <p>{m.pourquoi}</p>
        <ul>{besoin(m).map((x) => <li key={x}>{x}</li>)}</ul>
        <p><strong>Modèles à viser :</strong> {m.modeles.join(', ')}</p>
      </section>
      <h2>{panne ? 'Catalogue indisponible' : choix.length ? 'Disponible chez nous' : 'Rien en ligne pour ce besoin'}</h2>
      {choix.length ? <div className="grille">{choix.map((x) => <div key={x.id}>{x.vue}</div>)}</div>
        : <p>{panne ? 'Notre catalogue ne s’affiche pas pour le moment.' : 'Aucun ordinateur en ligne ne correspond à ce métier et à ce budget.'} Écrivez-nous, nous vérifions en boutique.</p>}
      <p><a className="btn" href={lienWhatsApp(message)}>Demander conseil sur WhatsApp</a></p>
    </>}</div>
  </div>;
}
