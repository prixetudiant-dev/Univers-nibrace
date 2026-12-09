import Link from 'next/link';
import MenuEquipe from '../../../components/MenuEquipe';
import FormAction from '../../../components/FormAction';
import Veille from '../../../components/Veille';
import { base } from '../../../lib/supabase.mjs';
import { exiger, lire, peut } from '../../../lib/session.mjs';
import { contenu } from '../../../lib/equipe.mjs';
import { quand } from '../../../lib/etats.mjs';
import { CATEGORIES, STATUTS, SYSTEMES } from '../../../lib/assistance.mjs';
import { disponible } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assistance', robots: { index: false } };
const VUES = { attente: 'À prendre', miennes: 'Mes interventions', equipe: 'Toute l’équipe', finies: 'Historique' };

export default async function Page({ searchParams }) {
  const { jeton, droits } = await exiger('assistance');
  const moi = contenu(jeton).sub, chef = peut(droits, 'parametres');
  const demande = (await searchParams).vue;
  const vue = Object.hasOwn(VUES, String(demande)) && (chef || demande !== 'equipe') ? demande : 'attente';
  const champs = 'id,ref,full_name,operating_system,problem_category,status,technician_id,created_at';
  const [ouvertes, finies, presence] = await lire(() => Promise.all([
    base(jeton, `support_requests?select=${champs}&status=not.in.(terminee,annulee)&order=created_at.desc&limit=200`),
    base(jeton, `support_requests?select=${champs}&status=in.(terminee,annulee)${chef ? '' : '&technician_id=eq.' + moi}&order=created_at.desc&limit=100`),
    base(jeton, `support_presence?select=disponible,updated_at&user_id=eq.${moi}`),
  ]));
  const dispo = presence[0]?.disponible === true;
  const prises = ouvertes.filter((r) => r.status !== 'en_attente');
  const listes = { attente: ouvertes.filter((r) => r.status === 'en_attente'), miennes: prises.filter((r) => r.technician_id === moi), equipe: prises, finies };
  const de = (v) => listes[v];
  const attente = de('attente').length;
  return <div className="page etroite"><MenuEquipe droits={droits} ici="assistance" /><h1>Assistance</h1>
    <Veille signal={ouvertes.map((r) => r.id + r.status).join()} attente={attente} />
    <div className="conseil"><p>Vous êtes <strong>{dispo ? 'disponible' : 'absent'}</strong>. {dispo ? 'Vous repasserez absent après 12 heures.' : 'Passez disponible quand vous commencez.'}</p>
      <FormAction key={String(dispo)} action={disponible} bouton={dispo ? 'Passer absent' : 'Passer disponible'} classe={dispo ? 'btn clair' : 'btn'}><input type="hidden" name="disponible" value={dispo ? 'non' : 'oui'} /></FormAction></div>
    <nav className="filtres" aria-label="Assistance">
      {Object.entries(VUES).filter(([k]) => chef || k !== 'equipe').map(([k, t]) => <Link key={k} prefetch={false} href={'/equipe/assistance?vue=' + k} aria-current={k === vue ? 'page' : undefined}>{t} ({de(k).length})</Link>)}
    </nav>
    {de(vue).length === 0 && <p>Aucune demande ici.</p>}
    {de(vue).map((r) => <Link prefetch={false} className="ligne" key={r.id} href={'/equipe/assistance/' + r.id}>
      <span><strong>{r.full_name}</strong><br />{CATEGORIES[r.problem_category]} · {SYSTEMES[r.operating_system]}<br /><small>{r.ref} · {quand(r.created_at)}</small></span><span>{STATUTS[r.status]}</span></Link>)}
    <p className="note">Cette page se met à jour toutes les 10 secondes et sonne quand une demande change.</p>
  </div>;
}
