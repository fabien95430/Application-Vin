import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {charge, net, racine} from './charge.mjs';

const {CAVEMODELE:M,CAVE3D:C}=charge('interface/cave-projection.js','interface/cave3d.js');
const pleine=Array.from({length:30},(_,i)=>({couleur:['Rouge','Blanc','Rosé','Effervescent'][i%4]}));
const F=C.projette;

test('la scène suit l’inventaire : cinq clayettes, aucune bouteille sur une place vide',()=>{
 const vide=C.objets(M,Array(30).fill(null),C.cible(-1));
 assert.equal(vide.length,5);assert.ok(vide.every(o=>o.type==='clayette'));
 const l=C.objets(M,pleine.map((s,i)=>i===7||i===20?null:s),C.cible(-1)).filter(o=>o.place>=0);
 assert.equal(l.length,28);assert.ok(!l.some(o=>o.place===7||o.place===20));
 assert.deepEqual(net(l.slice(0,4).map(o=>o.couleur)),['Rouge','Blanc','Rosé','Effervescent']);
});
test('une clayette et ses six bouteilles avancent d’un même décalage, les autres ne bougent pas',()=>{
 for(let r=0;r<5;r++)for(const o of [.25,.6,1]){
  const ouv=C.cible(-1);ouv[r]=o;
  for(const x of C.objets(M,pleine,ouv))assert.equal(x.avance,x.clayette===r?-M.sortie*o:-0);
 }
 assert.deepEqual(net(C.cible(3)),[0,0,0,1,0]);assert.deepEqual(net(C.cible(-1)),[0,0,0,0,0]);
});
test('la caméra est de face : la vue est symétrique et l’ouverture élargit la clayette sans la décaler',()=>{
 const c=M.marge[0]+M.centre;
 for(let r=0;r<5;r++)for(const o of [0,1]){const a=F(M,r,-315,0,0,o),b=F(M,r,315,0,0,o);assert.ok(Math.abs(a[0]+b[0]-2*c)<1e-9);assert.equal(a[1],b[1]);}
 const l=o=>F(M,1,315,0,0,o)[0]-F(M,1,-315,0,0,o)[0];
 assert.ok(l(1)/l(0)>1.03&&l(1)/l(0)<1.18);
});
test('à angle fixe, c’est la sortie qui découvre le fond des bouteilles, caché par la clayette du dessus',()=>{
 for(let r=1;r<5;r++){
  const fond=o=>F(M,r,0,M.capsule+M.longueur,M.axe+M.rayon,o)[1],dessus=F(M,r-1,0,0,-M.planche[1],0)[1];
  assert.ok(fond(0)<dessus,'rentrée, clayette '+(r+1));assert.ok(fond(1)>dessus+3,'sortie, clayette '+(r+1));
 }
});
test('sous une clayette ouverte, le bout des capsules reste visible',()=>{
 for(let r=1;r<5;r++)assert.ok(F(M,r-1,0,0,-M.planche[1],1)[1]<F(M,r,0,M.capsule,M.axe+27,0)[1],'clayette '+(r+1));
});
test('une bouteille a de vraies proportions : environ quatre fois plus longue que large',()=>{
 const p=M.longueur/(2*M.rayon);assert.ok(p>3.8&&p<4.3,String(p));
});
test('les bouteilles gardent leur forme : peu de fuite vers le fond et presque pas d’inclinaison sur les côtés',()=>{
 for(const o of [0,1]){
  const devant=F(M,2,C.abscisse(M,5),M.capsule,M.axe,o),fond=F(M,2,C.abscisse(M,5),M.capsule+M.longueur,M.axe,o);
  assert.ok(fond[2]/devant[2]>.87,'fuite');assert.ok(devant[0]-fond[0]<.25*M.pas,'inclinaison');
 }
});
test('le verre reste visible entre l’étiquette et le fond, clayette rentrée ou ouverte',()=>{
 const haut=M.axe+M.rayon,bas=M.capsule+M.etiquette[1],fond=M.capsule+M.longueur;
 for(let r=0;r<5;r++)for(const o of [0,1]){
  const verre=F(M,r,0,bas,haut,o)[1]-F(M,r,0,fond,haut,o)[1],etiquette=F(M,r,0,M.capsule+M.etiquette[0],haut,o)[1]-F(M,r,0,bas,haut,o)[1];
  assert.ok(verre>.45*etiquette,'clayette '+(r+1));
 }
});
test('toucher une bouteille ouverte la désigne de la capsule au fond, la planche non',()=>{
 for(let r=0;r<5;r++){
  for(let k=0;k<6;k++)for(const y of [M.capsule,M.capsule+M.longueur*.4,M.capsule+M.longueur*.95]){const p=F(M,r,C.abscisse(M,k),y,M.axe,1);assert.equal(C.placeTouchee(M,r,p[0],p[1],1),r*6+k);}
  const p=F(M,r,0,0,-M.planche[1]/2,1);assert.equal(C.placeTouchee(M,r,p[0],p[1],1),-1);
 }
});
test('les volumes sont complets et leurs normales unitaires',()=>{
 const g=C.volumes(M);assert.deepEqual(net(Object.keys(g.blocs)),['clayette','bordeaux','bourgogne','champagne']);
 assert.ok(g.indices.every(i=>i<g.sommets.length/9));
 for(let i=0;i<g.sommets.length;i+=9)assert.ok(Math.abs(Math.hypot(g.sommets[i+3],g.sommets[i+4],g.sommets[i+5])-1)<1e-4);
});
test('les images de la cave existent et sont disponibles hors connexion',()=>{
 const sw=readFileSync(new URL('sw.js',racine),'utf8');
 for(const f of ['cave3d/cabinet','cave3d/matieres','type-rouge','type-blanc','type-rose','type-effervescent']){const p='interface/img/'+f+'.webp';assert.ok(existsSync(new URL(p,racine)),p);assert.ok(sw.includes("'"+p+"'"),p);}
});
