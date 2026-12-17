import Link from 'next/link';
import FormAction from '../../../components/FormAction';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exigerGerant, lire, peut } from '../../../lib/session.mjs';
import { ANNONCE_MAX, adresse, horaires } from '../../../lib/reglages.mjs';
import { enregistrerAnnonce, enregistrerBoutique } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Réglages du site' };

export default async function Page() {
  const { jeton, droits } = await exigerGerant();
  const l = await lire(() => base(jeton, 'site_settings?select=key,value&key=in.(annonce,boutique)'));
  const r = Object.fromEntries(l.map((x) => [x.key, x.value]));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="reglages" /><h1>Réglages du site</h1>
    <section className="section"><h2>Bandeau d’annonce</h2>
      <p className="note">Un message en haut de toutes les pages du site : promotion, fermeture exceptionnelle, arrivage…</p>
      <FormAction action={enregistrerAnnonce} bouton="Enregistrer le bandeau">
        <label>Message<input name="texte" defaultValue={r.annonce?.texte || ''} maxLength={ANNONCE_MAX} placeholder="Ex. : Arrivage de MacBook M1 cette semaine !" autoComplete="off" /></label>
        <label className="case"><input type="checkbox" name="actif" defaultChecked={r.annonce?.actif === true} />Afficher le bandeau sur le site</label>
      </FormAction></section>
    <section className="section"><h2>Boutique</h2>
      <p className="note">Affichés en bas de toutes les pages du site.</p>
      <FormAction action={enregistrerBoutique} bouton="Enregistrer">
        <label>Horaires d’ouverture<input name="horaires" defaultValue={horaires(r.boutique)} required maxLength={80} autoComplete="off" /></label>
        <label>Adresse<input name="adresse" defaultValue={adresse(r.boutique)} required maxLength={120} autoComplete="off" /></label>
      </FormAction></section>
    <section className="section"><h2>Autres réglages</h2><ul>
      <li><Link href="/equipe/produits" prefetch={false}>Produits, prix, photos et stock</Link></li>
      {peut(droits, 'catalogue') && <li><Link href="/equipe/publicite" prefetch={false}>Budget de publicité</Link></li>}
      {peut(droits, 'assistance') && <li><Link href="/equipe/techniciens" prefetch={false}>Techniciens de l’assistance</Link></li>}
      <li><Link href="/equipe/rappels" prefetch={false}>Rappels clients (email, WhatsApp, notifications) et leurs clés</Link></li>
      <li><Link href="/equipe/comptes" prefetch={false}>Comptes de l’équipe</Link></li>
    </ul><p className="note">Le numéro WhatsApp, la remise étudiante et les liens des réseaux sociaux se changent dans le code du site : demandez-le-moi.</p></section>
  </div>;
}
