import { randomUUID } from 'node:crypto';
import { rpcServeur, deposerCarte, supprimerCarte } from '../../../lib/supabase.mjs';
import { telephone, texte, typeImage } from '../../../lib/outils.mjs';

const refus = (erreur, status = 400) => Response.json({ erreur }, { status });

export async function POST(req) {
  const f = await req.formData().catch(() => null);
  if (!f || f.get('site')) return refus('Demande invalide.');
  const nom = texte(f.get('nom'), 100), ecole = texte(f.get('ecole'), 120), tel = telephone(f.get('telephone')), carte = f.get('carte');
  if (nom.length < 2 || !ecole) return refus('Indiquez votre nom et votre école.');
  if (!tel) return refus('Numéro de téléphone sénégalais invalide (exemple : 77 123 45 67).');
  if (!carte || typeof carte === 'string' || !carte.size || carte.size > 4_000_000) return refus('Photo manquante ou trop lourde (4 Mo maximum).');
  const octets = new Uint8Array(await carte.arrayBuffer());
  const type = typeImage(octets);
  if (!type) return refus('Choisissez une photo JPEG ou PNG.');
  const chemin = `depots/${randomUUID()}.${type[1]}`;
  let depose = false;
  try {
    await deposerCarte(chemin, octets, type[0]);
    depose = true;
    await rpcServeur('submit_student_card', { p_full_name: nom, p_phone: tel, p_file_path: chemin, p_school: ecole });
    return Response.json({ ok: true });
  } catch (e) {
    console.error('carte', e.message);
    if (depose) await supprimerCarte(chemin).catch(() => {});
    if (e.message === 'TROP_D_ENVOIS') return refus('Carte déjà reçue il y a quelques minutes. Patientez un peu ou écrivez-nous sur WhatsApp.', 429);
    return refus('Envoi impossible pour le moment. Réessayez ou écrivez-nous sur WhatsApp.', 500);
  }
}
