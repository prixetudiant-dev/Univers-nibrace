import MenuEquipe from '../../../components/MenuEquipe';
import FormAction from '../../../components/FormAction';
import { envoyerPromo, enregistrerReglages } from './actions';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../lib/session.mjs';
import { CANAUX, FOURNISSEURS_WHATSAPP, MODELE_WHATSAPP } from '../../../lib/rappels.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Rappels clients', robots: { index: false } };
const n = (v) => new Intl.NumberFormat('fr-FR').format(v || 0);
const MOTIFS = { bienvenue: 'Bienvenue', panier: 'Paniers oubliés', nouveautes: 'Nouveautés', prix: 'Baisses de prix', stock: 'Retours en stock', campagne: 'Promos' };
const CANAL = Object.fromEntries(CANAUX);

export default async function Page() {
  const { jeton, droits } = await exiger('promotions');
  const gerant = peut(droits, 'parametres');
  const [s, campagnes, reglages] = await Promise.all([
    lire(() => base(jeton, 'rpc/rappels_statistiques', 'POST', {})).catch(() => null),
    lire(() => base(jeton, 'rappel_campagnes?select=titre,message,canaux,cree_at,preparee_at&order=cree_at.desc&limit=10')).catch(() => []),
    gerant ? lire(() => base(jeton, 'rpc/rappels_reglages_lire', 'POST', {})).catch(() => null) : null,
  ]);
  const semaine = Object.entries(s?.semaine || {}).reduce((t, [k, v]) => { const [m, st] = k.split(':'); (t[m] ||= {})[st] = v; return t; }, {});
  const fournisseur = reglages?.whatsapp_entete === 'D360-API-KEY' ? '360dialog' : 'meta';

  return <div className="page etroite"><MenuEquipe droits={droits} ici="rappels" />
    <h1>Rappels clients</h1>
    {reglages && !reglages.actif && <p className="conseil"><strong>En pause</strong> : rien n’est envoyé et les boutons d’inscription sont cachés sur le site. Activez les rappels plus bas.</p>}
    {!s ? <p className="erreur">Chiffres indisponibles (code de sécurité exigé ?).</p> : <>
      <dl>
        <div><dt>Inscrits WhatsApp</dt><dd>{n(s.whatsapp)}</dd></div>
        <div><dt>Inscrits email (confirmés)</dt><dd>{n(s.email)}{s.email_attente > 0 && <small> + {n(s.email_attente)} à confirmer</small>}</dd></div>
        <div><dt>Notifications activées</dt><dd>{n(s.push)}</dd></div>
        <div><dt>Produits suivis (« Me prévenir »)</dt><dd>{n(s.suivis)}</dd></div>
        <div><dt>Paniers en attente</dt><dd>{n(s.paniers)}</dd></div>
      </dl>
      <section className="section"><h2>Messages des 7 derniers jours</h2>
        {Object.keys(semaine).length ? <dl>{Object.entries(semaine).map(([m, v]) => <div key={m}><dt>{MOTIFS[m] || m}</dt>
          <dd>{n(v.envoye)} envoyés{v.echec ? `, ${n(v.echec)} en échec` : ''}{(v.a_envoyer || v.en_cours) ? `, ${n((v.a_envoyer || 0) + (v.en_cours || 0))} en attente` : ''}</dd></div>)}</dl>
          : <p className="note">Aucun message pour le moment.</p>}
        {s.erreurs?.length > 0 && <details><summary>Dernières erreurs</summary>{s.erreurs.map((e, i) => <p key={i} className="note"><strong>{CANAL[e.canal] || e.canal}</strong> : {e.erreur}</p>)}</details>}
      </section></>}

    <section className="section"><h2>Envoyer une promo</h2>
      <p className="note">Envoyée seulement aux clients qui ont accepté les promos, au plus un message publicitaire par jour, entre 9 h et 20 h.</p>
      <FormAction action={envoyerPromo} bouton="Envoyer la promo" vider>
        <label>Titre<input name="titre" required maxLength={80} placeholder="Ex. : −15 % sur les HP EliteBook" autoComplete="off" /></label>
        <label>Message<textarea name="message" required maxLength={300} rows={3} placeholder="Ex. : Jusqu’à samedi, tous les HP EliteBook à −15 %. Garantie 6 mois." /></label>
        <label>Page à ouvrir <small>(facultatif)</small><input name="lien" maxLength={200} placeholder="https://www.universnibrace.com/ordinateurs/hp-elitebook-dakar" autoComplete="off" /></label>
        {CANAUX.map(([k, t]) => <label key={k} className="case"><input type="checkbox" name="canaux" value={k} defaultChecked />{t}</label>)}
      </FormAction>
      {campagnes.length > 0 && <details><summary>Promos déjà envoyées</summary>{campagnes.map((c, i) => <p key={i} className="note">
        <strong>{c.titre}</strong> · {new Date(c.cree_at).toLocaleDateString('fr-FR', { timeZone: 'Africa/Dakar', day: 'numeric', month: 'short' })} · {c.canaux.map((k) => CANAL[k]).join(', ')} · {c.preparee_at ? 'partie' : 'en attente'}<br />{c.message}</p>)}</details>}
    </section>

    <section className="section"><h2>Envois automatiques</h2><ul>
      <li><strong>Panier oublié</strong> : un rappel quelques heures après, si le client est inscrit.</li>
      <li><strong>Me prévenir</strong> : baisse de prix ou retour en stock du produit suivi.</li>
      <li><strong>Nouveautés</strong> : un message par jour à 10 h quand de nouveaux produits sont publiés.</li>
    </ul></section>

    {gerant && reglages && <section className="section"><h2>Réglages</h2>
      <FormAction action={enregistrerReglages} bouton="Enregistrer les réglages">
        <label className="case"><input type="checkbox" name="actif" defaultChecked={reglages.actif} />Rappels actifs (boutons visibles sur le site et envois)</label>
        <label>Rappel de panier après (heures)<input name="panier_heures" inputMode="numeric" defaultValue={reglages.panier_heures} required /></label>
        <h3>Emails (Brevo)</h3>
        <label>Adresse d’envoi<input name="envoi_depuis" inputMode="email" defaultValue={reglages.email_expediteur} placeholder="contact@universnibrace.com" autoComplete="off" spellCheck={false} data-1p-ignore data-lpignore="true" /></label>
        <label>Clé Brevo {reglages.brevo_ok ? <small>(enregistrée ✓ — laissez vide pour la garder)</small> : <small>(à ajouter)</small>}<input name="cle_brevo" autoComplete="off" spellCheck={false} placeholder="xkeysib-…" data-1p-ignore data-lpignore="true" /></label>
        <h3>WhatsApp</h3>
        <label>Prestataire<select name="fournisseur" defaultValue={fournisseur}>{Object.entries(FOURNISSEURS_WHATSAPP).map(([k, f]) => <option key={k} value={k}>{f.nom}</option>)}</select></label>
        <label>Adresse d’envoi <small>(Meta : {FOURNISSEURS_WHATSAPP.meta.exemple} ; 360dialog : laissez vide)</small><input name="whatsapp_url" defaultValue={reglages.whatsapp_url} autoComplete="off" /></label>
        <label>Jeton du prestataire {reglages.whatsapp_ok ? <small>(enregistré ✓ — laissez vide pour le garder)</small> : <small>(à ajouter)</small>}<input name="cle_whatsapp" autoComplete="off" spellCheck={false} data-1p-ignore data-lpignore="true" /></label>
        <label>Nom du modèle de message validé par Meta<input name="whatsapp_modele" defaultValue={reglages.whatsapp_modele} autoComplete="off" /></label>
        <details><summary>Texte du modèle à faire valider (catégorie Marketing, Français)</summary><pre style={{ whiteSpace: 'pre-wrap' }}>{MODELE_WHATSAPP}</pre></details>
        <p className="note">Ne mettez jamais votre mot de passe ici. Les clés sont gardées dans le coffre sécurisé de la base et ne s’affichent plus jamais. Les notifications du navigateur ne demandent aucune clé.</p>
      </FormAction>
    </section>}
  </div>;
}
