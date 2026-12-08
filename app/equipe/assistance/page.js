import Link from 'next/link';
import MenuEquipe from '../../../components/MenuEquipe';
import FormAction from '../../../components/FormAction';
import Veille from '../../../components/Veille';
import { assistanceDisponible, base } from '../../../lib/supabase.mjs';
import { exiger, lire } from '../../../lib/session.mjs';
import { quand } from '../../../lib/etats.mjs';
import { CATEGORIES, STATUTS, SYSTEMES } from '../../../lib/assistance.mjs';
import { disponible } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assistance', robots: { index: false } };
const VUES = { attente: ['En attente', ['en_attente']], encours: ['En cours', ['acceptee', 'programme_telecharge', 'autorisee', 'en_intervention']], finies: ['Terminées', ['terminee', 'annulee']] };

export default async function Page({ searchParams }) {
  const { jeton, droits } = await exiger('assistance');
  const demande = (await searchParams).vue;
  const vue = Object.hasOwn(VUES, String(demande)) ? demande : 'attente';
  const champs = 'id,ref,full_name,operating_system,problem_category,status,created_at';
  const [ouvertes, finies, dispo] = await lire(() => Promise.all([
    base(jeton, `support_requests?select=${champs}&status=not.in.(terminee,annulee)&order=created_at.desc&limit=200`),
    base(jeton, `support_requests?select=${champs}&status=in.(terminee,annulee)&order=created_at.desc&limit=100`),
    assistanceDisponible(),
  ]));
  const de = (v) => [...ouvertes, ...finies].filter((r) => VUES[v][1].includes(r.status));
  const attente = de('attente').length;
  return <div className="page etroite"><MenuEquipe droits={droits} ici="assistance" /><h1>Assistance</h1>
    <Veille signal={ouvertes.map((r) => r.id + r.status).join()} attente={attente} />
    <div className="conseil"><p>Les clients vous voient : <strong>{dispo ? 'disponible' : 'absent'}</strong></p>
      <FormAction key={String(dispo)} action={disponible} bouton={dispo ? 'Passer absent' : 'Passer disponible'} classe={dispo ? 'btn clair' : 'btn'}><input type="hidden" name="disponible" value={dispo ? 'non' : 'oui'} /></FormAction></div>
    <nav className="filtres" aria-label="Assistance">
      {Object.entries(VUES).map(([k, [t]]) => <Link key={k} prefetch={false} href={'/equipe/assistance?vue=' + k} aria-current={k === vue ? 'page' : undefined}>{t} ({de(k).length})</Link>)}
    </nav>
    {de(vue).length === 0 && <p>Aucune demande ici.</p>}
    {de(vue).map((r) => <Link prefetch={false} className="ligne" key={r.id} href={'/equipe/assistance/' + r.id}>
      <span><strong>{r.full_name}</strong><br />{CATEGORIES[r.problem_category]} · {SYSTEMES[r.operating_system]}<br /><small>{r.ref} · {quand(r.created_at)}</small></span><span>{STATUTS[r.status]}</span></Link>)}
    <p className="note">Cette page se met à jour toutes les 10 secondes et sonne quand une demande change.</p>
  </div>;
}
