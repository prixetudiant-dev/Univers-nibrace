import Link from 'next/link';
import { cookies } from 'next/headers';
import { ESSAI_JOURS, PRIX_MENSUEL } from '../lib/config.mjs';
import { fcfa } from '../lib/outils.mjs';

const ATOUTS = [
  ['Stock toujours juste', 'Entrées, sorties, inventaire. Le stock baisse tout seul à chaque vente et vous êtes alerté avant la rupture.'],
  ['Factures et devis', 'Faits en quelques secondes, avec le nom de votre boutique, votre NINEA et la TVA si besoin. À imprimer ou envoyer en PDF.'],
  ['Dettes clients', 'Qui vous doit combien, depuis quand. Chaque paiement partiel est noté, le reste se calcule tout seul.'],
  ['Vos vendeurs', 'Chaque vendeur a son compte. Il vend, fait des devis et encaisse, sans voir vos prix d’achat ni vos bénéfices.'],
  ['Vos bénéfices', 'Ventes du jour, du mois, bénéfice et valeur du stock, sur un seul écran.'],
  ['Sur votre téléphone', 'Rien à installer depuis un magasin d’applications : ouvrez le lien et ajoutez-le à l’écran d’accueil.'],
];

export default async function Page() {
  const connecte = (await cookies()).get('ung_r');
  return <>
    <section className="heros"><div>
      <p><strong style={{ color: '#fff' }}>UN Gestion</strong></p>
      <h1>Gérez le stock, les factures et les dettes de votre boutique sur votre téléphone</h1>
      <p>Pour les boutiques et commerces au Sénégal. {ESSAI_JOURS} jours gratuits, sans engagement.</p>
      <div className="boutons">
        {connecte ? <Link className="btn" href="/b">Ouvrir ma boutique</Link> : <>
          <Link className="btn" href="/inscription">Essayer gratuitement</Link>
          <Link className="btn clair" href="/connexion">Se connecter</Link></>}
      </div>
    </div></section>
    <main>
      <h2>Tout ce qu’il faut pour tenir sa boutique</h2>
      <div className="atouts">{ATOUTS.map(([t, d]) => <div className="carte" key={t}><h3 style={{ margin: '0 0 6px' }}>{t}</h3><p className="note" style={{ margin: 0 }}>{d}</p></div>)}</div>
      <h2>Un seul prix</h2>
      <div className="carte">
        <p className="prix-abo" style={{ margin: 0 }}>{fcfa(PRIX_MENSUEL)} <span className="note">par mois</span></p>
        <p>Toutes les fonctions, vendeurs compris. Paiement par Wave, Orange Money ou carte. {ESSAI_JOURS} jours d’essai gratuit.</p>
        <Link className="btn" href="/inscription">Créer mon compte</Link>
      </div>
      <p className="note">Un logiciel proposé par Univers Nibrace, Médina, Dakar.</p>
    </main>
  </>;
}
