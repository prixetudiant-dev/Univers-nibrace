import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire } from '../../../lib/session.mjs';
import { resume } from '../../../lib/visites.mjs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visiteurs', robots: { index: false } };
const n = (v) => new Intl.NumberFormat('fr-FR').format(v);
const date = (j) => new Date(j).toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });

export default async function Page() {
  const { jeton, droits } = await exiger('statistiques');
  const r = resume(await lire(() => base(jeton, 'site_visits?select=jour,visiteurs,nouveaux&order=jour.desc')));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="visiteurs" /><h1>Visiteurs du site</h1>
    <div className="conseil"><p style={{ margin: 0 }}>Aujourd’hui</p><p style={{ margin: 0, fontSize: 44, fontWeight: 700, lineHeight: 1.1 }}>{n(r.aujourdhui)}</p></div>
    <dl>
      <div><dt>Hier</dt><dd>{n(r.hier)}</dd></div>
      <div><dt>Visites sur 7 jours</dt><dd>{n(r.semaine)}</dd></div>
      <div><dt>Visites sur 30 jours</dt><dd>{n(r.mois)}</dd></div>
      <div><dt>Visiteurs différents depuis le début</dt><dd>{n(r.total)}</dd></div>
    </dl>
    <section className="section"><h2>14 derniers jours</h2><dl>{r.jours.map(([j, v]) => <div key={j}><dt>{date(j)}</dt><dd>{n(v)}</dd></div>)}</dl></section>
    <p className="note">Comptage commencé le 9 décembre 2026. Chaque téléphone ou ordinateur compte une fois par jour. Les visites de l’espace équipe et des robots connus ne sont pas comptées.</p>
  </div>;
}
