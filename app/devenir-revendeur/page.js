import Link from 'next/link';
import FormAction from '../../components/FormAction';
import { reglagesPublics } from '../../lib/supabase.mjs';
import { fcfa } from '../../lib/outils.mjs';
import { reglagesRevendeurs } from '../../lib/revendeurs.mjs';
import { sInscrire } from './actions';

export const metadata = { title: 'Devenir revendeur', description: 'Partagez les ordinateurs Univers Nibrace et gagnez une commission sur chaque ordinateur vendu grâce à votre lien. Inscription gratuite.' };

export default async function Page() {
  const r = reglagesRevendeurs((await reglagesPublics()).revendeurs);
  if (!r.actif) return <div className="page etroite"><h1>Devenir revendeur</h1><p>Les inscriptions sont fermées pour le moment.</p><p><Link href="/revendeur">Ouvrir mon espace revendeur</Link></p></div>;
  return <div className="page etroite">
    <h1>Devenir revendeur</h1>
    <p>Partagez votre lien. Pour chaque ordinateur vendu grâce à vous, vous gagnez <strong>{r.taux} %</strong> du prix payé.</p>
    <div className="conseil"><p>Un ordinateur vendu 300 000 F vous rapporte <strong>{fcfa(3000 * r.taux)}</strong>.</p></div>
    <h2>Comment ça marche</h2>
    <ol className="etapes">
      <li>Inscrivez-vous ici, c’est gratuit.</li>
      <li>Nous vérifions votre demande, puis votre code et votre lien sont activés.</li>
      <li>Partagez votre lien. Si le client commande sur le site dans les {r.jours} jours, la vente est à vous.</li>
      <li>Quand la commande est livrée et payée, retirez votre commission dès {fcfa(r.retraitMin)} : Wave, Orange Money ou virement.</li>
    </ol>
    <p className="note">La commission concerne uniquement les ordinateurs. Tablettes, téléphones, imprimantes et accessoires n’en donnent pas.</p>
    <section className="section"><h2>Inscription</h2>
      <FormAction action={sInscrire} bouton="M’inscrire">
        <label>Prénom et nom<input name="nom" required maxLength={100} autoComplete="name" /></label>
        <label>Numéro WhatsApp<input name="whatsapp" type="tel" required placeholder="77 123 45 67" autoComplete="tel" /></label>
        <label>E-mail<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <label>Ville<input name="ville" required maxLength={60} autoComplete="address-level2" /></label>
        <label>Quartier<input name="quartier" required maxLength={80} /></label>
        <label>Mot de passe (8 caractères au moins)<input name="motdepasse" type="password" required minLength={8} maxLength={72} autoComplete="new-password" /></label>
        <input className="piege" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <label className="case"><input type="checkbox" name="conditions" required /><span>J’accepte les <Link href="/conditions-revendeur" target="_blank">conditions du programme</Link></span></label>
      </FormAction>
      <p>Déjà inscrit ? <Link href="/revendeur">Ouvrir mon espace revendeur</Link></p>
    </section>
  </div>;
}
