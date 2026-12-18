import test from 'node:test';
import assert from 'node:assert/strict';
import { PAGES, produitsDe } from './pages.mjs';

const mac = { name: 'MacBook Pro', brand: 'Apple', processor: 'M1 Pro', price_fcfa: 600000 };
const chargeur = { name: 'Chargeur MacBook', brand: 'Apple', processor: null, price_fcfa: 40000 };
const hp = { name: 'HP EliteBook 840 G6', brand: 'HP', processor: 'i5', price_fcfa: 190000 };
const x360 = { name: 'HP EliteBook x360', brand: 'HP', processor: 'i5', price_fcfa: 180000, product_attributes: [{ key: 'Écran', value: 'Tactile Full HD' }] };
const ipad = { name: 'iPad Pro 11" M2', brand: 'Apple', processor: null, price_fcfa: 300000 };
const de = (nom) => produitsDe(PAGES[nom], [mac, chargeur, hp, x360, ipad]);

test('la page iPhone ne montre que les téléphones', () => {
  const tel = { name: 'iPhone 13', brand: 'Apple', category_id: '1e88e28f-7f32-45e4-8366-5bff2aa291f1', price_fcfa: 175000 };
  assert.deepEqual(produitsDe(PAGES['iphone-dakar'], [mac, chargeur, tel, { ...tel, name: 'Coque iPhone', category_id: null }]), [tel]);
  assert.deepEqual(produitsDe(PAGES['ordinateur-portable-dakar'], [mac, tel, hp]), [hp, mac]);
});

test('chaque page affiche les bons ordinateurs, du moins cher au plus cher', () => {
  assert.deepEqual(de('macbook-dakar'), [mac]);
  assert.deepEqual(de('hp-elitebook-dakar'), [x360, hp]);
  assert.deepEqual(de('pc-portable-etudiant-dakar'), [x360, hp]);
  assert.deepEqual(de('pc-tactile-dakar'), [x360]);
  assert.deepEqual(de('ipad-dakar'), [ipad]);
});

test('les tablettes ont leur page et ne sont pas des ordinateurs', () => {
  const tab = { name: 'Galaxy Tab S6 Lite', brand: 'Samsung', processor: 'Exynos 9611', category_id: 'ee69399b-96ce-43a0-9ffb-cc8f22328472', price_fcfa: 120000 };
  assert.deepEqual(produitsDe(PAGES['tablette-dakar'], [mac, tab, chargeur]), [tab]);
  assert.deepEqual(produitsDe(PAGES['ordinateur-portable-dakar'], [mac, tab, hp]), [hp, mac]);
  assert.deepEqual(produitsDe(PAGES['pc-portable-etudiant-dakar'], [tab, hp]), [hp]);
  assert.deepEqual(produitsDe(PAGES['accessoires-dakar'], [tab, chargeur]), [chargeur]);
});

test('accessoires et imprimantes ont chacun leur page', () => {
  const imp = { name: 'Imprimante', processor: null, category_id: '0866aad4-0f85-48a9-a7fb-a5426beb0e4b', price_fcfa: 60000 };
  const tel = { name: 'iPhone 13', category_id: '1e88e28f-7f32-45e4-8366-5bff2aa291f1', price_fcfa: 175000 };
  assert.deepEqual(produitsDe(PAGES['accessoires-dakar'], [mac, tel, imp, chargeur]), [chargeur]);
  assert.deepEqual(produitsDe(PAGES['imprimante-dakar'], [mac, tel, imp, chargeur]), [imp]);
});

test('un ordinateur sans processeur renseigné reste un ordinateur (catégorie « Ordinateurs Dell »)', async () => {
  const { ordi, PAGES } = await import('./pages.mjs');
  const dell = { name: 'Dell Latitude 3180', processor: null, category_id: 'f60008f6-bed7-496c-a46b-f678690f7ed1', price_fcfa: 85000 };
  assert.equal(ordi(dell), true);
  assert.equal(PAGES['accessoires-dakar'].filtre(dell), false);
  assert.equal(ordi({ name: 'Hub USB-C', processor: null, category_id: '5e4e1a33-9bfe-40e6-8ea4-8ec6c0a3c126' }), false);
});

test('les caméras ont leur page et ne sont plus dans les accessoires', () => {
  const cam = { name: 'Caméra solaire 4G V380 Pro', processor: null, category_id: '0efa9ced-5c4b-4a2f-aad4-a104ab0dbf2d', price_fcfa: 45000 };
  assert.deepEqual(produitsDe(PAGES['camera-dakar'], [mac, cam, chargeur]), [cam]);
  assert.deepEqual(produitsDe(PAGES['accessoires-dakar'], [cam, chargeur]), [chargeur]);
});
