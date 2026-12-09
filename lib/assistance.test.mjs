import test from 'node:test';
import assert from 'node:assert/strict';
import { demandeValide, identifiant, minutes, telephoneMonde } from './assistance.mjs';

test('numéros du Sénégal et de l’étranger', () => {
  assert.equal(telephoneMonde('77 123 45 67'), '+221771234567');
  assert.equal(telephoneMonde('0033 6 12 34 56 78'), '+33612345678');
  assert.equal(telephoneMonde('0612345678'), null);
  assert.equal(telephoneMonde('+221 12'), null);
});
test('identifiant RustDesk', () => {
  assert.equal(identifiant(' 123 456 789 '), '123456789');
  assert.equal(identifiant('123;drop'), null);
});
test('demande', () => {
  const ok = { nom: 'Awa Diop', telephone: '771234567', systeme: 'windows', categorie: 'logiciel', description: 'Installer Zoom' };
  assert.equal(demandeValide(ok).valeur.p_phone, '+221771234567');
  for (const x of [{ systeme: 'linux' }, { categorie: 'toString' }, { description: '' }, { email: 'abc' }]) assert.ok(demandeValide({ ...ok, ...x }).erreur);
});
test('durée', () => {
  assert.equal(minutes('2026-12-09T10:00:00Z', '2026-12-09T10:25:10Z'), 25);
  assert.equal(minutes(null, '2026-12-09T10:00:00Z'), '');
  assert.equal(minutes('2026-12-09T10:00:00Z', null), '');
});
