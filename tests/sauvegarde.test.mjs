import test from 'node:test';
import assert from 'node:assert/strict';
import { charge, net } from './charge.mjs';
const { SAUVEGARDE: S, REGLAGES: R } = charge('donnees/reglages.js', 'donnees/sauvegarde.js');
const pleine = () => { const e = net(S.vide(R.criteres));
  e.vins.v1 = { nom: 'Vin', mil: 2020, app: 'Pauillac', region: 'Bordeaux', couleur: 'Rouge', note: null, avis: 0, cuvee: 4.1, avisCuvee: 12, cepages: [['Merlot', 100]], aromes: ['cassis'], garde: [2025, null, 2030] };
  e.cave[4] = 'v1'; e.attente = ['v1']; e.prix.v1 = 12.5; e.notes = [{ vin: 'v1', note: 4, texte: 'Bien', date: '2026-12-27' }]; e.histo = [{ t: 'ajout', vin: 'v1', n: 2, date: '2026-12-27' }]; return e; };

test('la cave de départ est vide', () => assert.equal(S.bouteilles(S.vide(R.criteres)), 0));
test('une copie restaurée est identique à l’originale', () => {
  const e = pleine(), f = S.depuisFichier(S.enFichier(e, '2026-12-27'), R.criteres);
  assert.equal(f.date, '2026-12-27');
  assert.deepEqual({ ...net(f.etat), vins: { v1: { ...net(f.etat).vins.v1 } } }, e);
  assert.equal(net(f.etat).vins.v1.note, null, 'une note absente reste absente');
});
test('un mauvais fichier est refusé avec une explication', () => {
  assert.throws(() => S.depuisFichier('bonjour', R.criteres), /lisible/);
  assert.throws(() => S.depuisFichier('{"a":1}', R.criteres), /Ma Cave/);
  assert.throws(() => S.depuisFichier('null', R.criteres), /Ma Cave/);
  assert.throws(() => S.depuisFichier('{"format":"ma-cave","version":99}', R.criteres), /récente/);
});
test('les données abîmées sont écartées sans tout perdre', () => {
  const e = pleine(); e.cave[0] = 'inconnu'; e.cave[1] = '__proto__'; e.vins['"><img>'] = e.vins.v1; e.vins.v2 = { nom: 'X', mil: '<b>' }; e.prix.v1 = '<b>'; e.notes.push({ vin: 'v1', note: 9, date: 'hier' }); e.criteres.lots = 'x';
  const n = net(S.nettoie(e, R.criteres));
  assert.deepEqual(Object.keys(n.vins), ['v1']); assert.equal(n.cave[0], null); assert.equal(n.cave[1], null); assert.equal(n.cave[4], 'v1');
  assert.deepEqual(n.prix, {}); assert.equal(n.notes.length, 1); assert.deepEqual(n.criteres.lots, [3, 6]);
});
test('mes vins de référence sont conservés, et les mauvais écartés', () => {
  const g = { tanins: 50, rondeur: 60, structure: 70, fruit: 80, boise: 10 }, r = { nom: 'Mon vin', mil: 2019, app: 'Pauillac', cepages: 'Merlot', texte: '', gout: g, vin: 'v1' };
  const e = { ...pleine(), references: [r, { nom: 'Sans goût', mil: 2020 }, 'x'] };
  assert.deepEqual(net(S.depuisFichier(S.enFichier(e, '2026-12-27'), R.criteres).etat.references), [r]);
  assert.equal(S.nettoie({ ...pleine(), references: [] }, R.criteres).references, null, 'sans référence valable, on revient à celles de départ');
  assert.equal(S.nettoie({ ...pleine(), references: Array(9).fill(r) }, R.criteres).references.length, S.MAX_REFERENCES);
});
test('une cave de 30 places passe à 58 sans perdre ni déplacer de clayette', () => {
  const vins = {}, cave = Array.from({ length: 30 }, (_, i) => { vins['b' + i] = { nom: 'Vin ' + i, mil: 2020 }; return 'b' + i; });
  const f = S.depuisFichier(JSON.stringify({ format: 'ma-cave', version: 1, date: '2026-12-27', donnees: { vins, cave } }), R.criteres), n = net(f.etat).cave;
  assert.equal(n.length, 58); assert.deepEqual(n.filter(Boolean).sort(), [...cave].sort());
  cave.forEach((id, i) => { if (i < 29) assert.equal(S.place(n.indexOf(id)).niveau, Math.floor(i / 6), id); });
  assert.equal(S.place(n.indexOf('b29')).niveau, 5, 'la sixième bouteille de la dernière clayette va en bas du meuble');
  assert.deepEqual(net(S.nettoie(f.etat, R.criteres)).cave, n, 'une cave déjà convertie ne change plus');
});
test('une cave ancienne incomplète est convertie aussi', () => {
  const n = net(S.nettoie({ vins: { a: { nom: 'A', mil: 2020 } }, cave: [null, null, null, null, null, null, null, 'a'] }, R.criteres)).cave;
  assert.equal(n.length, 58); assert.equal(n.indexOf('a'), 13);
});
test('les plats saisis sont gardés dans la copie', () => {
  const e = S.vide(R.criteres); e.vins.v1 = { nom: 'Vin', mil: 2020, couleur: 'Rouge', cepages: [], aromes: [], plats: ' pizza, lasagnes ' }; e.vins.v2 = { nom: 'Autre', mil: 2021, plats: 12 };
  const r = S.depuisFichier(S.enFichier(e, '2026-12-29'), R.criteres).etat; assert.equal(r.vins.v1.plats, 'pizza, lasagnes'); assert.equal('plats' in r.vins.v2, false);
});
test('un achat garde son prix payé, un prix abîmé est écarté', () => {
  const e = pleine(), h = { t: 'achat', vin: 'v1', n: 6, date: '2026-12-28' }; e.histo = [{ ...h, prix: 9.5 }, { ...h, prix: '<b>' }, h];
  assert.deepEqual(net(S.nettoie(e, R.criteres)).histo, [{ ...h, prix: 9.5 }, h, h]);
});
