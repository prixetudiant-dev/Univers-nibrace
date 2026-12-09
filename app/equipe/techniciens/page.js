import FormAction from '../../../components/FormAction';
import MenuEquipe from '../../../components/MenuEquipe';
import { base } from '../../../lib/supabase.mjs';
import { exigerChef, lire } from '../../../lib/session.mjs';
import { ajouter, modifier } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Techniciens', robots: { index: false } };

export default async function Page() {
  const { jeton, droits } = await exigerChef();
  const [equipe, presences, demandes] = await lire(() => Promise.all([
    base(jeton, 'profiles?select=id,full_name,is_active,roles!inner(code)&roles.code=in.(technicien,technicien_cartes)&order=is_active.desc,full_name'),
    base(jeton, 'support_presence?select=user_id,disponible'),
    base(jeton, 'support_requests?select=technician_id,status,work_minutes&technician_id=not.is.null&order=created_at.desc&limit=1000'),
  ]));
  const dispo = new Set(presences.filter((p) => p.disponible).map((p) => p.user_id));
  return <div className="page etroite"><MenuEquipe droits={droits} ici="techniciens" /><h1>Techniciens</h1>
    {equipe.length === 0 && <p>Aucun technicien pour le moment. Ajoutez le premier ci-dessous.</p>}
    {equipe.map((t) => {
      const siennes = demandes.filter((d) => d.technician_id === t.id);
      const finies = siennes.filter((d) => d.status === 'terminee');
      const temps = finies.reduce((n, d) => n + (d.work_minutes || 0), 0);
      const cartes = t.roles.code === 'technicien_cartes';
      return <section className="conseil" key={t.id}><h2>{t.full_name || 'Sans nom'}</h2><dl>
        <div><dt>État</dt><dd>{!t.is_active ? 'Désactivé' : dispo.has(t.id) ? 'Disponible' : 'Absent'}</dd></div>
        <div><dt>En cours</dt><dd>{siennes.filter((d) => d.status !== 'terminee' && d.status !== 'annulee').length}</dd></div>
        <div><dt>Terminées</dt><dd>{finies.length}</dd></div>
        {temps > 0 && <div><dt>Temps noté</dt><dd>{temps} min</dd></div>}
      </dl>
      <details><summary>Modifier</summary><FormAction key={`${t.is_active}${cartes}`} action={modifier} bouton="Enregistrer"><input type="hidden" name="id" value={t.id} />
        <label className="case"><input type="checkbox" name="actif" defaultChecked={t.is_active} />Compte actif</label>
        <label className="case"><input type="checkbox" name="cartes" defaultChecked={cartes} />Valide aussi les cartes étudiantes</label>
        <p className="note">Désactiver un compte remet ses demandes en cours dans la liste « À prendre ».</p></FormAction></details></section>;
    })}
    <section className="section"><h2>Ajouter un technicien</h2><FormAction action={ajouter} bouton="Créer le compte" vider>
      <label>Nom<input name="nom" required maxLength={100} autoComplete="off" /></label>
      <label>E-mail<input name="email" type="email" required maxLength={200} autoComplete="off" /></label>
      <label className="case"><input type="checkbox" name="cartes" />Valide aussi les cartes étudiantes</label>
      <p className="note">À sa première connexion, le technicien devra activer le code de sécurité. Demandez-lui aussi de changer son mot de passe dans « Sécurité ».</p>
    </FormAction></section>
  </div>;
}
