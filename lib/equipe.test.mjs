import test from 'node:test';
import assert from 'node:assert/strict';
import { codeValide, contenu, maintenant, renouvellement } from './equipe.mjs';

test('jeton et renouvellement', () => {
  const j = 'x.' + Buffer.from(JSON.stringify({ aal: 'aal2' })).toString('base64url') + '.y';
  assert.equal(contenu(j).aal, 'aal2');
  assert.deepEqual(contenu('n’importe quoi'), {});
  const fin = maintenant() + 60;
  assert.deepEqual(renouvellement(`${fin}.ab.c`), { fin, jeton: 'ab.c' });
  assert.equal(renouvellement(`${maintenant() - 1}.abc`), null);
  assert.equal(renouvellement(undefined), null);
});
test('code à 6 chiffres', () => { assert.equal(codeValide('123 456'), '123456'); assert.equal(codeValide('12345a'), null); });
