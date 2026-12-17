import { clesVapid } from '../../../../lib/push.mjs';
import { configRappels, refus, reponse } from '../../../../lib/rappels-serveur.mjs';

// Clé publique des notifications (nécessaire au navigateur pour s'abonner).
export async function GET() {
  try {
    const c = await configRappels();
    if (!c.actif || !c.secret) return refus('Notifications indisponibles.', 503);
    return reponse({ cle: clesVapid(c.secret).publique });
  } catch (e) { console.error('rappels cle', e.message); return refus('Notifications indisponibles.', 503); }
}
