import test from 'node:test';
import assert from 'node:assert/strict';
import { optimisee, pourClasse } from './images.mjs';

test('adresse optimisée encodée', () => {
  assert.equal(optimisee('https://x.supabase.co/a b.jpg', 640), '/_next/image?url=https%3A%2F%2Fx.supabase.co%2Fa%20b.jpg&w=640&q=75');
});

test('vignette : srcSet de trois largeurs', () => {
  const a = pourClasse('/produits/ipad.jpg', 'vignette');
  assert.equal(a.srcSet.split(', ').length, 3);
  assert.match(a.src, /w=828/);
  assert.match(a.sizes, /120px/);
});

test('classe inconnue → format grande', () => {
  assert.match(pourClasse('/x.jpg', 'autre').src, /w=1080/);
});
