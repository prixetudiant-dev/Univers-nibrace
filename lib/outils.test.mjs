import test from 'node:test';
import assert from 'node:assert/strict';
import { telephone, panierValide, prixEtudiant, sansRemise, typeImage } from './outils.mjs';

const id = '44fd1313-1603-40a9-81fd-890ed058af01';
test('téléphone', () => {
  for (const t of ['78 525 39 32', '+221785253932', '00221 78 525 39 32', '221785253932']) assert.equal(telephone(t), '+221785253932');
  for (const t of ['', null, '123', '338211234', '7852539321']) assert.equal(telephone(t), null);
});
test('panier', () => {
  assert.deepEqual(panierValide([{ product_id: id, quantity: 2 }, { product_id: id, quantity: 1 }]), [{ product_id: id, quantity: 3 }]);
  for (const p of [null, [], [{ product_id: 'x', quantity: 1 }], [{ product_id: id, quantity: -1 }], [{ product_id: id, quantity: 1.5 }], [{ product_id: id, quantity: 3 }, { product_id: id, quantity: 3 }]]) assert.equal(panierValide(p), null);
});
test('remise étudiante seulement sur les ordinateurs', () => {
  assert.equal(sansRemise({ category_id: '1e88e28f-7f32-45e4-8366-5bff2aa291f1' }), true);
  assert.equal(sansRemise({ category_id: null }), true);
  assert.equal(sansRemise({ category_id: 'ee69399b-96ce-43a0-9ffb-cc8f22328472', processor: 'A15' }), true);
  assert.equal(sansRemise({ category_id: null, processor: 'Core i5' }), false);
  assert.equal(sansRemise({ category_id: '14179417-e660-4d1c-bae0-d6ce11bc5a3e' }), false);
});

test('prix étudiant', () => {
  assert.equal(prixEtudiant({ price_fcfa: 185000 }), 166500);
  assert.equal(prixEtudiant({ price_fcfa: 200000, promo_price_fcfa: 180000 }), 162000);
});
test('image', () => {
  assert.equal(typeImage([0xff, 0xd8, 0xff])[1], 'jpg');
  assert.equal(typeImage([0x3c, 0x73, 0x76, 0x67]), null);
});

test('pas de remise sur les produits marqués sans remise', () => {
  assert.equal(sansRemise({ category_id: null, processor: 'Core i5', sans_remise: true }), true);
  assert.equal(sansRemise({ category_id: null, processor: 'Core i5', sans_remise: false }), false);
});
