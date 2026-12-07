import test from 'node:test';
import assert from 'node:assert/strict';
import { telephone, panierValide, prixEtudiant, typeImage } from './outils.mjs';

const id = '44fd1313-1603-40a9-81fd-890ed058af01';
test('téléphone', () => {
  for (const t of ['78 525 39 32', '+221785253932', '00221 78 525 39 32', '221785253932']) assert.equal(telephone(t), '+221785253932');
  for (const t of ['', null, '123', '338211234', '7852539321']) assert.equal(telephone(t), null);
});
test('panier', () => {
  assert.deepEqual(panierValide([{ product_id: id, quantity: 2 }, { product_id: id, quantity: 1 }]), [{ product_id: id, quantity: 3 }]);
  for (const p of [null, [], [{ product_id: 'x', quantity: 1 }], [{ product_id: id, quantity: -1 }], [{ product_id: id, quantity: 1.5 }], [{ product_id: id, quantity: 3 }, { product_id: id, quantity: 3 }]]) assert.equal(panierValide(p), null);
});
test('prix étudiant', () => {
  assert.equal(prixEtudiant({ price_fcfa: 185000 }), 166500);
  assert.equal(prixEtudiant({ price_fcfa: 200000, promo_price_fcfa: 180000 }), 162000);
});
test('image', () => {
  assert.equal(typeImage([0xff, 0xd8, 0xff])[1], 'jpg');
  assert.equal(typeImage([0x3c, 0x73, 0x76, 0x67]), null);
});
