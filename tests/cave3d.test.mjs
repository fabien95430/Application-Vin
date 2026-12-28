import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {charge, net, racine} from './charge.mjs';

const {CAVEMODELE:M,CAVE3D:C}=charge('interface/cave-projection.js','interface/cave3d.js');
const NB=M.rangs.flat().reduce((a,b)=>a+b),TIROIRS=[0,1,2,3,4];
const pleine=Array.from({length:NB},(_,i)=>({couleur:['Rouge','Blanc','Rosé','Effervescent'][i%4]}));
const F=C.projette,L=C.emplacements(M);
const {SAUVEGARDE:S}=charge('donnees/reglages.js','donnees/sauvegarde.js');

test('le dessin et la sauvegarde comptent les mêmes places : 12 sur quatre clayettes, 5 et 5',()=>{
 assert.deepEqual(net(M.rangs.map(r=>r.reduce((a,b)=>a+b))),net(S.NIVEAUX));assert.deepEqual(net(S.NIVEAUX),[12,12,12,12,5,5]);
 L.forEach((e,i)=>{assert.equal(e.place,i);assert.equal(e.niveau,S.place(i).niveau);});
});
test('la scène suit l’inventaire : cinq clayettes, aucune bouteille en trop',()=>{
 const vide=C.objets(M,Array(NB).fill(null),C.cible(M,-1));
 assert.equal(vide.length,5);assert.ok(vide.every(o=>o.type==='clayette'));
 const l=C.objets(M,pleine.map((s,i)=>i===7||i===20?null:s),C.cible(M,-1)).filter(o=>o.place>=0);
 assert.equal(l.length,NB-2);assert.equal(new Set(l.map(o=>o.place)).size,NB-2);assert.ok(!l.some(o=>o.place===7||o.place===20));
});
test('les bouteilles empilées se touchent sans se traverser',()=>{
 for(const e of L)for(const i of e.appuis){const d=Math.hypot(e.x-L[i].x,e.z-L[i].z);assert.ok(d>=2*M.rayon-.5&&d<2*M.rayon+2,String(d));assert.equal(L[i].niveau,e.niveau);}
 for(const e of L)assert.ok(Math.abs(e.x)+M.rayon<M.planche[0]/2);
});
test('une bouteille sans appui descend dans la pile, aucune ne flotte ni ne disparaît',()=>{
 for(const trous of [[0],[2,6],[0,1,2,3,4],[5,6,7,8],[1,2,7,10]]){
  const p=pleine.map((s,i)=>trous.includes(i)?null:s),vu=C.disposition(M,p);
  assert.deepEqual(net(vu.filter(i=>i>=0)).sort((a,b)=>a-b),p.map((s,i)=>s?i:-1).filter(i=>i>=0));
  for(const e of L)if(vu[e.place]>=0)assert.ok(e.appuis.every(i=>vu[i]>=0));
 }
});
test('une clayette et sa pile avancent d’un même décalage, le bas du meuble ne bouge pas',()=>{
 for(let r=0;r<6;r++)for(const o of [.25,.6,1]){
  const ouv=C.cible(M,-1);ouv[r]=o;
  for(const x of C.objets(M,pleine,ouv))assert.equal(x.avance,x.clayette===r&&r!==M.fixe?-M.sortie*o:-0);
 }
});
test('la caméra est de face : la vue est symétrique et l’ouverture élargit la clayette sans la décaler',()=>{
 const c=M.marge[0]+M.centre;
 for(const r of TIROIRS)for(const o of [0,1]){const a=F(M,r,-315,0,0,o),b=F(M,r,315,0,0,o);assert.ok(Math.abs(a[0]+b[0]-2*c)<1e-9);assert.equal(a[1],b[1]);}
 const l=o=>F(M,1,315,0,0,o)[0]-F(M,1,-315,0,0,o)[0];
 assert.ok(l(1)/l(0)>1.03&&l(1)/l(0)<1.18);
});
test('clayettes fermées, toutes les capsules se voient sous la clayette du dessus',()=>{
 for(const e of L){const haut=e.niveau?M.marge[1]+M.planches[e.niveau-1]+M.planche[1]:M.marge[1]+M.plafond;
  assert.ok(F(M,e.niveau,e.x,M.capsule,e.z+24)[1]>haut,'place '+e.place);}
});
test('une bouteille a de vraies proportions : environ quatre fois plus longue que large',()=>{
 const p=M.longueur/(2*M.rayon);assert.ok(p>3.8&&p<4.3,String(p));
});
test('toucher une bouteille ouverte la désigne, la planche non',()=>{
 for(const e of L){const p=F(M,e.niveau,e.x,M.capsule,e.z,1);assert.equal(C.placeTouchee(M,e.niveau,p[0],p[1],1,pleine),e.place);}
 for(const r of TIROIRS){const p=F(M,r,0,0,-M.planche[1]/2,1);assert.equal(C.placeTouchee(M,r,p[0],p[1],1,pleine),-1);}
});
test('toucher un creux désigne toujours une place libre de ce niveau',()=>{
 const p=pleine.map((s,i)=>i===0||i===2?null:s),vu=C.disposition(M,p);let n=0;
 for(const e of L)if(e.niveau===0&&vu[e.place]<0){const q=F(M,0,e.x,M.capsule+M.longueur*.8,e.z,1),i=C.placeTouchee(M,0,q[0],q[1],1,p);assert.ok([0,2].includes(i));n++;}
 assert.equal(n,2);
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
test('chaque pile passe sous la planche du dessus, et les quatre grandes clayettes ont la même hauteur',()=>{
 const p=M.planches,pile=r=>M.axe+(M.rangs[r].length-1)*M.etage+M.rayon;
 for(let r=0;r<p.length;r++){const dessous=r?p[r-1]+M.planche[1]:M.plafond;assert.ok(p[r]-pile(r)>=dessous,`niveau ${r+1}`);}
 assert.deepEqual([p[2]-p[1],p[3]-p[2]],[p[1]-p[0],p[1]-p[0]]);
});
test('une clayette ouverte avance sans que sa pile croise la planche du dessus',()=>{
 for(const e of L)if(e.niveau&&e.niveau!==M.fixe){const bas=F(M,e.niveau-1,0,0,-M.planche[1],0)[1];
  for(const t of [0,.25,.5,.75,1])assert.ok(F(M,e.niveau,e.x,M.capsule,e.z+M.rayon,t)[1]>bas,`place ${e.place+1}`);}
});
test('toutes les bouteilles rentrées ont la même taille et montrent la même longueur',()=>{
 const vus=L.map(e=>{const a=F(M,e.niveau,e.x,M.capsule,e.z,0),b=F(M,e.niveau,e.x,M.capsule+M.longueur,e.z,0);return [a[1]-b[1],a[2],b[2]].map(v=>v.toFixed(6)).join();});
 assert.equal(new Set(vus).size,1);
 const libre=M.planches.map((p,r)=>p-Math.max(...L.filter(e=>e.niveau===r).map(e=>e.z))-M.rayon-(r?M.planches[r-1]+M.planche[1]:M.plafond));
 assert.ok(Math.max(...libre)-Math.min(...libre)<=4,libre.join());
});
