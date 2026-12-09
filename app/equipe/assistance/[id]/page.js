import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormAction from '../../../../components/FormAction';
import PrendreEnMain from '../../../../components/PrendreEnMain';
import Veille from '../../../../components/Veille';
import { base } from '../../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../../lib/session.mjs';
import { estUuid } from '../../../../lib/outils.mjs';
import { contenu } from '../../../../lib/equipe.mjs';
import { quand } from '../../../../lib/etats.mjs';
import { CATEGORIES, JOURNAL, STATUTS, SYSTEMES, minutes } from '../../../../lib/assistance.mjs';
import { agir, attribuer, rediger } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Demande d’assistance', robots: { index: false } };
const QUI = { client: 'Client', technicien: 'Technicien', systeme: 'Automatique' };
const CHAMPS = 'id,ref,full_name,phone,email,operating_system,computer,problem_category,problem_description,status,technician_id,consent_at,started_at,ended_at,found_problem,solution,work_minutes,end_reason,created_at';

export default async function Page({ params }) {
  const { jeton, droits } = await exiger('assistance');
  const { id } = await params;
  if (!estUuid(id)) notFound();
  const moi = contenu(jeton).sub, chef = peut(droits, 'parametres');
  const [[r], journal, equipe] = await lire(() => Promise.all([
    base(jeton, `support_requests?select=${CHAMPS}&id=eq.${id}`),
    base(jeton, `support_logs?select=id,actor,actor_id,action,created_at&request_id=eq.${id}&order=id`),
    chef ? base(jeton, 'profiles?select=id,full_name,is_active,roles(code)&role_id=neq.5&order=full_name') : [],
  ]));
  if (!r) notFound();
  const bouton = (action, texte, classe) => <FormAction key={action} action={agir} bouton={texte} classe={classe}><input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={action} /></FormAction>;
  const noms = new Map(equipe.map((t) => [t.id, t.full_name || 'Sans nom']));
  const choix = equipe.filter((t) => t.is_active && t.id !== r.technician_id && ['super_admin', 'admin', 'technicien', 'technicien_cartes'].includes(t.roles?.code));
  const fini = r.status === 'terminee' || r.status === 'annulee';
  const mienne = r.technician_id === moi;
  const redige = (mienne || chef) && (r.status === 'en_intervention' || r.status === 'terminee');
  const attente = r.status === 'acceptee' || r.status === 'programme_telecharge';
  const accord = r.status === 'autorisee' || r.status === 'en_intervention';
  return <div className="page etroite">
    <Veille signal={r.status} />
    <Link href="/equipe/assistance">Toutes les demandes</Link>
    <h1>{r.full_name}</h1>
    <dl>
      <div><dt>État</dt><dd>{STATUTS[r.status]}{r.end_reason && ` (${r.end_reason})`}</dd></div>
      <div><dt>Demande</dt><dd>{r.ref}, {quand(r.created_at)}</dd></div>
      {chef && r.technician_id && <div><dt>Technicien</dt><dd>{noms.get(r.technician_id) || 'Ancien compte'}</dd></div>}
      <div><dt>WhatsApp</dt><dd>{r.phone}</dd></div>
      {r.email && <div><dt>E-mail</dt><dd>{r.email}</dd></div>}
      <div><dt>Système</dt><dd>{SYSTEMES[r.operating_system]}</dd></div>
      {r.computer && <div><dt>Ordinateur</dt><dd>{r.computer}</dd></div>}
      <div><dt>Problème</dt><dd>{CATEGORIES[r.problem_category]}</dd></div>
      {r.consent_at && <div><dt>Accord du client</dt><dd>{quand(r.consent_at)}</dd></div>}
    </dl>
    <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{r.problem_description}</p>
    <p><a className="btn nuit" href={`https://wa.me/${r.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${r.full_name}, ici Univers Nibrace, au sujet de votre demande d’assistance ${r.ref}.`)}`}>Écrire au client</a></p>
    {r.status === 'en_attente' && <>{bouton('accepter', 'Accepter la demande', 'btn')}<details><summary className="note">Refuser cette demande</summary>{bouton('refuser', 'Confirmer le refus', 'btn rouge')}</details></>}
    {attente && <p className="conseil">En attente de l’accord du client. Vous ne pouvez pas vous connecter avant.</p>}
    {accord && (mienne ? <PrendreEnMain id={id} /> : <p className="conseil">Seul le technicien désigné peut se connecter.</p>)}
    {(attente || accord) && bouton('terminer', 'Terminer l’intervention', 'btn clair')}
    {redige && <section className="section"><h2>Compte rendu</h2><FormAction action={rediger} bouton="Enregistrer le compte rendu">
      <input type="hidden" name="id" value={id} />
      <label>Problème trouvé<textarea name="probleme" rows={3} maxLength={2000} required defaultValue={r.found_problem || ''} /></label>
      <label>Solution<textarea name="solution" rows={3} maxLength={2000} required defaultValue={r.solution || ''} /></label>
      <label>Durée en minutes<input name="minutes" inputMode="numeric" defaultValue={r.work_minutes ?? minutes(r.started_at, r.ended_at)} /></label>
    </FormAction></section>}
    {chef && !fini && choix.length > 0 && <details><summary>Confier à un technicien</summary><p className="note">Si le client avait déjà donné son accord, il devra le redonner.</p>
      <FormAction key={r.technician_id} action={attribuer} bouton="Confier la demande"><input type="hidden" name="id" value={id} />
        <label>Technicien<select name="technicien" required>{choix.map((t) => <option key={t.id} value={t.id}>{noms.get(t.id)}</option>)}</select></label></FormAction></details>}
    <section className="section"><h2>Journal</h2><dl>{journal.map((l) => <div key={l.id}><dt>{quand(l.created_at)}</dt><dd>{noms.get(l.actor_id) || QUI[l.actor]} : {JOURNAL[l.action] || l.action}</dd></div>)}</dl></section>
  </div>;
}
