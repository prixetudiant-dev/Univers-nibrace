import test from 'node:test';
import assert from 'node:assert/strict';
import { entier, lignesValides, totaux, email, message } from './outils.mjs';

const id = '44fd1313-1603-40a9-81fd-890ed058af01';
test('nombres saisis', () => {
  assert.equal(entier('15 000'), 15000);
  assert.equal(entier('15.000'), 15000);
  assert.equal(entier('-1'), null);
  assert.equal(entier('1,5'), null);
  assert.equal(entier(''), null);
});
test('lignes', () => {
  assert.deepEqual(lignesValides(JSON.stringify([{ produit_id: id, designation: 'Clé', quantite: 2, prix_unitaire: 5000 }])),
    [{ produit_id: id, designation: 'Clé', quantite: 2, prix_unitaire: 5000 }]);
  assert.deepEqual(lignesValides([{ designation: 'Pose', quantite: 1, prix_unitaire: 2000 }]), [{ designation: 'Pose', quantite: 1, prix_unitaire: 2000 }]);
  for (const l of ['x', '[]', [{ quantite: 1, prix_unitaire: 1 }], [{ produit_id: 'x', quantite: 1, prix_unitaire: 1 }], [{ designation: 'a', quantite: 0, prix_unitaire: 1 }]]) assert.equal(lignesValides(l), null);
});
test('totaux comme la base', () => {
  // même cas que le test de la base : 2 × 5 000 + 2 000, TVA 18 %
  assert.deepEqual(totaux([{ quantite: 2, prix_unitaire: 5000 }, { quantite: 1, prix_unitaire: 2000 }], 0, 18), { sousTotal: 12000, tva: 2160, total: 14160 });
  assert.equal(totaux([{ quantite: 3, prix_unitaire: 5000 }], 1000).total, 14000);
});
test('divers', () => {
  assert.equal(email(' A@B.sn '), 'a@b.sn');
  assert.equal(email('ab'), null);
  assert.match(message(new Error('STOCK_INSUFFISANT:Clé USB')), /Clé USB/);
});
