import test from 'node:test';
import assert from 'node:assert/strict';
import { configuration, enLettres, erreurLignes, ligneEquipe, ligneLibre, totaux, numeroProforma } from './proforma.mjs';
import { entier } from './outils.mjs';

test('montant en lettres', () => {
  assert.equal(enLettres(94400), 'quatre-vingt-quatorze mille quatre cents');
  assert.equal(enLettres(200000), 'deux cent mille');
  assert.equal(enLettres(80000), 'quatre-vingt mille');
  assert.equal(enLettres(1250000), 'un million deux cent cinquante mille');
  assert.equal(enLettres(171), 'cent soixante et onze');
  assert.equal(enLettres(1000), 'mille');
});
test('totaux avec et sans TVA', () => {
  const l = [{ prix: 10000, quantite: 3 }, { prix: 50000, quantite: 1 }];
  assert.deepEqual(totaux(l, true), { ht: 80000, tva: 14400, ttc: 94400 });
  assert.deepEqual(totaux(l, false), { ht: 80000, tva: 0, ttc: 80000 });
});
test('numéro', () => {
  assert.equal(numeroProforma(new Date(2026, 11, 9, 23, 5), 0), 'PF-20261209-2305100');
});
test('lignes modifiables par l’équipe', () => {
  assert.equal(configuration({ processor: 'Intel Core i5-1145G7', cpu_generation: '11e génération', ram_gb: 16, storage_gb: 512, storage_type: 'SSD', screen_inches: '13.3' }), 'Intel Core i5-1145G7, 11e génération, 16 Go RAM, 512 Go SSD, écran 13,3 pouces');
  assert.equal(configuration({}), '');
  const l = ligneEquipe({ id: 'a', ref: 'R1', nom: 'HP', prix: 280000 });
  assert.equal(entier(l.prix), 280000);
  assert.equal(l.prixSite, 280000);
  assert.notEqual(ligneLibre().id, ligneLibre().id);
  assert.match(erreurLignes([{ nom: '', prix: 5 }]), /désignation/);
  assert.match(erreurLignes([{ nom: 'HP', prix: 0 }]), /prix correct.*HP/);
  assert.equal(erreurLignes([{ nom: 'HP', prix: 5 }]), null);
});
