import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clesPaydunya, empreinteValide, facture, jetonValide, lireNotification, resultat } from './paydunya.mjs';

const env = { PAYDUNYA_MASTER_KEY: 'm', PAYDUNYA_PRIVATE_KEY: 'test_private_x', PAYDUNYA_TOKEN: 't' };
test('clés et mode', () => {
  assert.equal(clesPaydunya({}), null);
  assert.equal(clesPaydunya(env).live, false);
  assert.equal(clesPaydunya({ ...env, PAYDUNYA_MODE: 'live' }).live, false, 'clé de test : jamais en production');
  assert.equal(clesPaydunya({ ...env, PAYDUNYA_PRIVATE_KEY: 'live_private_x', PAYDUNYA_MODE: 'live' }).live, true);
});
test('facture : seul le total compte, adresses du site', () => {
  const f = facture({ numero: 'UN-2026-000001', total: 166500, nom: 'Awa', telephone: '+221771234567', articles: [{ nom: 'HP', quantite: 1, prix: 185000, total: 185000 }] }, 'a'.repeat(24));
  assert.equal(f.invoice.total_amount, 166500);
  assert.equal(f.invoice.customer.phone, '771234567');
  assert.match(f.actions.callback_url, /^https:\/\/www\.universnibrace\.com\/api\/paiement\/paydunya$/);
  assert.match(f.actions.return_url, /\/paiement\/a{24}$/);
});
test('empreinte', () => {
  const h = createHash('sha512').update('m').digest('hex');
  assert.equal(empreinteValide(h, 'm'), true);
  assert.equal(empreinteValide(h.toUpperCase(), 'm'), true);
  assert.equal(empreinteValide('x', 'm'), false);
  assert.equal(empreinteValide(undefined, 'm'), false);
});
test('notification : JSON ou champs', () => {
  const a = new FormData(); a.set('data', JSON.stringify({ hash: 'h', invoice: { token: 'tok123' } }));
  assert.deepEqual(lireNotification(a), { jeton: 'tok123', hash: 'h' });
  const b = new FormData(); b.set('data[invoice][token]', 'tok456'); b.set('data[hash]', 'h2');
  assert.deepEqual(lireNotification(b), { jeton: 'tok456', hash: 'h2' });
});
test('résultat de confirmation', () => {
  const c = { live: false };
  assert.deepEqual(resultat({ response_code: '00', status: 'completed', mode: 'test', invoice: { token: 'x', total_amount: '5000' } }, c),
    { statut: 'completed', montant: 5000, jeton: 'x', raison: null, recu: null });
  assert.equal(resultat({ response_code: '00', status: 'completed', mode: 'live', invoice: {} }, c).statut, 'introuvable', 'mode différent refusé');
  assert.equal(resultat({ response_code: '01' }, c).statut, 'introuvable');
  assert.equal(jetonValide('../x'), false);
  assert.equal(jetonValide('ERtyuILouhhRHICF0HboN'), true);
});
