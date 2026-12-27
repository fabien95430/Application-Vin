import {createRequire} from 'module';const {chromium}=createRequire('/opt/node-tools/')('playwright');
const L=[
['croquis','Clos du Croquis','Lalande-de-Pomerol','2019','#f3ecdc','#2b1a14','#8a6a2f','c'],
['ebauche','Château l’Ébauche','Haut-Médoc','2020','#f7f3ea','#1f1a17','#7a1f2c','m'],
['maquette','Château Maquette','Montagne-Saint-Émilion','2020','#efe5d0','#4a1020','#a37f3c','a'],
['esquisse','Domaine de l’Esquisse','Côtes-du-Rhône Villages','2021','#5a1626','#f1e3c6','#caa45a','l'],
['epures','Les Épures','Pic Saint-Loup','2022','#fbfaf6','#1a1a1a','#1a1a1a','n'],
['canevas','Château Canevas','Saint-Émilion Grand Cru','2018','#ece0c8','#27211d','#8d6b2a','m'],
['trait','Blanc de Trait','Entre-deux-Mers','2023','#f8f6ee','#33402c','#8c9a5b','n'],
['vierge','','','','#f3ede0','#2b1a14','#b0935a','v'],
['type','','','','#efe5d0','#4a1020','#a37f3c','a']];
const art={
c:c=>`<svg viewBox="0 0 200 90" width="430"><g fill="none" stroke="${c}" stroke-width="1.6"><path d="M20 78h160M34 78V48h36v30M130 78V48h36v30M70 78V38h60v40M66 38l34-18 34 18M34 48l18-13 18 13M130 48l18-13 18 13M94 78V60h12v18M42 57h6v8h-6zM56 57h6v8h-6zM138 57h6v8h-6zM152 57h6v8h-6zM78 46h7v9h-7zM97 46h7v9h-7zM115 46h7v9h-7z"/><path d="M8 84c30-5 60-5 92 0s62 5 92 0" /></g></svg>`,
m:c=>`<svg viewBox="0 0 200 90" width="450"><g fill="none" stroke="${c}" stroke-width="1.4"><path d="M10 80h180M30 80V34l10-16 10 16v46M150 80V34l10-16 10 16v46M50 80V44h100v36M46 44h108M56 44l8-10h72l8 10M92 80V62a8 8 0 0116 0v18"/>${[60,74,118,132].map(x=>`<path d="M${x} 52h8v11h-8z"/>`).join('')}<path d="M37 42h6v9h-6zM157 42h6v9h-6zM37 60h6v9h-6zM157 60h6v9h-6z"/></g></svg>`,
a:c=>`<svg viewBox="0 0 120 90" width="260"><g fill="none" stroke="${c}" stroke-width="1.6"><path d="M60 6l34 9v30c0 20-16 32-34 40C42 77 26 65 26 45V15z"/><path d="M60 14l26 7v24c0 15-12 25-26 32-14-7-26-17-26-32V21z"/></g><g fill="${c}">${[[60,60],[54,51],[66,51],[48,42],[60,42],[72,42],[54,33],[66,33]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="5"/>`).join('')}</g></svg>`,
l:c=>`<svg viewBox="0 0 200 60" width="470"><g fill="none" stroke="${c}" stroke-width="1.5">${[0,1,2,3,4,5,6].map(i=>`<path d="M0 ${20+i*6}C50 ${2+i*7} 90 ${36+i*4} 130 ${18+i*6}S180 ${10+i*7} 200 ${18+i*6}"/>`).join('')}</g></svg>`,
n:c=>`<svg viewBox="0 0 200 60" width="430"><path d="M10 48C50 48 62 10 100 10s50 38 90 38" fill="none" stroke="${c}" stroke-width="2"/></svg>`,v:()=>''};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
const p=await b.newPage({viewport:{width:760,height:900}});
for(const [id,n,a,y,bg,ink,ac,k] of L){
await p.setContent(`<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..700&display=block" rel="stylesheet"><style>*{margin:0;box-sizing:border-box}body{width:760px;height:900px;background:${bg};color:${ink};font-family:'Bodoni Moda',serif;text-align:center}
.f{position:absolute;inset:26px;border:${k=='n'?0:3}px solid ${ac};${k=='n'?'':`outline:1px solid ${ac};outline-offset:-12px`};display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:44px 34px}
h1{font-size:${n.length>17?80:92}px;line-height:1.02;font-weight:500}p{font-size:40px;line-height:1.15}b{font-size:66px;font-weight:500;color:${ac}}</style><div class=f${id==='type'?' style="justify-content:flex-start"':''}>${art[k](ac)}<h1>${n}</h1><b>${y}</b><p>${a}</p></div>`);
await p.waitForLoadState('networkidle');await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:`lab/${id}.png`});}
await b.close();
