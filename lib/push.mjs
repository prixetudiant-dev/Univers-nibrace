// Notifications du navigateur (Web Push, RFC 8291 et 8292) sans bibliothèque externe.
import crypto from 'node:crypto';

const b64 = (b) => Buffer.from(b).toString('base64url');
const hmac = (cle, ...donnees) => { const h = crypto.createHmac('sha256', cle); for (const d of donnees) h.update(d); return h.digest(); };

// Clés VAPID tirées du secret des rappels : rien d'autre à configurer, et toujours les mêmes.
export function clesVapid(secret) {
  if (!secret) throw new Error('SECRET_MANQUANT');
  const ecdh = crypto.createECDH('prime256v1');
  for (let i = 0; ; i++) {
    const d = hmac(String(secret), 'vapid:' + i);
    try { ecdh.setPrivateKey(d); break; } catch { if (i > 5) throw new Error('CLE_VAPID'); }
  }
  const pub = ecdh.getPublicKey();
  const prive = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: b64(ecdh.getPrivateKey()), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) }, format: 'jwk' });
  return { publique: b64(pub), prive };
}

// Services de notification connus : on n'envoie rien ailleurs.
const HOTES = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.notify\.windows\.com$/, /^push\.services\.mozilla\.com$/];
export function adressePush(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && HOTES.some((r) => r.test(u.hostname)) ? u : null;
  } catch { return null; }
}

export function jwtVapid(endpoint, vapid, contact = 'mailto:contact@universnibrace.com', maintenant = Date.now()) {
  const entete = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const corps = b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: contact }));
  const sig = crypto.sign('sha256', Buffer.from(entete + '.' + corps), { key: vapid.prive, dsaEncoding: 'ieee-p1363' });
  return `${entete}.${corps}.${b64(sig)}`;
}

// Chiffrement « aes128gcm » du message pour un abonnement { p256dh, auth }.
export function chiffrer(texte, p256dh, auth, { sel = crypto.randomBytes(16), ephemere } = {}) {
  const ua = Buffer.from(p256dh, 'base64url'), secretAuth = Buffer.from(auth, 'base64url');
  if (ua.length !== 65 || secretAuth.length !== 16) throw new Error('ABONNEMENT_INVALIDE');
  if (!ephemere) { ephemere = crypto.createECDH('prime256v1'); ephemere.generateKeys(); }
  const as = ephemere.getPublicKey();
  const partage = ephemere.computeSecret(ua);
  const ikm = hmac(hmac(secretAuth, partage), Buffer.from('WebPush: info\0'), ua, as, Buffer.from([1]));
  const prk = hmac(sel, ikm);
  const cek = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0'), Buffer.from([1])).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0'), Buffer.from([1])).subarray(0, 12);
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const chiffre = Buffer.concat([c.update(Buffer.concat([Buffer.from(texte), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([sel, rs, Buffer.from([as.length]), as, chiffre]);
}

// Envoie une notification. Renvoie { ok } ou { erreur, expire } (abonnement à oublier).
export async function envoyerPush(abonnement, donnees, vapid, f = fetch) {
  const u = adressePush(abonnement.endpoint);
  if (!u) return { erreur: 'adresse de notification refusée', expire: true };
  let corps;
  try { corps = chiffrer(JSON.stringify(donnees), abonnement.p256dh, abonnement.auth); } catch { return { erreur: 'abonnement illisible', expire: true }; }
  const r = await f(u.href, { method: 'POST', body: corps, headers: {
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal',
    Authorization: `vapid t=${jwtVapid(u.href, vapid)}, k=${vapid.publique}`,
  } });
  if (r.ok) return { ok: true };
  return { erreur: 'notification ' + r.status, expire: r.status === 404 || r.status === 410 };
}
