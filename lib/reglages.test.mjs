import test from 'node:test';
import assert from 'node:assert/strict';
import { annonce, annonceValide, boutiqueValide, horaires, roleModifiable } from './reglages.mjs';
import { HORAIRES } from './config.mjs';

test('bandeau affiché seulement s’il est activé', () => {
  assert.equal(annonce({ actif: true, texte: '  Promo   de Noël ' }), 'Promo de Noël');
  assert.equal(annonce({ actif: false, texte: 'Promo' }), null);
  assert.equal(annonce({ actif: true, texte: '' }), null);
  assert.equal(annonce(null), null);
});

test('message du bandeau vérifié', () => {
  assert.deepEqual(annonceValide('Fermé dimanche', true), { valeur: { actif: true, texte: 'Fermé dimanche' } });
  assert.ok(annonceValide('', true).erreur);
  assert.ok(annonceValide('x'.repeat(141), false).erreur);
  assert.deepEqual(annonceValide('', false), { valeur: { actif: false, texte: '' } });
});

test('horaires et adresse', () => {
  assert.equal(horaires({}), HORAIRES);
  assert.equal(horaires({ horaires: 'Tous les jours, 9 h à 21 h' }), 'Tous les jours, 9 h à 21 h');
  const b = boutiqueValide({ nom: 'Univers Nibrace' }, 'Tous les jours', 'Médina, Dakar');
  assert.deepEqual(b.valeur, { nom: 'Univers Nibrace', horaires: 'Tous les jours', adresse: 'Médina, Dakar' });
  assert.ok(boutiqueValide({}, '', 'Médina').erreur);
});

test('rôles que l’application peut attribuer', () => {
  assert.ok(roleModifiable('vendeur'));
  assert.ok(!roleModifiable('admin'));
  assert.ok(!roleModifiable('super_admin'));
  assert.ok(!roleModifiable('client'));
});
