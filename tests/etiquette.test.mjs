import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { charge, net, racine } from './charge.mjs';
import { traite } from '../supabase/functions/lire-etiquette/index.ts';
const { ETIQUETTE: T } = charge('donnees/etiquette.js');
const CODE = 'un code assez long, é&%', env = c => n => ({ MACAVE_CODE: c, MACAVE_OPENAI_KEY: 'cle-test' })[n];
const PHOTO = 'data:image/jpeg;base64,/9j/AAAA', FICHE = { nom: 'Château Test', millesime: 2020, appellation: 'Pauillac', couleur: 'Rouge', region: 'Bordeaux' };
const demande = (corps = { photo: PHOTO }, code = CODE) => new Request('https://exemple.invalid', { method: 'POST', headers: { 'x-code': encodeURIComponent(code) }, body: JSON.stringify(corps) });
const message = t => ({ type: 'message', content: [{ type: 'output_text', text: t }] });
const openai = (...textes) => async () => Response.json({ output: textes.map(message) });
const jamais = async () => { throw new Error('OpenAI ne doit pas être appelé'); };

test('la fonction rend la fiche lue, sans conserver la photo', async () => {
  let envoi; const r = await traite(demande(), env(CODE), async (u, o) => { envoi = [u, o]; return openai(JSON.stringify(FICHE))(); });
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), FICHE);
  const corps = JSON.parse(envoi[1].body); assert.equal(corps.store, false); assert.equal(corps.input[1].content[0].image_url, PHOTO);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://fabien95430.github.io');
});
test('sans le bon code, rien n’est envoyé à OpenAI', async () => {
  for (const c of ['', 'faux', CODE + 'x']) assert.equal((await traite(demande(undefined, c), env(CODE), jamais)).status, 401);
  for (const c of [undefined, '', 'court']) assert.equal((await traite(demande(undefined, c || ''), env(c), jamais)).status, 503, 'un code absent ou trop court bloque tout');
});
test('une demande qui n’est pas une photo est refusée', async () => {
  for (const p of [undefined, 3, 'https://exemple.invalid/a.jpg', 'data:text/html;base64,AAAA']) assert.equal((await traite(demande({ photo: p }), env(CODE), jamais)).status, 400);
  assert.equal((await traite(demande({ photo: PHOTO + 'A'.repeat(3e6) }), env(CODE), jamais)).status, 413);
});
test('un message en trop ou une valeur inattendue ne casse pas la lecture', async () => {
  const lu = async (...t) => (await traite(demande(), env(CODE), openai(...t))).json();
  assert.deepEqual(await lu(JSON.stringify(FICHE), 'notes libres', ''), FICHE);
  assert.deepEqual(await lu(JSON.stringify({ nom: ' ', millesime: 1755, appellation: null, couleur: 'Orange', region: 'Mars' })), { nom: null, millesime: null, appellation: null, couleur: null, region: null });
});
test('une panne d’OpenAI ne révèle rien', async t => {
  t.mock.method(console, 'error', () => {});
  for (const [s, e] of [[429, 'quota'], [500, 'lecture'], [401, 'lecture']]) { const r = await traite(demande(), env(CODE), async () => new Response('détail secret', { status: s })); assert.equal(r.status, 502); assert.deepEqual(await r.json(), { erreur: e }); }
  assert.equal((await traite(demande(), env(CODE), async () => { throw new Error('réseau'); })).status, 502);
});
test('l’application laisse vide ce qui n’a pas été lu', () => {
  assert.deepEqual(net(T.nettoie({ nom: 'A', millesime: '2020', couleur: '<b>', region: 'Mars' }, ['Loire'])), { nom: 'A', mil: null, app: '', couleur: '', region: '' });
  assert.deepEqual(net(T.nettoie(null, [])), { nom: '', mil: null, app: '', couleur: '', region: '' });
});
test('les régions de la fonction sont celles du formulaire', () => {
  const liste = f => readFileSync(new URL(f, racine), 'utf8').match(/const REGIONS = (\[.*?\]);/)[1];
  assert.equal(liste('../supabase/functions/lire-etiquette/index.ts'), liste('interface/interface.js'));
});
