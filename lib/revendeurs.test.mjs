import test from 'node:test';
import assert from 'node:assert/strict';
import { codeRevendeur, csv, inscriptionValide, lienRevendeur, reglagesRevendeurs } from './revendeurs.mjs';

const form = (o = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ nom: 'Lamine  Diop', whatsapp: '77 123 45 67', email: 'L@x.sn', ville: 'Dakar', quartier: 'Médina', motdepasse: 'azerty12', conditions: 'on', ...o })) f.set(k, v); return f; };

test('code et lien', () => {
  assert.equal(codeRevendeur(' lamine 10 '), 'LAMINE10');
  for (const v of ['', null, 'ab', 'LAMINE-10', '<script>']) assert.equal(codeRevendeur(v), null);
  assert.equal(lienRevendeur('LAMINE10'), 'https://www.universnibrace.com/?ref=LAMINE10');
});
test('inscription', () => {
  assert.deepEqual(inscriptionValide(form()).valeur, { nom: 'Lamine Diop', whatsapp: '+221771234567', email: 'l@x.sn', ville: 'Dakar', quartier: 'Médina', motdepasse: 'azerty12' });
  for (const o of [{ nom: 'Lamine' }, { whatsapp: '12' }, { email: 'x' }, { quartier: '' }, { motdepasse: 'court' }, { conditions: '' }]) assert.ok(inscriptionValide(form(o)).erreur);
});
test('réglages : valeurs de secours', () => {
  assert.deepEqual(reglagesRevendeurs(null), { actif: false, taux: 10, jours: 30, retraitMin: 5000 });
  assert.equal(reglagesRevendeurs({ actif: true, taux: 80 }).taux, 10);
});
test('export Excel', () => {
  assert.equal(csv([['Nom', 'F'], ['A;"b"', 300], ['=1+1', -5]]), '\ufeffNom;F\r\n"A;""b""";300\r\n\'=1+1;-5\r\n');
});
