import test from 'node:test';
import assert from 'node:assert/strict';
import { budgetValide, raisons, texteAnnonce, messageWhatsApp, csvCatalogue, totaux } from './publicite.mjs';

const p = { id: 'x', slug: 'hp-elitebook-840-g6', name: 'HP EliteBook 840 G6', internal_ref: 'UNP-000009', price_fcfa: 190000, promo_price_fcfa: null,
  available_quantity: 3, description: 'Ordinateur portable professionnel, Core i5, très bon état.', processor: 'Intel Core i5', ram_gb: 8, storage_gb: 256, storage_type: 'SSD', warranty_months: 6, condition: 'reconditionne' };

test('budget', () => {
  assert.deepEqual(budgetValide(5000, 12500).valeur, { meta: 5000, tiktok: 12500 });
  assert.deepEqual(budgetValide(5000, 0).valeur, { meta: 5000, tiktok: 0 });
  for (const [m, t] of [[5000, 1500], [500, 0], [200000, 0], [NaN, 0]]) assert.ok(budgetValide(m, t).erreur);
  assert.deepEqual(totaux({ meta: 5000, tiktok: 12500 }), { jour: 17500, mois: 525000 });
});
test('éligibilité', () => {
  assert.deepEqual(raisons(p, 2), []);
  assert.deepEqual(raisons({ ...p, available_quantity: 0 }, 0), ['épuisé', 'pas de photo']);
});
test('textes sans invention', () => {
  const t = texteAnnonce(p);
  assert.match(t, /190\s000 F/); assert.match(t, /Garantie 6 mois/); assert.doesNotMatch(t, /au lieu de/);
  assert.doesNotMatch(texteAnnonce({ ...p, warranty_months: null }), /Garantie/);
  assert.match(texteAnnonce({ ...p, promo_price_fcfa: 170000 }), /170\s000 F au lieu de 190\s000 F/);
  assert.match(messageWhatsApp(p), /réf\. UNP-000009/);
});
test('flux CSV', () => {
  const csv = csvCatalogue([{ p: { ...p, name: 'Casque "pro", noir' }, images: ['https://a/1.jpg', 'https://a/2.jpg'], lien: 'https://s/produit/x', categorie: 'Ordinateurs' }]);
  const [tete, ligne] = csv.trim().split('\n');
  assert.equal(tete.split(',').length, 12);
  assert.match(ligne, /^UNP-000009,"Casque ""pro"", noir",/);
  assert.match(ligne, /,190000 XOF,,/); assert.match(ligne, /,refurbished,/);
});
