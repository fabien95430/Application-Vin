import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { racine } from './charge.mjs';
const lis = f => readFileSync(new URL(f, racine), 'utf8');

test('tous les fichiers utiles sont disponibles hors connexion', () => {
  const sw = lis('sw.js'), hors = new Set(['sw.js', 'index.html', 'icones/ouverture-1206x2622.png']);
  for (const f of readdirSync(racine, { recursive: true, withFileTypes: true }).filter(d => d.isFile()).map(d => `${d.parentPath}/${d.name}`.slice(racine.pathname.length).replace(/^\//, '')))
    if (!hors.has(f)) assert.ok(sw.includes(`'${f}'`), `${f} manque dans app/sw.js`);
  for (const [, f] of sw.matchAll(/^\s*'([^']+\.(?:webp|png|bin))'/gm)) assert.ok(existsSync(new URL(f, racine)), `${f} n'existe pas`);
});
test('la page ne charge que des fichiers présents', () => {
  for (const [, f] of lis('index.html').matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)) assert.ok(existsSync(new URL(f, racine)), f);
  for (const i of JSON.parse(lis('manifest.webmanifest')).icons) assert.ok(existsSync(new URL(i.src, racine)), i.src);
});
