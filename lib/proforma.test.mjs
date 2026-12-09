import test from 'node:test';
import assert from 'node:assert/strict';
import { enLettres, totaux, numeroProforma } from './proforma.mjs';

test('montant en lettres', () => {
  assert.equal(enLettres(94400), 'quatre-vingt-quatorze mille quatre cents');
  assert.equal(enLettres(200000), 'deux cent mille');
  assert.equal(enLettres(80000), 'quatre-vingt mille');
  assert.equal(enLettres(1250000), 'un million deux cent cinquante mille');
  assert.equal(enLettres(171), 'cent soixante et onze');
  assert.equal(enLettres(1000), 'mille');
});
test('totaux avec et sans TVA', () => {
  const l = [{ prix: 10000, quantite: 3 }, { prix: 50000, quantite: 1 }];
  assert.deepEqual(totaux(l, true), { ht: 80000, tva: 14400, ttc: 94400 });
  assert.deepEqual(totaux(l, false), { ht: 80000, tva: 0, ttc: 80000 });
});
test('numéro', () => {
  assert.equal(numeroProforma(new Date(2026, 11, 9, 23, 5), 0), 'PF-20261209-2305100');
});
