import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { racine } from './charge.mjs';

test("les images de l'ouverture sont complètes et dans l'ordre attendu", () => {
  const b = readFileSync(new URL('interface/img/ouverture/images.bin', racine)), code = readFileSync(new URL('interface/lancement.js', racine), 'utf8');
  const [, coulee, ronds] = code.match(/NC = (\d+), NR = (\d+)/).map(Number), n = b.readUInt32LE(0); assert.equal(n, coulee + ronds);
  let o = 4 + 4 * n; for (let i = 0; i < n; i++) { const t = b.readUInt32LE(4 + 4 * i); assert.equal(b.toString('latin1', o, o + 4) + b.toString('latin1', o + 8, o + 12), 'RIFFWEBP', `image ${i + 1}`); assert.equal(b.readUInt32LE(o + 4) + 8, t, `taille de l'image ${i + 1}`); o += t; }
  assert.equal(o, b.length);
});
