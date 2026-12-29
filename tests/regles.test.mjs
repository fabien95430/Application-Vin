import test from 'node:test';
import assert from 'node:assert/strict';
import { charge, net } from './charge.mjs';
const { LOGIQUE: L, EXEMPLES: X, REGLAGES: R } = charge('donnees/reglages.js', 'donnees/exemples.js', 'logique/regles.js');

test('les critères par défaut gardent les rouges, en lots de 3 ou 6, à moins de 10 €', () => {
  const garde = X.offres.filter(o => !L.motifsRejet(o, X.vins[o.vin], R.criteres).length).map(o => o.vin);
  assert.deepEqual(net(garde), ['croquis', 'ebauche', 'maquette', 'esquisse', 'epures']);
  assert.equal(L.motifsRejet({ lot: 6, prix: 60 }, { couleur: 'Rouge' }, R.criteres).length, 1, '10 € pile est écarté');
});
test('le classement Vivino suit la note du millésime, sans la remplacer par celle de la cuvée', () => {
  const vins = { a: { note: null, avis: 0, cuvee: 4.9 }, b: { note: 3.5, avis: 10 }, c: { note: 4.1, avis: 5 }, d: { note: 4.1, avis: 50 } };
  assert.deepEqual(['a', 'b', 'c', 'd'].map(vin => ({ vin })).sort(L.parNote(vins)).map(o => o.vin), ['d', 'c', 'b', 'a']);
});
test('le profil part des références et se rapproche des vins bien notés', () => {
  const base = L.profil(R.references, [], {}), vins = { v: { gout: { tanins: 0, rondeur: 100, structure: 50, fruit: 50, boise: 50 } } };
  assert.equal(base.tanins, 70);
  assert.ok(L.profil(R.references, [{ vin: 'v', note: 5 }], vins).tanins < base.tanins);
  assert.ok(L.profil(R.references, [{ vin: 'v', note: 1 }], vins).tanins > base.tanins);
  assert.deepEqual(net(L.profil(R.references, [{ vin: 'v', note: 3 }], vins)), net(base));
});
test('la période de dégustation fonctionne avec ou sans année d’apogée', () => {
  assert.equal(L.phase([2028, 2030, 2035], 2026), 'À attendre');
  assert.equal(L.phase([2020, 2025, 2035], 2026), 'À son apogée');
  assert.equal(L.phase([2020, null, 2035], 2026), 'Prêt à boire');
  assert.equal(L.phase([2010, 2012, 2020], 2026), 'Passé');
});
test('à table : mes plats passent avant la suggestion, qui suit cépage, appellation, région puis couleur', () => {
  const v = x => ({ couleur: 'Rouge', app: '', region: '', cepages: [], ...x }), un = x => L.plats(v(x))[0];
  assert.deepEqual(net(L.plats(v({ plats: 'pizza, , lasagnes ' }))), ['pizza', 'lasagnes']);
  assert.equal(un({ cepages: [['Cabernet franc', 20], ['Merlot', 80]] }), 'Magret de canard');
  assert.equal(un({ app: 'Saint-Émilion Grand Cru', region: 'Bordeaux' }), 'Magret de canard');
  assert.equal(un({ region: 'Bourgogne' }), 'Poulet rôti');
  assert.equal(un({ app: 'Sauternes', couleur: 'Blanc', cepages: [['Sauvignon', 60]] }), 'Foie gras');
  assert.equal(un({ app: 'Appellation non précisée', region: 'Non précisée' }), 'Viande rouge');
  for (const c of ['Blanc', 'Rosé', 'Effervescent']) assert.equal(L.plats(v({ couleur: c })).length, 3);
});
test('ranger un vin déplace ses bouteilles sans toucher aux autres', () => {
  const { bascule, toutIci, range } = charge('logique/regles.js').LOGIQUE;
  assert.deepEqual(net(bascule([1, 2], 1, 2)), [2]); assert.deepEqual(net(bascule([1, 2], 5, 2)), [2, 5]);
  assert.deepEqual(net(toutIci([0, 1, 2], [6, 7], 3)), [0, 6, 7]); assert.deepEqual(net(toutIci([0, 6], [6, 7, 8], 2)), [6, 7]);
  assert.deepEqual(net(range(['a', 'b', null, 'a'], ['a', 'b'], 'a', [2, 3])), { cave: [null, 'b', 'a', 'a'], attente: ['b', 'a'] });
  assert.deepEqual(net(range(['a', 'b'], [], 'a', [1])), { cave: [null, 'b'], attente: ['a'] }, 'une place prise reste à son vin');
});
