import test from 'node:test';
import assert from 'node:assert/strict';
import { rechercher, normaliser } from './recherche.mjs';

const L = [
  { id: 1, name: 'Dell Latitude 7400 tactile', brand: 'Dell', ram_gb: 16, product_attributes: [{ key: 'Écran', value: 'Full HD tactile' }] },
  { id: 2, name: 'Chargeur USB-C compatible HP 65 W', description: 'Compact et rapide' },
  { id: 3, name: 'Clavier filaire USB KB-01', description: 'Disponible en AZERTY et en QWERTY' },
];

test('normaliser enlève accents et majuscules', () => assert.equal(normaliser('Écran Tactile'), 'ecran tactile'));
test('tous les mots doivent correspondre', () => assert.deepEqual(rechercher(L, 'dell 16').map((p) => p.id), [1]));
test('cherche aussi dans la description et les attributs', () => {
  assert.deepEqual(rechercher(L, 'qwerty').map((p) => p.id), [3]);
  assert.deepEqual(rechercher(L, 'TACTILE').map((p) => p.id), [1]);
});
test('USB trouve chargeur et clavier', () => assert.deepEqual(rechercher(L, 'usb').map((p) => p.id), [2, 3]));
test('recherche vide : aucun résultat', () => assert.deepEqual(rechercher(L, '  '), []));
