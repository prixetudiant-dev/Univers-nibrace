import FormAction from '../../../components/FormAction';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exigerGerant, lire } from '../../../lib/session.mjs';
import { contenu } from '../../../lib/equipe.mjs';
import { ROLES_EQUIPE, roleModifiable } from '../../../lib/reglages.mjs';
import { ajouter, modifier } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Comptes de l’équipe' };
const quand = (d) => (d ? new Date(d).toLocaleString('fr-FR', { timeZone: 'Africa/Dakar', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Jamais');

function ChoixRole({ actuel }) {
  return <label>Rôle<select name="role" defaultValue={actuel} required>
    {!actuel && <option value="">Choisir…</option>}
    {ROLES_EQUIPE.map(([c, t]) => <option key={c} value={c}>{t}</option>)}
  </select></label>;
}

export default async function Page() {
  const { jeton, droits } = await exigerGerant();
  const moi = contenu(jeton).sub;
  const equipe = await lire(() => base(jeton, 'rpc/team_list', 'POST', {}));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="comptes" /><h1>Comptes de l’équipe</h1>
    {equipe.map((p) => {
      const libre = p.id !== moi && roleModifiable(p.role);
      return <section className="conseil" key={p.id}><h2>{p.full_name || p.email}{p.id === moi && ' (vous)'}</h2><dl>
        <div><dt>E-mail</dt><dd>{p.email}</dd></div>
        <div><dt>Rôle</dt><dd>{p.role_label}</dd></div>
        <div><dt>État</dt><dd>{p.is_active ? 'Actif' : 'Désactivé'}</dd></div>
        <div><dt>Code de sécurité</dt><dd>{p.code_actif ? 'Activé' : 'Pas encore activé'}</dd></div>
        <div><dt>Dernière connexion</dt><dd>{quand(p.last_sign_in_at)}</dd></div>
      </dl>
      {libre && <details><summary>Modifier</summary><FormAction key={`${p.role}${p.is_active}`} action={modifier} bouton="Enregistrer"><input type="hidden" name="id" value={p.id} />
        <label>Nom<input name="nom" defaultValue={p.full_name || ''} maxLength={100} autoComplete="off" /></label>
        <ChoixRole actuel={p.role} />
        <label className="case"><input type="checkbox" name="actif" defaultChecked={p.is_active} />Compte actif (décochez pour bloquer l’accès)</label>
      </FormAction></details>}
      </section>;
    })}
    <section className="section"><h2>Ajouter une personne</h2><FormAction action={ajouter} bouton="Créer le compte" vider>
      <label>Nom<input name="nom" required maxLength={100} autoComplete="off" /></label>
      <label>E-mail<input name="email" type="email" required maxLength={200} autoComplete="off" /></label>
      <ChoixRole />
      <p className="note">Un mot de passe provisoire s’affiche une seule fois. Chaque modification est enregistrée dans l’historique.</p>
    </FormAction></section>
  </div>;
}
