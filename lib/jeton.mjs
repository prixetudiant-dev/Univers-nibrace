import 'server-only';
import { createHash, randomBytes } from 'node:crypto';

// Le lien privé du client ; la base n'en garde que l'empreinte.
export const nouveauJeton = () => randomBytes(24).toString('hex');
export const empreinte = (j) => (/^[0-9a-f]{48}$/.test(String(j)) ? createHash('sha256').update(j).digest('hex') : null);
