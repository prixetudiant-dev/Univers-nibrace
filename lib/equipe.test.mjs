import test from 'node:test';
import assert from 'node:assert/strict';
import { accueil, codeValide, messageCode, contenu, maintenant, renouvellement } from './equipe.mjs';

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

test('page d’accueil selon les droits', () => {
  assert.equal(accueil(['*']), '/equipe/commandes');
  assert.equal(accueil(['assistance']), '/equipe/assistance');
  assert.equal(accueil(['assistance', 'cartes_etudiant']), '/equipe/assistance');
  assert.equal(accueil(['cartes_etudiant']), '/equipe');
  assert.equal(accueil([]), '/equipe/securite');
});
test('message selon le refus du code', () => {
  assert.match(messageCode(404), /remplacée/);
  assert.match(messageCode(422), /incorrect/);
  assert.match(messageCode(429), /Trop/);
  assert.match(messageCode(401), /expiré/);
});
