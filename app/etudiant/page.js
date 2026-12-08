import FormCarte from '../../components/FormCarte';

export const metadata = { title: 'Remise étudiant de 10 %', description: 'Envoyez votre carte d’étudiant pour obtenir 10 % de remise sur votre ordinateur chez Univers Nibrace, à Dakar.' };

export default function Page() {
  return <div className="page etroite">
    <h1>Ma carte d’étudiant</h1>
    <p>Déjà commandé ? Utilisez le même numéro de téléphone que pour votre commande.</p>
    <FormCarte />
  </div>;
}
