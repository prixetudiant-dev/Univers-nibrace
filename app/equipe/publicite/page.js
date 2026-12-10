import MenuEquipe from '../../../components/MenuEquipe';
import FormAction from '../../../components/FormAction';
import { photos } from '../../../components/Photo';
import { enregistrerBudget } from './actions';
import { base, produits } from '../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../lib/session.mjs';
import { fcfa, lienWhatsApp } from '../../../lib/outils.mjs';
import { SITE } from '../../../lib/config.mjs';
import { BUDGET_DEFAUT, MIN_TIKTOK, MIN_META, raisons, texteAnnonce, messageWhatsApp, totaux } from '../../../lib/publicite.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Publicité', robots: { index: false } };

export default async function Page() {
  const { jeton, droits } = await exiger('catalogue');
  const [liste, reglages] = await Promise.all([
    produits().catch(() => []),
    lire(() => base(jeton, 'site_settings?select=value&key=eq.publicite')).catch(() => []),
  ]);
  const budget = { ...BUDGET_DEFAUT, ...(reglages[0]?.value || {}) };
  const t = totaux(budget);
  const fiches = liste.map((p) => { const im = photos(p); return { p, image: im[0] && new URL(im[0].src, SITE).href, r: raisons(p, im.length) }; });
  const ok = fiches.filter((f) => !f.r.length), exclus = fiches.filter((f) => f.r.length);
  const flux = `${SITE}/api/catalogue`;

  return <div className="page etroite"><MenuEquipe droits={droits} ici="publicite" />
    <h1>Publicité</h1>
    <div className="conseil">
      <p><strong>Mode test</strong> : rien n’est publié, aucune dépense. Chaque lancement de campagne se fait par Claude, après votre accord.</p>
      <dl>
        <div><dt>Facebook et Instagram</dt><dd>Compte publicitaire relié</dd></div>
        <div><dt>TikTok</dt><dd>À connecter</dd></div>
        <div><dt>WhatsApp</dt><dd>Via les publicités Meta</dd></div>
      </dl>
    </div>

    <section className="section"><h2>Budget par jour</h2>
      <dl>
        <div><dt>Facebook et Instagram</dt><dd>{fcfa(budget.meta)}</dd></div>
        <div><dt>TikTok</dt><dd>{budget.tiktok ? fcfa(budget.tiktok) : 'Arrêté'}</dd></div>
        <div><dt>Total par jour</dt><dd>{fcfa(t.jour)}</dd></div>
        <div><dt>Total sur 30 jours</dt><dd>{fcfa(t.mois)}</dd></div>
      </dl>
      {peut(droits, 'parametres') ? <FormAction action={enregistrerBudget} bouton="Enregistrer le budget">
        <label>Facebook et Instagram (F par jour)<input name="meta" inputMode="numeric" defaultValue={budget.meta} required /></label>
        <label>TikTok (F par jour, 0 pour arrêter)<input name="tiktok" inputMode="numeric" defaultValue={budget.tiktok} required /></label>
        <p className="note">Minimum : {fcfa(MIN_META)} pour Meta, {fcfa(MIN_TIKTOK)} pour TikTok (règle de TikTok). Le budget ne sera jamais augmenté sans votre accord.</p>
      </FormAction> : <p className="note">Seul un administrateur peut changer le budget.</p>}
    </section>

    <section className="section"><h2>Catalogue publicitaire</h2>
      <p><strong>{ok.length}</strong> produits prêts sur {fiches.length}. Les produits épuisés ou incomplets sortent automatiquement.</p>
      <p className="note">Adresse du flux à donner à Meta et TikTok :<br /><a href={flux} target="_blank" rel="noreferrer">{flux}</a></p>
      {exclus.length > 0 && <details><summary>{exclus.length} produits exclus</summary>
        {exclus.map(({ p, r }) => <p key={p.id} className="note"><strong>{p.name}</strong> : {r.join(', ')}</p>)}</details>}
    </section>

    <section className="section"><h2>Aperçu des publicités</h2>
      <p className="note">Textes construits uniquement à partir des fiches produits : aucun prix ni caractéristique inventés.</p>
      {ok.map(({ p, image }) => <article className="pub-carte" key={p.id}>
        <header><img src="/logo.png" alt="" width="28" height="27" /><span><strong>Univers Nibrace</strong><br />Sponsorisé</span></header>
        <p className="pub-texte">{texteAnnonce(p)}</p>
        {image && <img className="pub-image" src={image} alt={p.name} loading="lazy" />}
        <footer><span><small>universnibrace.com</small><br /><strong>{p.name}</strong></span><strong>{fcfa(p.promo_price_fcfa ?? p.price_fcfa)}</strong></footer>
        <div className="boutons"><a className="btn clair" href={`/produit/${p.slug}`} target="_blank" rel="noreferrer">Acheter maintenant</a>
          <a className="btn" href={lienWhatsApp(messageWhatsApp(p))} target="_blank" rel="noreferrer">Commander sur WhatsApp</a></div>
      </article>)}
    </section>
  </div>;
}
