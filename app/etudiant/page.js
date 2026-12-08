import FormCarte from '../../components/FormCarte';

export default function Page() {
  return <div className="page etroite">
    <h1>Ma carte d’étudiant</h1>
    <p>Déjà commandé ? Utilisez le même numéro de téléphone que pour votre commande.</p>
    <FormCarte />
  </div>;
}
