import test from 'node:test';
import assert from 'node:assert/strict';
import { jourAvant, resume, robot } from './visites.mjs';

test('résumé des visiteurs', () => {
  const r = resume([{ jour: '2026-12-09', visiteurs: 5, nouveaux: 3 }, { jour: '2026-12-08', visiteurs: 2, nouveaux: 2 }, { jour: '2026-11-30', visiteurs: 4, nouveaux: 4 }, { jour: '2026-10-01', visiteurs: 9, nouveaux: 9 }], '2026-12-09');
  assert.deepEqual([r.aujourdhui, r.hier, r.semaine, r.mois, r.total], [5, 2, 7, 11, 18]);
  assert.equal(r.jours.length, 14);
  assert.equal(jourAvant('2026-03-01', 1), '2026-02-28');
});
test('robots ignorés', () => { assert.ok(robot('Googlebot/2.1')); assert.ok(robot(null)); assert.ok(!robot('Mozilla/5.0 (iPhone) Safari/604.1')); });
