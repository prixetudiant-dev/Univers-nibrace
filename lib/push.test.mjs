import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { adressePush, chiffrer, clesVapid, envoyerPush, jwtVapid } from './push.mjs';

// Déchiffre comme le ferait le navigateur (RFC 8291), pour vérifier le chiffrement.
function dechiffrer(corps, uaPrive, auth) {
  const hm = (k, ...d) => { const h = crypto.createHmac('sha256', k); d.forEach((x) => h.update(x)); return h.digest(); };
  const sel = corps.subarray(0, 16), n = corps[20], as = corps.subarray(21, 21 + n), c = corps.subarray(21 + n);
  const ua = crypto.createECDH('prime256v1'); ua.setPrivateKey(uaPrive);
  const ikm = hm(hm(auth, ua.computeSecret(as)), Buffer.from('WebPush: info\0'), ua.getPublicKey(), as, Buffer.from([1]));
  const prk = hm(sel, ikm);
  const d = crypto.createDecipheriv('aes-128-gcm', hm(prk, Buffer.from('Content-Encoding: aes128gcm\0'), Buffer.from([1])).subarray(0, 16), hm(prk, Buffer.from('Content-Encoding: nonce\0'), Buffer.from([1])).subarray(0, 12));
  d.setAuthTag(c.subarray(-16));
  const t = Buffer.concat([d.update(c.subarray(0, -16)), d.final()]);
  assert.equal(t.at(-1), 2);
  return t.subarray(0, -1).toString();
}

test('exemple officiel de la RFC 8291', () => {
  const as = crypto.createECDH('prime256v1'); as.setPrivateKey(Buffer.from('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', 'base64url'));
  const corps = chiffrer('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg',
    { sel: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'), ephemere: as });
  assert.equal(corps.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('un navigateur peut lire le message chiffré', () => {
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const auth = crypto.randomBytes(16);
  const corps = chiffrer('{"titre":"Promo"}', ua.getPublicKey().toString('base64url'), auth.toString('base64url'));
  assert.equal(dechiffrer(corps, ua.getPrivateKey(), auth), '{"titre":"Promo"}');
});

test('clés VAPID stables et signature valide', () => {
  const a = clesVapid('secret-test'), b = clesVapid('secret-test');
  assert.equal(a.publique, b.publique);
  assert.equal(Buffer.from(a.publique, 'base64url').length, 65);
  assert.notEqual(clesVapid('autre').publique, a.publique);
  const jwt = jwtVapid('https://fcm.googleapis.com/fcm/send/abc', a, 'mailto:x@y.sn', 1_800_000_000_000);
  const [e, c, s] = jwt.split('.');
  assert.deepEqual(JSON.parse(Buffer.from(c, 'base64url')), { aud: 'https://fcm.googleapis.com', exp: 1_800_000_000 + 43200, sub: 'mailto:x@y.sn' });
  const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: Buffer.from(a.publique, 'base64url').subarray(1, 33).toString('base64url'), y: Buffer.from(a.publique, 'base64url').subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(crypto.verify('sha256', Buffer.from(e + '.' + c), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});

test('seuls les services de notification connus sont appelés', async () => {
  assert.ok(adressePush('https://fcm.googleapis.com/fcm/send/x'));
  assert.ok(adressePush('https://web.push.apple.com/abc'));
  assert.ok(adressePush('https://wns2-par02p.notify.windows.com/w/?token=1'));
  assert.equal(adressePush('https://exemple.com/x'), null);
  assert.equal(adressePush('http://fcm.googleapis.com/x'), null);
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys();
  const ab = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', p256dh: ua.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') };
  let vu;
  const r = await envoyerPush(ab, { titre: 'T' }, clesVapid('s'), async (u, o) => { vu = { u, o }; return { ok: false, status: 410 }; });
  assert.deepEqual(r, { erreur: 'notification 410', expire: true });
  assert.match(vu.o.headers.Authorization, /^vapid t=.+, k=B/);
  assert.deepEqual(await envoyerPush({ ...ab, endpoint: 'https://pirate.sn/x' }, {}, clesVapid('s')), { erreur: 'adresse de notification refusée', expire: true });
});
