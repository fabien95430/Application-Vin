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
 // La dernière clayette et le fond ont une seule couche, donc une hauteur plus faible.
 assert.ok(libre.every(x=>x>0),libre.join());
 assert.ok(Math.max(...libre.slice(1,4))-Math.min(...libre.slice(1,4))<1e-8);
 assert.ok(Math.abs(libre[4]-libre[5])<=1);
 assert.ok(Math.max(...libre.slice(4))<Math.min(...libre.slice(0,4)));

});

test('11 colonnes fixes : six bouteilles centrées sur les colonnes impaires et cinq en quinconce',()=>{
 const t=C.tiges(M);assert.equal(t.length,12);
 const d=t[1]-t[0];for(let i=1;i<t.length;i++)assert.ok(Math.abs(t[i]-t[i-1]-d)<1e-8);
 for(let r=0;r<6;r++){
  const places=L.filter(e=>e.niveau===r),bas=places.filter(e=>e.etage===0),n=r<4?6:5;
  assert.equal(bas.length,n);
  const niveaux=r<4?[6,5,1]:[5];
  assert.deepEqual(net(M.rangs[r]),niveaux);
  for(let k=0;k<n;k++){const a=2*k+(n===5?1:0);assert.ok(Math.abs(bas[k].x-(t[a]+t[a+1])/2)<1e-8);}
  for(const e of places)if(e.etage)assert.ok(Math.abs(e.x-(L[e.appuis[0]].x+L[e.appuis[1]].x)/2)<1e-8);
 }
 // Vérification du maillage : 12 tiges longitudinales fines, sans compter les rails extérieurs.
 const g=C.volumes(M),bloc=g.blocs.clayette,ids=new Set(g.indices.slice(bloc[0],bloc[0]+bloc[1]));
 const x=new Set();
 for(const i of ids){const off=9*i;if(g.sommets[off+8]===6&&Math.abs(g.sommets[off+2]+5.5)<1e-6&&Math.abs(g.sommets[off+1]-396)<1e-6)x.add(g.sommets[off].toFixed(3));}
 assert.equal(x.size,24,'deux bords par tige');
});
test('les quatre grandes clayettes sont espacées pareil et les deux niveaux inférieurs sont plus compacts',()=>{
 const p=M.planches,grands=[p[1]-p[0],p[2]-p[1],p[3]-p[2]],bas=[p[4]-p[3],p[5]-p[4]];
 assert.ok(grands.every(x=>x===grands[0]));assert.ok(bas.every(x=>x<grands[0]));assert.ok(Math.abs(bas[0]-bas[1])<=1);
});
test('aucune bouteille ne disparaît : 4096 combinaisons de remplissage d’une grande clayette',()=>{
 for(let masque=0;masque<4096;masque++){
  const p=Array(NB).fill(null);for(let i=0;i<12;i++)if(masque&(1<<i))p[i]=pleine[i];
  const vus=C.disposition(M,p),attendus=p.flatMap((e,i)=>e?[i]:[]),dessines=net(vus.filter(i=>i>=0)).sort((a,b)=>a-b);
  assert.deepEqual(dessines,attendus);
  for(const e of L)if(vus[e.place]>=0)assert.ok(e.appuis.every(i=>vus[i]>=0));
  const objets=C.objets(M,p,C.cible(M,0));assert.equal(objets.filter(o=>o.type==='clayette').length,5);
  assert.equal(objets.filter(o=>o.place>=0).length,attendus.length);
 }
});
test('volumes de la pile supérieure : marge sous la lampe pour chaque forme pendant tout le coulissement',()=>{
 const g=C.volumes(M),plafond=M.marge[1]+M.plafond,formes=['bordeaux','bourgogne','champagne'];
 for(const forme of formes){
  const [a,n]=g.blocs[forme],ids=[...new Set(g.indices.slice(a,a+n))];
  for(const e of L.filter(x=>x.niveau===0))for(let dix=0;dix<=20;dix++){
   const h=Math.max(0,e.z-M.axe),ouv=dix/20;
   for(const i of ids){const y=g.sommets[i*9+1],z=g.sommets[i*9+2],f=M.recul/(M.recul+y-M.sortie*ouv);
    const py=M.marge[1]+M.planches[0]-h-M.oeil-(z+e.z-h-M.oeil)*f;
    assert.ok(py>plafond+10,'bouteille '+e.place+' '+forme+' ouverture '+ouv+' y='+py);
   }
  }
 }
});

