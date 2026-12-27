import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {charge, net, racine} from './charge.mjs';
const {CAVEMODELE:M,CAVE3D:C}=charge('interface/cave-projection.js','interface/cave3d.js');
const slots=Array.from({length:30},(_,i)=>({couleur:['Rouge','Blanc','Rosé','Effervescent'][i%4]}));
test('cinq clayettes et 30 emplacements, sans créer de bouteilles',()=>{
 assert.equal(M.rows.length,5);assert.equal(M.slots.length,6);
 const empty=C.layers(M,Array(30).fill(null),C.target(-1));
 assert.equal(empty.length,6);
 const list=C.layers(M,slots,C.target(-1));
 assert.equal(list.length,36);
 assert.deepEqual(net(list.filter(l=>l.slot>=0).map(l=>l.slot)),Array.from({length:30},(_,i)=>i));
 assert.deepEqual(net(list.filter(l=>l.slot>=0).slice(0,4).map(l=>l.name)),['rouge','blanc','rose','effervescent']);
});
test('chaque clayette coulisse indépendamment avec ses six bouteilles et se referme',()=>{
 const closed=C.layers(M,slots,C.target(-1));
 for(let row=0;row<5;row++){
  const opened=C.layers(M,slots,C.target(row));
  assert.equal(opened.length,closed.length);
  for(let i=0;i<opened.length;i++){
   const shift=opened[i].shift.map((v,k)=>v-closed[i].shift[k]);
   for(let k=0;k<3;k++)assert.ok(Math.abs(shift[k]-(opened[i].row===row?M.delta[k]:0))<1e-8);
  }
  assert.ok(Math.abs(C.shelfPoint(M,row,1)[0]-C.shelfPoint(M,row,0)[0])<0.05);
  const a=closed.find(l=>l.name==='clayette'&&l.row===row),b=opened.find(l=>l.name==='clayette'&&l.row===row);assert.ok(C.rect(M,b)[2]>C.rect(M,a)[2]);
  assert.ok(Math.abs(C.shelfPoint(M,row,1)[1]-C.shelfPoint(M,row,0)[1])<.05);
 }
 assert.deepEqual(net(C.target(-1)),[0,0,0,0,0]);
});
test('le filtre atténue les bouteilles sans changer leur place',()=>{
 const visible=C.layers(M,slots,C.target(2));
 const filtered=C.layers(M,slots.map((s,i)=>({...s,actif:i!==14})),C.target(2));
 const a=visible.find(l=>l.slot===14),b=filtered.find(l=>l.slot===14);
 assert.deepEqual(net(a.shift),net(b.shift));assert.ok(b.brightness<a.brightness);
});
test('la profondeur place un objet devant même lorsque le fond est dessiné ensuite',()=>{
 const pixel=(r,g,b,z)=>({color:[r,g,b,255],depth:[z,0,0,255]});
 const meta={width:1,height:1,depthRange:[0,1],assets:{front:{x:0,y:0,w:1,h:1},back:{x:0,y:0,w:1,h:1}}};
 const images={front:pixel(240,10,5,50),back:pixel(0,10,240,200)};
 const render=names=>Array.from(C.rgbaDepthCompositor(meta,images,1,1,names.map(name=>({name,shift:[0,0,0],brightness:1}))));
 assert.deepEqual(render(['back','front']),[240,10,5,255]);
 assert.deepEqual(render(['front','back']),[240,10,5,255]);
});
test('tous les rendus et cartes de profondeur existent et sont inscrits au cache hors ligne',()=>{
 const sw=readFileSync(new URL('sw.js',racine),'utf8');
 for(const n of Object.keys(M.assets))for(const f of [n+'.webp',n+'-z.png']){
  const path='interface/img/cave3d/'+f;assert.ok(existsSync(new URL(path,racine)),path);assert.ok(sw.includes("'"+path+"'"),path);
 }
 for(const n of ['rouge','blanc','rose','effervescent']){
  const path='interface/img/cave3d/debout-'+n+'.webp';assert.ok(existsSync(new URL(path,racine)));assert.ok(sw.includes("'"+path+"'"));
 }
});

test('la vue reste de face et la résolution du meuble est adaptée au mobile',()=>{
 assert.equal(M.width,1250);assert.equal(M.height,1700);assert.ok(Math.abs(M.delta[0])<.05);assert.ok(Math.abs(M.delta[1])<.05);assert.equal(M.cameraFront,true);
 assert.deepEqual(net(M.dimensionsM),[.55,.565,1.277]);
 const b=M.cabinetBounds;assert.ok(Math.abs((b[1][1]-b[0][1])/(b[1][0]-b[0][0])-1.277/.55)<.0001);
 assert.ok(C.expansion(M,1)>1.1);assert.equal(C.expansion(M,0),1);
});

test('toucher une bouteille la désigne, toucher la planche ne désigne aucune place',()=>{
 for(let r=0;r<5;r++){
  for(let k=0;k<6;k++){const p=C.slotPoint(M,r,k,1);assert.equal(C.slotAt(M,r,p[0],p[1],1),r*6+k);}
  const planche=C.shelfPoint(M,r,1);assert.equal(C.slotAt(M,r,planche[0],planche[1],1),-1);
 }
});
