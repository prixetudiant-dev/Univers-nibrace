import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clesPaydunya, empreinteValide, factureAbonnement, lireNotification, resultat } from './paydunya.mjs';

test('clés', () => {
  assert.equal(clesPaydunya({}), null);
  assert.equal(clesPaydunya({ PAYDUNYA_MASTER_KEY: 'm', PAYDUNYA_PRIVATE_KEY: 'test_x', PAYDUNYA_TOKEN: 't', PAYDUNYA_MODE: 'live' }).live, false);
});
test('facture abonnement', () => {
  const f = factureAbonnement({ boutique: { id: 'b1', nom: 'Boutique' }, montant: 15000, site: 'https://g.sn', jetonRetour: 'x' });
  assert.equal(f.invoice.total_amount, 15000);
  assert.equal(f.actions.callback_url, 'https://g.sn/api/abonnement/paydunya');
});
test('empreinte et notification', () => {
  assert.equal(empreinteValide(createHash('sha512').update('m').digest('hex'), 'm'), true);
  const a = new FormData(); a.set('data', JSON.stringify({ hash: 'h', invoice: { token: 'tok123' } }));
  assert.equal(lireNotification(a).jeton, 'tok123');
  assert.equal(resultat({ response_code: '00', status: 'completed', mode: 'test', invoice: { total_amount: 15000 } }, { live: false }).montant, 15000);
});
