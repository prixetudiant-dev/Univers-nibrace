import test from 'node:test';
import assert from 'node:assert/strict';
import { enSlug, entier } from './outils.mjs';

test('adresse de page produit', () => {
  assert.equal(enSlug('  HP ÉliteBook 840 G6 (16 Go) '), 'hp-elitebook-840-g6-16-go');
  assert.equal(enSlug('!!!'), '');
});
test('nombre saisi', () => {
  assert.equal(entier('190 000'), 190000);
  assert.equal(entier('190\u202f000'), 190000);
  assert.equal(entier(''), null);
  for (const v of ['-5', '1.5', '190000F']) assert.ok(Number.isNaN(entier(v)));
});
