import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { charge, net, racine } from './charge.mjs';
const { ANALYSES: A, SAUVEGARDE: S, REGLAGES: R } = charge('donnees/reglages.js', 'donnees/sauvegarde.js', 'donnees/analyses.js');
const lis = u => JSON.parse(readFileSync(u, 'utf8')), D = '2026-12-27-vente-exemple', ex = () => lis(new URL(`./exemples/${D}/analyse.json`, import.meta.url));

test('les offres complètes sont lues, les autres sont signalées', () => {
  const v = net(A.lisVente(ex(), D));
  assert.equal(v.offres.length, 3); assert.deepEqual(v.erreurs, ['Offre floue : millésime, prix du lot à vérifier']);
  const c = v.vins[v.offres[0].vin];
  assert.deepEqual([c.note, c.avis, c.cuvee, c.avisCuvee], [4.2, 312, 4, 1840]);
  assert.equal(v.offres[0].capture, `../analyses/${D}/captures/clos-du-croquis-2019.png`);
});
test('une note absente reste absente, même si l’autre existe', () => {
  const f = ex(); f.offres[1].vivino = { millesime: null, cuvee: { note: 4.4, avis: 90 } };
  const v = net(A.lisVente(f, D)), w = v.vins[v.offres[1].vin]; assert.equal(w.note, null); assert.equal(w.avis, 0); assert.equal(w.cuvee, 4.4);
});
test('un chemin d’image douteux est ignoré', () => {
  for (const c of ['../../secret.png', 'https://exemple.fr/a.png', 'captures/../a.png', 'captures/a.svg', 5]) { const f = ex(); f.offres[0].capture = c; assert.equal(A.lisVente(f, D).offres[0].capture, null); }
});
test('une vente illisible n’empêche pas de lire les autres', async () => {
  const rep = { 'index.json': [D, '2026-01-01-cassee', '../x', 3], [`${D}/analyse.json`]: ex(), '2026-01-01-cassee/analyse.json': { a: 1 } };
  const r = await A.charge(async u => { const x = rep[u.replace('../analyses/', '')]; return { ok: !!x, status: x ? 200 : 404, json: async () => x }; });
  assert.deepEqual(net(r.ventes.map(v => v.dossier)), [D]); assert.deepEqual(net(r.illisibles), ['2026-01-01-cassee']);
});
test('la liste d’achats est conservée dans la sauvegarde', () => {
  const e = net(S.vide(R.criteres)); e.liste = [`o-${D}--les-epures-2022`, '<b>'];
  assert.deepEqual(net(S.nettoie(e, R.criteres).liste), [`o-${D}--les-epures-2022`]);
});
test('les analyses publiées sont complètes et annoncées dans index.json', () => {
  const dos = new URL('../analyses/', racine), l = lis(new URL('index.json', dos)), sur = readdirSync(dos, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual([...l].sort(), sur.sort());
  for (const d of l) { assert.match(d, A.DOSSIER); const f = lis(new URL(`${d}/analyse.json`, dos)); assert.deepEqual(net(A.lisVente(f, d).erreurs), [], d);
    for (const o of f.offres) for (const i of [o.capture, o.bouteille].filter(Boolean)) { assert.match(i, A.FICHIER); assert.ok(existsSync(new URL(`${d}/${i}`, dos)), `${d}/${i}`); } }
});