test('porte rigide : mêmes coordonnées que la référence ouverte, charnière fixe',()=>{
 const P=C.PORTE,pt=(a,x,y,z=0)=>C.portePoint(a,x,y,z);
 for(let i=0;i<=100;i++){const p=pt(i/100,P.L,0);assert.ok(Math.abs(p[0]-502.2)<1e-8&&Math.abs(p[1]-49.2)<1e-8);}
 const b=pt(1,0,0),f=pt(1,0,0,P.ep);
 assert.ok(Math.abs(b[0]-546)<1e-7&&Math.abs(b[1]-8.4)<1e-7);
 assert.ok(Math.abs(f[0]-569.990155986)<1e-6);
 assert.equal(M.sortie,380);
 const x=F(M,0,315,0,0,1)[0]*.6;
 assert.ok(x>502.2&&x<546,'rebord passe devant le montant, sans dépasser le bout de la porte');
});
test('la porte ouvre avant la clayette, fermeture de clayette avant celle de porte',()=>{
 const a=C.mouvement(M,0);
 for(let t=0;t<=1700;t+=10){a.pas(t);const e=a.etat();if(e.porte<1)assert.ok(e.ouv.every(v=>v===0));}
 assert.equal(a.etat().porte,1);assert.equal(a.etat().ouv[0],1);
 a.bascule();let rentree=0,debutPorte=0;
 for(let t=1710;t<=4050;t+=10){a.pas(t);const e=a.etat();if(!rentree&&e.ouv.every(v=>v===0))rentree=t;if(!debutPorte&&e.porte<1)debutPorte=t;if(e.porte<1)assert.ok(e.ouv.every(v=>v===0));}
 assert.ok(rentree>=2610&&debutPorte>=rentree);
 assert.equal(a.etat().porte,0);assert.ok(!a.actif());
});
test('interruption et changement de clayette : jamais deux clayettes sorties, reprise sans saut',()=>{
 const a=C.mouvement(M,-1);a.pas(0);a.pas(400);const p=a.etat().porte;a.suspendre();a.pas(5000);assert.equal(a.etat().porte,p);
 a.choisir(1);for(let t=5010;t<7500;t+=10)a.pas(t);assert.equal(a.etat().ouv[1],1);
 a.choisir(2);for(let t=7500;t<9300;t+=10){a.pas(t);assert.ok(a.etat().ouv.filter(v=>v>0).length<=1);}
 assert.equal(a.etat().ouv[2],1);const snapshot=a.etat(),b=C.mouvement(M,2,snapshot);assert.deepEqual(net(b.etat()),net(snapshot));
});
test('réduction des animations : la pose finale et la capacité restent identiques; fond immobile',()=>{
 const a=C.mouvement(M,0,null,true);a.pas(0);assert.equal(a.etat().porte,1);assert.equal(a.etat().ouv[0],1);
 a.choisir(M.fixe);a.pas(10);assert.ok(a.etat().ouv.every(v=>v===0));assert.equal(a.etat().row,M.fixe);
 a.bascule();a.pas(20);assert.equal(a.etat().porte,0);
});
test('caisson fixe et quatre textures de porte mis en cache hors connexion',()=>{
 const sw=readFileSync(new URL('sw.js',racine),'utf8');
 for(const n of ['caisson-fixe','porte-face','porte-reflet','porte-interieur','porte-tranche']){const f='interface/img/cave3d/'+n+'.webp';assert.ok(existsSync(new URL(f,racine)),f);assert.ok(sw.includes("'"+f+"'"),f);}
});
test('toucher : la fiche ne s’ouvre que clayette sortie, jamais d’ajout sur une place libre',()=>{
 const pleine=Array(58).fill({couleur:'Rouge'}),vide=Array(58).fill(null),zero=[0,0,0,0,0,0],rien={place:-1,clayette:-1};
 for(const e of C.emplacements(M)){const r=e.niveau,fixe=r===M.fixe,p=F(M,r,e.x,M.capsule,e.z,0);
  assert.deepEqual(net(C.designe(M,r,-1,p[0],p[1],zero,pleine)),{place:fixe?e.place:-1,clayette:r});
  assert.deepEqual(net(C.designe(M,r,-1,p[0],p[1],zero,vide)),{place:-1,clayette:r});
  if(fixe)continue;
  for(const o of [.5,1]){const ouv=zero.map((_,i)=>i===r?o:0),q=F(M,r,e.x,M.capsule,e.z,o),d=net(C.designe(M,r,r,q[0],q[1],ouv,pleine));
   assert.deepEqual(d,o===1?{place:e.place,clayette:r}:rien);}}
 for(const r of [0,1,2,3,4]){const ouv=zero.map((_,i)=>i===r?1:0);
  for(const [ouvert,o] of [[-1,zero],[r,ouv]]){const p=F(M,r,0,0,-M.planche[1]/2,o[r]);assert.deepEqual(net(C.designe(M,r,ouvert,p[0],p[1],o,pleine)),{place:-1,clayette:r});}
  // Juste sous la planche : toujours cette clayette, si aucune bouteille n'est là.
  const q=F(M,r,0,0,-M.planche[1],0);assert.equal(C.designe(M,r+1,-1,q[0],q[1]+15,zero,vide).clayette,r);}
});
