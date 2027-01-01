// Cave LS117BLACK : clayettes et bouteilles en volume (WebGL 2) devant le meuble de l'image validée.
// Une clayette et ses bouteilles avancent ensemble, sans se déformer. Rien n'est envoyé hors du téléphone.
window.CAVE3D = (() => {
  const FORMES = { Rouge: 'bordeaux', Blanc: 'bourgogne', Rosé: 'bordeaux', Effervescent: 'champagne' };
  // Verre, lumière qui traverse le verre, capsule.
  const TEINTES = {
    Rouge: [[.022, .024, .014], [.38, .20, .045], [.50, .10, .14]],
    Blanc: [[.060, .074, .018], [.46, .46, .10], [.80, .60, .27]],
    Rosé: [[.30, .105, .075], [.74, .36, .25], [.80, .55, .40]],
    Effervescent: [[.014, .042, .022], [.16, .36, .12], [.80, .62, .30]]
  };
  const couleur = c => TEINTES[c] ? c : 'Rouge';
  const cible = (m, row) => m.planches.map((_, r) => r === row ? 1 : 0);
  // Onze intervalles fixes entre douze tiges fines ; les rails extérieurs sont distincts.
  const tiges = m => Array.from({ length: 12 }, (_, i) =>
    -m.planche[0] / 2 + m.retraitGrille + i * (m.planche[0] - 2 * m.retraitGrille) / 11);
  // Positions réelles au milieu des intervalles. Six dessous (colonnes impaires),
  // cinq en quinconce, puis une au-dessus de deux appuis centraux.
  // Les deux niveaux bas portent cinq bouteilles centrées (colonnes paires).
  const emplacements = m => {
    if (m.emplacements) return m.emplacements;
    const l = [], barres = tiges(m), centre = i => (barres[i] + barres[i + 1]) / 2;
    m.rangs.forEach((rangs, niveau) => {
      let sous = 0;
      rangs.forEach((n, etage) => {
        const debut = l.length;
        for (let k = 0; k < n; k++) {
          const support = etage === 2 ? 1 : k;
          const appuis = etage ? [sous + support, sous + support + 1] : [];
          const x = etage ? (l[appuis[0]].x + l[appuis[1]].x) / 2 : centre(2 * k + (n === 5 ? 1 : 0));
          l.push({ place: l.length, niveau, etage, x, z: m.axe + etage * m.etage, appuis });
        }
        sous = debut;
      });
    });
    return m.emplacements = l;
  };
  // Où chaque bouteille est montrée : sans appui, elle descend dans le creux, comme dans une vraie pile. L'inventaire ne change pas.
  function disposition(m, places) {
    const l = emplacements(m), vu = l.map(e => places[e.place] ? e.place : -1);
    for (let bouge = true; bouge;) { bouge = false; for (const e of l) if (vu[e.place] >= 0) { const creux = e.appuis.find(i => vu[i] < 0); if (creux !== undefined) { vu[creux] = vu[e.place]; vu[e.place] = -1; bouge = true; } } }
    return vu;
  }
  const avancee = (m, r, ouverture) => r === m.fixe ? 0 : m.sortie * ouverture;

  // Point de la clayette r (x vers la droite, y vers le fond, z vers le haut) vers l'image.
  // Une rangée empilée est la rangée du bas, simplement remontée : toutes les bouteilles gardent la même taille à l'écran.
  const montee = (m, z) => Math.max(0, z - m.axe);
  function projette(m, r, x, y, z, ouverture = 0) {
    const f = m.recul / (m.recul + y - avancee(m, r, ouverture)), h = montee(m, z);
    return [m.marge[0] + m.centre + x * f, m.marge[1] + m.planches[r] - m.oeil - (z - h - m.oeil) * f - h, f];
  }
  // Ce qui est dessiné : les clayettes et une bouteille par place occupée, au même décalage que sa clayette.
  function objets(m, places, ouvertures) {
    const l = [], lieux = emplacements(m), vu = disposition(m, places);
    m.planches.forEach((_, r) => {
      const avance = -avancee(m, r, ouvertures[r] || 0);
      if (r !== m.fixe) l.push({ type: 'clayette', clayette: r, place: -1, x: 0, z: 0, avance, eclat: 1 });
      for (const e of lieux) if (e.niveau === r && vu[e.place] >= 0) { const s = places[vu[e.place]], c = couleur(s.couleur); l.push({ type: FORMES[c], couleur: c, clayette: r, place: vu[e.place], x: e.x, z: e.z, avance, eclat: s.actif === false ? .3 : 1 }); }
    });
    return l;
  }
  // Place touchée sur un niveau ouvert : la bouteille visible sous le doigt, sinon la place libre ; -1 sur la planche ou à côté.
  function placeTouchee(m, r, px, py, ouverture = 1, places = []) {
    const vu = disposition(m, places), PAS = 24; let bouteille = -1, prof = Infinity, vide = -1, ecart = Infinity;
    for (const e of emplacements(m)) if (e.niveau === r) for (let i = 0; i <= PAS; i++) {
      const t = i / PAS, [x, y, f] = projette(m, r, e.x, m.capsule + m.longueur * t, e.z, ouverture), d = Math.hypot(px - x, py - y) / f, large = t < .28 ? .5 : 1;
      if (vu[e.place] >= 0) { if (d <= m.rayon * large && i < prof) { prof = i; bouteille = vu[e.place]; } }
      else if (d <= m.rayon && d < ecart) { ecart = d; vide = e.place; }
    }
    if (bouteille >= 0 || vide < 0) return bouteille;
    // Cette place est notée occupée si sa bouteille est descendue dans la pile : on prend alors la première place libre du niveau.
    return places[vide] ? emplacements(m).find(e => e.niveau === r && !places[e.place])?.place ?? -1 : vide;
  }

  // Ce que le doigt désigne dans la zone de la clayette r. Une bouteille ne répond que si sa clayette est entièrement sortie
  // (le bas du meuble, fixe, répond toujours) ; sinon le toucher compte pour la clayette. Une place vide aussi.
  // « ouvert » est la clayette sortie (-1 sinon). Un peu d'espace sous chaque planche lui appartient, pour la toucher facilement.
  function designe(m, r, ouvert, px, py, ouv, places) {
    const rien = { place: -1, clayette: -1 }, dedans = n => px >= projette(m, n, -m.planche[0] / 2, 0, 0, ouv[n])[0] && px <= projette(m, n, m.planche[0] / 2, 0, 0, ouv[n])[0];
    if (r < 0 || !dedans(r)) return rien;
    const planche = r === m.fixe ? Infinity : projette(m, r, 0, 0, 0, ouv[r])[1] - 4, i = py < planche ? placeTouchee(m, r, px, py, ouv[r], places) : -1;
    if (i >= 0 && places[i]) return r === m.fixe || r === ouvert && ouv[r] === 1 ? { place: i, clayette: r } : r === ouvert ? rien : { place: -1, clayette: r };
    if (r && r !== ouvert && py < projette(m, r - 1, 0, 0, -m.planche[1], ouv[r - 1])[1] + 34) return { place: -1, clayette: r - 1 };
    return { place: -1, clayette: r };
  }

  /* Volumes. Sommet : position, normale, texture, matière. */
  const VERRE = 0, CAPSULE = 1, SCEAU = 2, PAPIER = 3, BOIS = 4, NOIR = 5, METAL = 6;
  function maillage() {
    const v = [], idx = []; let n = 0;
    const sommet = (p, q, t, m) => { v.push(...p, ...q, ...t, m); return n++; };
    // Surface de révolution autour de l'axe de la bouteille ; un angle vif garde deux normales.
    const tour = (profil, matiere, a0 = -Math.PI, a1 = Math.PI, seg = 48, papier = false) => {
      const nor = profil.slice(1).map((p, i) => { const dy = p[0] - profil[i][0], dr = p[1] - profil[i][1], l = Math.hypot(dy, dr) || 1; return [-dr / l, dy / l]; });
      for (let i = 0; i < nor.length; i++) {
        const lisse = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < .86) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
        const na = lisse(nor[i], nor[i - 1]), nb = lisse(nor[i], nor[i + 1]), base = n;
        for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, s = Math.sin(a), c = Math.cos(a);
          [[profil[i], na, i], [profil[i + 1], nb, i + 1]].forEach(([p, q, e]) => sommet([p[1] * s, p[0], p[1] * c], [q[1] * s, q[0], q[1] * c], papier ? [j / seg, 1 - e / (profil.length - 1)] : [0, 0], matiere)); }
        for (let j = 0; j < seg; j++) { const a = base + j * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      }
    };
    const quad = (pts, q, t, m) => { const b = n; pts.forEach((p, i) => sommet(p, q, t[i], m)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const boite = (x0, x1, y0, y1, z0, z1, m, uv = false) => {
      const t = uv ? [[0, 1], [1, 1], [1, 0], [0, 0]] : [[0, 0], [0, 0], [0, 0], [0, 0]], h = uv ? [[0, .22], [1, .22], [1, .02], [0, .02]] : t;
      quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], t, m);
      quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], h, m);
      quad([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], [-1, 0, 0], t, m);
      quad([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], t, m);
    };
    const disque = (y, r, z) => { const b = n; sommet([0, y, z], [0, -1, 0], [.5, .5], SCEAU); for (let j = 0; j <= 48; j++) { const a = j / 48 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); sommet([r * s, y, z + r * c], [0, -1, 0], [.5 + s * .5, .5 - c * .5], SCEAU); if (j) idx.push(b, b + j, b + j + 1); } };
    return { v, idx, tour, boite, disque, fin: () => idx.length };
  }
  // Profils tracés pour une bouteille de 450, étirés à la longueur du modèle.
  const TRACE = 450;
  const CORPS = {
    bordeaux: { capsule: [[0, 17], [1.5, 19], [4, 20], [13, 20], [13.6, 18.8], [84, 18.8], [85, 17]], verre: [[84, 17.2], [122, 17.6], [129, 19], [135, 22], [140, 26.4], [145, 32], [150, 37.6], [156, 42.4], [163, 45.8], [172, 47.6], [182, 48], [431, 48], [441, 46.5], [447, 42], [450, 34], [450, 0]] },
    bourgogne: { capsule: [[0, 17], [1.5, 19], [4, 20], [13, 20], [13.6, 18.8], [78, 18.8], [79, 17]], verre: [[78, 17.2], [96, 18.4], [114, 21.4], [132, 26], [150, 31.6], [168, 37.2], [186, 42], [204, 45.6], [222, 47.6], [234, 48], [431, 48], [441, 46.5], [447, 42], [450, 34], [450, 0]] },
    champagne: { capsule: [[0, 16], [2, 19.5], [7, 21.5], [15, 22], [22, 20.5], [26, 18.5], [30, 20.5], [36, 22], [42, 21.5], [46, 19.5], [76, 20], [96, 21.6], [112, 24], [113, 22.8]], verre: [[111, 23], [128, 26.6], [146, 31.2], [162, 36], [180, 41], [198, 45.2], [214, 47.4], [226, 48], [431, 48], [441, 46.5], [447, 42], [450, 34], [450, 0]] }
  };
  function volumes(m) {
    const g = maillage(), t = {}, bloc = (nom, f) => { const a = g.fin(); f(); t[nom] = [a, g.fin() - a]; };
    const [L, H, E] = m.planche, avec = (p, f) => p.map(([s, r]) => [s * m.longueur / TRACE + m.capsule, r * ech + (f || 0)]), ech = m.rayon / 51;
    bloc('clayette', () => {
      g.boite(-L / 2, L / 2, 0, E, -H, 0, BOIS, true);
      g.boite(-L / 2 + 8, L / 2 - 8, E, 400, -14, -9, NOIR);
      for (const x of tiges(m)) { g.boite(x - 1.6, x + 1.6, E, 396, -9, -5.5, METAL); }
      for (const s of [-1, 1]) { const x = s * (L / 2 - 2); g.boite(x - 3, x + 3, 6, 398, -12, 14, METAL); g.boite(x - 4.5, x + 4.5, 4, 26, -16, 26, METAL); }
    });
    for (const [nom, c] of Object.entries(CORPS)) bloc(nom, () => {
      g.tour(avec(c.verre.map(([s, r]) => [s, r + 3 * Math.max(0, (r - 34) / 14)])), VERRE); g.tour(avec(c.capsule), CAPSULE); g.disque(m.capsule, c.capsule[0][1] * ech, 0);
      const [a, b] = m.etiquette, p = []; for (let i = 0; i <= 6; i++) p.push([(a + (b - a) * i / 6) * TRACE / m.longueur, 51.5]);
      g.tour(avec(p), PAPIER, -1.5, 1.5, 40, true);
    });
    return { sommets: new Float32Array(g.v), indices: new Uint32Array(g.idx), blocs: t };
  }

  const SOMMET = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 t;layout(location=3) in float m;
  uniform vec4 ecran,cam;uniform vec3 decal;uniform float haut;out vec3 P,Nn;out vec2 T;flat out float M;
  void main(){vec3 q=p+decal;P=q;Nn=n;T=t;M=m;float w=cam.x+q.y,f=cam.x/w;
    vec2 s=vec2(ecran.z+q.x*f,haut-cam.y-(q.z-cam.y)*f)/ecran.xy;float a=cam.z,b=cam.w;
    gl_Position=vec4((s.x*2.-1.)*w,(1.-s.y*2.)*w,((b+a)*w-2.*a*b)/(b-a),w);}`;
  const PIXEL = `#version 300 es
  precision highp float;in vec3 P,Nn;in vec2 T;flat in float M;uniform vec4 cam;uniform vec3 decal,verre,lueur,capsule;uniform vec4 zone;uniform float eclat,ombre,led;
  uniform sampler2D matieres,etiquettes;out vec4 sortie;
  float boite(vec3 r,vec3 d,vec3 u,vec2 t,float b){vec3 v=normalize(cross(d,u));u=cross(v,d);float z=dot(r,d);if(z<.05)return 0.;vec2 q=abs(vec2(dot(r,v),dot(r,u))/z)-t;return (1.-smoothstep(-b,b,q.x))*(1.-smoothstep(-b,b,q.y));}
  vec3 studio(vec3 r){vec3 c=mix(vec3(.02,.018,.016),vec3(.20,.17,.135),smoothstep(-.3,1.,r.z));
    c+=vec3(1.,.95,.87)*1.05*boite(r,normalize(vec3(-.62,-.52,.70)),vec3(0,0,1),vec2(.20,.34),.05);
    c+=vec3(1.,.95,.87)*.72*boite(r,normalize(vec3(.66,-.48,.66)),vec3(0,0,1),vec2(.13,.32),.05);
    c+=vec3(1.,.66,.30)*.55*boite(r,normalize(vec3(0.,.25,1.)),vec3(0,1,0),vec2(.75,.10),.10);return c;}
  float bande(float a,float c,float l,float b){return 1.-smoothstep(l-b,l+b,abs(a-c));}
  // Reflets du studio sur un corps rond : deux longues bandes, à peine élargies sur l'épaule.
  float reflets(vec3 N,float y){float a=atan(N.x,max(N.z,.001)),e=smoothstep(.10,.34,-N.y)*(1.-smoothstep(.50,.72,-N.y)),v=smoothstep(-.2,.2,N.z);
    return v*(.26*bande(a,-.60,.055,.05)+.15*bande(a,.66,.035,.04)+e*(.24*bande(a,-.60,.09,.08)+.14*bande(a,.64,.06,.07)));}
  void main(){vec3 N=normalize(Nn),V=normalize(vec3(0.,-cam.x,cam.y)-P);float q=dot(N,V);if(q<0.)N=M<3.5?normalize(N-V*q):-N;float nv=max(dot(N,V),0.);vec3 R=reflect(-V,N),L=normalize(vec3(-.25,-.55,.8));
    float jour=max(dot(N,L),0.),dessous=mix(.42,1.,smoothstep(-.75,.45,N.z));vec3 c;
    if(M<.5){float F=pow(1.-nv,3.),tr=smoothstep(.15,1.,1.-abs(N.x))*smoothstep(-.25,.75,N.z);c=verre*(.35+.65*jour)+lueur*(.34*F+.17*tr*(1.-tr)*2.+.42*smoothstep(.30,.62,abs(N.x))*(1.-smoothstep(.72,.97,abs(N.x)))*smoothstep(-.35,.45,N.z));c*=mix(.5,1.,smoothstep(0.,.75,nv));
      c+=vec3(1.,.96,.90)*reflets(N,P.y)+vec3(1.,.72,.42)*.10*pow(max(N.z,0.),24.)+studio(R)*F*.25;
      // Liseré de lumière sur le bord du verre : la silhouette se détache des voisines et du fond noir.
      c+=(vec3(.60,.52,.42)*.30+lueur*.35)*smoothstep(.60,.96,1.-nv)*smoothstep(-.55,.35,N.z);
      // Du bas de l'étiquette au fond : le verre s'éclaire, et l'arrondi du talon se détache du meuble noir.
      float t=P.y-decal.y,h=smoothstep(-.1,.7,N.z);c+=h*smoothstep(238.,253.,t)*(lueur*.30+verre*.12)+h*(lueur*.30+vec3(.22,.18,.12))*smoothstep(289.,301.,t);}
    else if(M<2.5){vec3 b=capsule;if(M>1.5){vec4 s=texture(matieres,vec2(T.x*.125,(56.+T.y*128.)/192.));b=mix(b*(.62+.42*s.g*2.),mix(vec3(.93,.70,.36),b*.42,step(.52,capsule.g)),s.r*.92);}
      float e=pow(max(dot(R,L),0.),14.);c=b*(.40+.78*jour)+mix(vec3(1.),b,.55)*(e*.40+studio(R)*.30);c+=mix(vec3(1.),b,.4)*reflets(N,P.y)*.9;if(M>1.5)c=b*1.02+vec3(.05,.035,.02);}
    else if(M<3.5){vec4 s=texture(etiquettes,zone.xy+T*zone.zw);c=s.rgb*(.66+.40*jour)*vec3(1.,.97,.91)*mix(.62,1.,smoothstep(.05,.75,N.z));c+=reflets(N,P.y)*.10;}
    else if(M<4.5){vec4 s=texture(matieres,vec2(.004+T.x*.992,(1.+T.y*46.)/192.));c=s.rgb*(N.y<-.5?1.02:N.z>.5?1.10:.7);}
    else if(M<5.5)c=vec3(.050,.044,.040);
    else c=vec3(.30,.285,.27)*(.5+.7*jour)+studio(R)*.5;
    // Le fond du meuble est dans l'ombre : la clayette du dessus cache le bout des bouteilles, qui se découvre quand elles avancent.
    float y=P.y,f=mix(1.,.10,smoothstep(165.,304.,y));f*=mix(1.,.82,smoothstep(-40.,60.,y));
    if(M<3.5&&M>.5)c*=dessous;c*=f*(1.-ombre*smoothstep(-20.,60.,y)*.25);c+=c*vec3(.34,.17,.02)*led*smoothstep(0.,.9,N.z)*smoothstep(0.,120.,y);
    sortie=vec4(clamp(c,0.,1.)*eclat+vec3(.012,.010,.009)*(1.-eclat),1.);}`;

  // Porte rigide : repère de la maquette validée (672 × 1048). Aucune image de
  // scène complète ni variation de largeur. La projection est la même pour les
  // quatre faces, le joint, la tranche et la poignée.
  const PORTE = Object.freeze({ W:672,H:1048,pivot:502.2,cx:307.2,cy:553.4625,top:49.2,L:423,Ht:949.2,F:5640.39234144832,ep:22.3,angle:93.5137577937513 });
  const souple = t => { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  function portePoint(pos,x,y,z=0) {
    const p=PORTE,a=p.angle*pos*Math.PI/180,u=p.L-x,xx=p.pivot-u*Math.cos(a)+z*Math.sin(a),zz=u*Math.sin(a)+z*Math.cos(a),w=(p.F-zz)/p.F;
    return [p.cx+(xx-p.cx)/w,p.cy+(p.top+y-p.cy)/w,w];
  }
  // Ordonnanceur indépendant de l'inventaire. La porte finit de s'ouvrir avant
  // le tiroir; celui-ci rentre complètement avant que la porte se referme.
  function mouvement(m, initial=-1, reprise=null, calme=false) {
    let porte=reprise?.porte??0, ouv=reprise?.ouv?.slice()??cible(m,-1), ouverte=reprise?.ouverte??true, row=initial, trajet=null;
    if(!ouverte) row=-1;
    const eq=(a,b)=>Math.abs(a-b)<1e-6, fini=(a,b)=>a.every((v,i)=>eq(v,b[i]));
    const bascule=()=>{ouverte=!ouverte;if(!ouverte)row=-1;trajet=null;};
    const choisir=r=>{if(r<-1||r>=m.planches.length)return;row=r;if(r>=0)ouverte=true;trajet=null;};
    const prochain=()=>{
      const zero=cible(m,-1);
      if(!ouverte) {
        if(!fini(ouv,zero))return {type:'rack',cible:zero,duree:900};
        if(!eq(porte,0))return {type:'porte',cible:0,duree:1400};
        return null;
      }
      if(!eq(porte,1))return {type:'porte',cible:1,duree:1050};
      const dest=cible(m,row);dest[m.fixe]=0;
      // Une seule clayette sortie à la fois.
      if(ouv.some((v,i)=>v>1e-6&&i!==row))return {type:'rack',cible:zero,duree:900};
      if(!fini(ouv,dest))return {type:'rack',cible:dest,duree:650};
      return null;
    };
    function pas(t){
      for(let i=0;i<5;i++){
        if(!trajet){const n=prochain();if(!n)return false;const dep=n.type==='porte'?porte:ouv.slice(),d=n.type==='porte'?Math.abs(n.cible-dep):Math.max(...n.cible.map((v,k)=>Math.abs(v-dep[k])));trajet={...n,dep,t,duree:calme?0:n.duree*d};}
        const a=trajet,d=a.duree===0?1:Math.min(1,(t-a.t)/a.duree),f=souple(d);
        if(a.type==='porte')porte=d===1?a.cible:a.dep+(a.cible-a.dep)*f;
        else ouv=d===1?a.cible.slice():a.dep.map((v,k)=>v+(a.cible[k]-v)*f);
        if(d<1)return true;trajet=null;
      }
      return !!prochain();
    }
    return {pas,choisir,bascule,suspendre(){trajet=null;},actif:()=>!!trajet||!!prochain(),etat:()=>({porte,ouv:ouv.slice(),ouverte,row})};
  }

  // Les textures sont les seules images précalculées (verre, métal et cadre).
  // Le volume pivote en temps réel, dans le même canvas WebGL que les bouteilles.
  function moteurPorte(gl, nuance, imgs) {
    const vs=`#version 300 es
    layout(location=0) in vec3 p;layout(location=1) in vec2 uv;out vec2 T;
    void main(){T=uv;gl_Position=vec4((2.*p.x/672.-1.)*p.z,(1.-2.*p.y/1048.)*p.z,0.,p.z);}`;
    const fs=`#version 300 es
    precision highp float;in vec2 T;uniform sampler2D face,reflet;uniform vec4 couleur;uniform float melange;uniform int mode;out vec4 c;
    void main(){c=mode==0?couleur:mix(texture(face,T),texture(reflet,T),melange);}`;
    const pg=gl.createProgram();gl.attachShader(pg,nuance(gl.VERTEX_SHADER,vs));gl.attachShader(pg,nuance(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pg);
    if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
    const u=Object.fromEntries(['face','reflet','couleur','melange','mode'].map(k=>[k,gl.getUniformLocation(pg,k)]));
    const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
    const textures=imgs.map(img=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;});
    const area=p=>p.reduce((s,v,i)=>{const w=p[(i+1)%p.length];return s+v[0]*w[1]-w[0]*v[1];},0)/2;
    const quad=(p,col,tex=-1,mix=0)=>{
      if(Math.abs(area(p))<.2)return;
      gl.uniform1i(u.mode,tex<0?0:1);gl.uniform4fv(u.couleur,col||[0,0,0,1]);gl.uniform1f(u.melange,mix);
      if(tex>=0){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,textures[tex]);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,textures[mix>0?1:tex]);}
      const uv=[[0,0],[1,0],[1,1],[0,1]],v=[];for(const i of [0,1,2,0,2,3])v.push(...p[i],...uv[i]);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,6);
    };
    const rgba=(r,g,b,a=255)=>[r/255,g/255,b/255,a/255];
    return pos=>{
      const p=PORTE,proj=(x,y,z=0)=>portePoint(pos,x,y,z),xy=[[0,0],[p.L,0],[p.L,p.Ht],[0,p.Ht]],b=xy.map(v=>proj(...v)),f=xy.map(v=>proj(...v,p.ep));
      gl.useProgram(pg);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.uniform1i(u.face,2);gl.uniform1i(u.reflet,3);
      gl.disable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      quad([b[0],b[1],f[1],f[0]],rgba(53,50,45));quad([b[3],b[2],f[2],f[3]],rgba(14,14,12));quad([b[1],b[2],f[2],f[1]],rgba(25,23,21));quad([b[0],f[0],f[3],b[3]],null,3);
      if(area(f)>0){const q=souple((Math.abs(Math.sin(p.angle*pos*Math.PI/180))-.12)/.88);quad(f,null,0,q);}else quad(b,null,2);
      const barre=(x0,x1,y0,y1,z0,z1)=>{
        const pts=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],b=pts.map(v=>proj(...v,z0)),f=pts.map(v=>proj(...v,z1));
        quad([b[0],b[1],f[1],f[0]],rgba(65,62,55));quad([b[3],b[2],f[2],f[3]],rgba(15,15,14));quad([b[0],b[3],f[3],f[0]],rgba(42,40,37));quad([b[1],b[2],f[2],f[1]],rgba(16,16,15));quad(f,rgba(26,26,24));
        quad([[x0+.85,y0+2],[x0+1.65,y0+2],[x0+1.65,y1-2],[x0+.85,y1-2]].map(v=>proj(...v,z1+.2)),rgba(109,105,95,220));
      };
      for(const hy of [214,530])barre(11,19,hy,hy+10,p.ep,p.ep+8);
      barre(7,16,205,548,p.ep+7,p.ep+14);
      gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
    };
  }

  const TX = 256, TY = 232, COL = 8, AW = COL * TX, atlasHaut = m => Math.ceil(emplacements(m).length / COL) * TY;
  // Moteur graphique : dessine la liste d'objets, ne connaît ni les vins ni l'inventaire.
  function moteur(canvas, m, matieres, atlas, texturesPorte) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) throw Error('WebGL 2 non disponible');
    const nuance = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const pg = gl.createProgram(); gl.attachShader(pg, nuance(gl.VERTEX_SHADER, SOMMET)); gl.attachShader(pg, nuance(gl.FRAGMENT_SHADER, PIXEL)); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pg)); gl.useProgram(pg);
    const u = Object.fromEntries(['ecran', 'cam', 'decal', 'haut', 'verre', 'lueur', 'capsule', 'zone', 'eclat', 'ombre', 'led', 'matieres', 'etiquettes'].map(x => [x, gl.getUniformLocation(pg, x)]));
    const AH = atlasHaut(m), g = volumes(m); const vaoScene=gl.createVertexArray(); gl.bindVertexArray(vaoScene);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, g.sommets, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.indices, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [2, 24], [1, 32]].forEach(([t, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, gl.FLOAT, false, 36, o); });
    const fin = gl.getExtension('EXT_texture_filter_anisotropic');
    const texture = (unite, img) => { gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); charge(unite, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (fin) gl.texParameterf(gl.TEXTURE_2D, fin.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
    const charge = (unite, img) => { gl.activeTexture(gl.TEXTURE0 + unite); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); };
    texture(0, matieres); texture(1, atlas); gl.uniform1i(u.matieres, 0); gl.uniform1i(u.etiquettes, 1);
    gl.uniform4f(u.ecran, m.width, m.height, m.marge[0] + m.centre, 0); gl.uniform4f(u.cam, m.recul, m.oeil, m.recul - 500, m.recul + 700); gl.enable(gl.DEPTH_TEST);
    const dessinePorte=moteurPorte(gl,nuance,texturesPorte);
    return {
      etiquettes: () => charge(1, atlas),
      dessine(liste, ouvertures, porte = 1) {
        gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // Porte ouverte : le montant est derrière le rebord de la clayette sortie.
        // Porte en mouvement ou fermée : toutes les clayettes sont rentrées et derrière elle.
        if(porte===1) dessinePorte(porte);
        gl.useProgram(pg);gl.bindVertexArray(vaoScene);gl.enable(gl.DEPTH_TEST);
        // Le haut du meuble cache l'arrière de la première pile, comme chaque planche cache celle du dessous ; en sortant, la pile passe devant.
        const cache = canvas.height * (m.marge[1] + m.plafond) * (1 - ouvertures[0]) / m.height; gl.scissor(0, 0, canvas.width, Math.round(canvas.height - cache));
        for (const o of liste) {
          if (o.clayette) gl.disable(gl.SCISSOR_TEST); else gl.enable(gl.SCISSOR_TEST);
          const [a, n] = g.blocs[o.type], t = TEINTES[o.couleur || 'Rouge'], b = o.place >= 0, i = b ? o.place : 0;
          const h = montee(m, o.z); gl.uniform3f(u.decal, o.x, o.avance, o.z - h); gl.uniform1f(u.haut, m.marge[1] + m.planches[o.clayette] - h);
          gl.uniform3fv(u.verre, t[0]); gl.uniform3fv(u.lueur, t[1]); gl.uniform3fv(u.capsule, t[2]); gl.uniform1f(u.eclat, o.eclat);
          gl.uniform4f(u.zone, (i % COL * TX + 2) / AW, (Math.floor(i / COL) * TY + 2) / AH, (TX - 4) / AW, (TY - 4) / AH);
          gl.uniform1f(u.ombre, o.clayette ? ouvertures[o.clayette - 1] : 0); gl.uniform1f(u.led, o.clayette ? .7 : 1);
          gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, a * 4);
        }
        if(porte!==1)dessinePorte(porte);
      },
      libere: () => gl.getExtension('WEBGL_lose_context')?.loseContext()
    };
  }

  const images = new Map();
  const image = src => { if (!images.has(src)) { const p = new Promise((ok, non) => { const a = new Image(); a.onload = () => ok(a); a.onerror = () => { images.delete(src); non(Error('Image non disponible : ' + src)); }; a.src = src; }); images.set(src, p); } return images.get(src); };
  // Étiquette : la vraie photo du vin quand elle existe, sinon ses informations enregistrées, rien d'inventé.
  function peint(c, x, y, e, photo) {
    c.save(); c.beginPath(); c.rect(x, y, TX, TY); c.clip(); c.translate(x, y); c.fillStyle = '#eee3cd'; c.fillRect(0, 0, TX, TY);
    if (photo) { const [a, b, l, h] = e.zone; c.drawImage(photo, a * photo.naturalWidth, b * photo.naturalHeight, l * photo.naturalWidth, h * photo.naturalHeight, 0, 0, TX, TY); }
    else {
      c.strokeStyle = '#a37f3c'; c.lineWidth = 3; c.strokeRect(9, 9, TX - 18, TY - 18); c.lineWidth = 1; c.strokeRect(15, 15, TX - 30, TY - 30); c.textAlign = 'center'; c.textBaseline = 'middle';
      const l = e.lignes, large = (t, max, taille, gras) => { c.font = `${gras} ${taille}px "Playfair Display",Georgia,serif`; const w = c.measureText(t).width; if (w > max) c.font = `${gras} ${taille * max / w}px "Playfair Display",Georgia,serif`; };
      const pas = Math.min(46, 112 / Math.max(1, l.length)), y0 = 88 - (l.length - 1) * pas / 2; c.fillStyle = '#3f1019'; l.forEach((t, i) => { large(t, 152, pas * .92, 600); c.fillText(t, TX / 2, y0 + i * pas); });
      c.fillStyle = '#8a6726'; large(String(e.mil || ''), 120, 38, 600); c.fillText(String(e.mil || ''), TX / 2, 168); c.fillStyle = '#3f1019'; large(e.app || '', 152, 24, 600); c.fillText(e.app || '', TX / 2, 202);
    }
    c.restore();
  }

  function mount(host, places, opts = {}) {
    const m = opts.meta || window.CAVEMODELE; if (!m) return null; const N = m.planches.length;
    let canvas = host.querySelector('canvas'), secours = host.querySelector('.meuble'), scene = host.querySelector('.cave3d-scene'), zones = host.querySelector('.cave3d-hits'); if (!canvas || !secours || !scene || !zones) return null;
    let row = Number.isInteger(opts.initial) && opts.initial >= 0 && opts.initial < N ? opts.initial : -1, image1 = 0, fini = false, visible = true, attend = false, rendu = null, vue = null;
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, racine = opts.root || 'interface/img/cave3d/', boutons = [], acces = host.querySelector('.cave3d-accessibles');
    const animation=mouvement(m,row,opts.reprise,calme);
    let {porte,ouv}=animation.etat(); row=animation.etat().row;
    const atlas = document.createElement('canvas'); atlas.width = AW; atlas.height = atlasHaut(m); const pinceau = atlas.getContext('2d');
    const etat = () => { for (let r = 0; r < N; r++) { boutons[r].setAttribute('aria-pressed', String(r === row)); acces?.children[r]?.setAttribute('aria-pressed', String(r === row)); } opts.onShelf?.(row); };
    // Clayette rentrée : toute la rangée la sort. Sortie : une bouteille ouvre sa fiche, la planche ou une place vide la rentre.
    // Le haut d'une zone suit la planche du dessus, pour ne pas prendre les touches des bouteilles sorties.
    const situe = () => { const libre=porte===1; for (let r = 0; r < N; r++) { const o = ouv[r], L = m.planche[0] / 2, a = projette(m, r, -L, 0, 0, o), b = projette(m, r, L, 0, -m.planche[1], o), dessus = r ? projette(m, r - 1, 0, 0, -m.planche[1], ouv[r - 1])[1] : m.marge[1] + m.plafond, haut = r === row ? a[1] - 4 : dessus + 2, bas = r === row ? b[1] + 22 : b[1] + 8, s = boutons[r].style;
      s.left = 100 * a[0] / m.width + '%'; s.width = 100 * (b[0] - a[0]) / m.width + '%'; s.top = 100 * haut / m.height + '%'; s.height = 100 * Math.max(0, bas - haut) / m.height + '%'; boutons[r].disabled=!libre; s.pointerEvents=libre?'auto':'none'; if(acces?.children[r])acces.children[r].disabled=!libre; }
      if(interrupteur){const q=portePoint(porte,10,370,PORTE.ep+14);interrupteur.style.left=Math.max(0,Math.min(88,100*q[0]/PORTE.W-5.5))+'%';interrupteur.setAttribute('aria-label',animation.etat().ouverte?'Fermer la porte de la cave':'Ouvrir la porte de la cave');interrupteur.title=interrupteur.getAttribute('aria-label');}
    };
    const dessine = () => { if (!rendu || fini || !visible) return; rendu.dessine(objets(m, places, ouv), ouv, porte); situe(); };
    const taille = () => { if (!rendu || fini) return; const q = canvas.getBoundingClientRect(); if (q.width < 2) return; const w = Math.round(q.width * Math.min(devicePixelRatio || 1, 3)); if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w * m.height / m.width); } dessine(); };
    const actualise=()=>{const e=animation.etat();porte=e.porte;ouv=e.ouv;};
    const pas=t=>{image1=0;if(!visible||fini)return;const suite=animation.pas(t);actualise();dessine();if(suite)image1=requestAnimationFrame(pas);};
    const anime=()=>{if(image1)cancelAnimationFrame(image1);image1=0;if(visible&&!attend&&rendu&&animation.actif())image1=requestAnimationFrame(pas);};
    const choose=r=>{if(r<0||r>=N)return;row=row===r?-1:r;animation.choisir(row);etat();situe();anime();};
    const close=()=>{if(row>=0)choose(row);};
    // Clayette rentrée : la toucher la sort. Clayette sortie : une bouteille ouvre sa fiche, le reste la rentre.
    const touche = (e, r) => { if (porte !== 1) return; const q = canvas.getBoundingClientRect(), d = designe(m, r, row, (e.clientX - q.left) * m.width / q.width, (e.clientY - q.top) * m.height / q.height, ouv, places);
      if (d.place >= 0) opts.onSlot?.(d.place); else if (d.clayette >= 0) choose(d.clayette); };
    const toggle=()=>{animation.bascule();row=animation.etat().row;etat();situe();anime();};
    const interrupteur=document.createElement('button');interrupteur.type='button';interrupteur.className='cave3d-porte-hit';
    Object.assign(interrupteur.style,{position:'absolute',top:'20%',height:'51%',width:'11%',border:'0',padding:'0',background:'transparent',zIndex:'5',touchAction:'manipulation'});
    interrupteur.addEventListener('click',toggle);scene.append(interrupteur);
    const fond=scene.querySelector('.cave3d-base');
    if(fond)Object.assign(fond.style,{position:'absolute',left:'0',top:'0',width:'100%',height:'100%',objectFit:'fill',maxWidth:'none',margin:'0',transform:'none'});
    scene.style.visibility='hidden';
    for (let r = 0; r < N; r++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'cave3d-hit'; b.setAttribute('aria-label', r === m.fixe ? 'Voir ou quitter le bas du meuble' : `Ouvrir ou fermer la clayette ${r + 1}`); b.addEventListener('click', e => { if (e.detail) touche(e, r); else choose(r); }); zones.append(b); boutons.push(b);
      if (acces) { const n = document.createElement('button'); n.type = 'button'; n.textContent = String(r + 1); n.setAttribute('aria-label', `Clayette ${r + 1}`); n.addEventListener('click', () => choose(r)); acces.append(n); } }
    canvas.addEventListener('click', e => { if (porte !== 1) { if (!animation.etat().ouverte) toggle(); return; } touche(e, row); });
    const abandonne = e => { if (fini) return; console.warn('Cave 3D : affichage simple', e); scene.hidden = true; secours.hidden = false; };
    const etiquettes = () => places.forEach((s, i) => { const e = s?.etiquette; if (!e) return; const x = i % COL * TX, y = Math.floor(i / COL) * TY; peint(pinceau, x, y, e);
      if (e.src) image(e.src).then(p => { if (fini) return; peint(pinceau, x, y, e, p); rendu?.etiquettes(); dessine(); }).catch(() => {}); });
    etiquettes(); document.fonts?.load('600 40px "Playfair Display"').then(() => { if (fini) return; etiquettes(); rendu?.etiquettes(); dessine(); }).catch(() => {});
    Promise.all(['matieres','caisson-fixe','porte-face','porte-reflet','porte-interieur','porte-tranche'].map(n=>image(racine+n+'.webp'))).then(([mat,caisson,...textures]) => { if (fini) return;
      if(fond)fond.src=caisson.src;
      try { rendu = moteur(canvas, m, mat, atlas, textures); } catch (e) { return abandonne(e); }
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); rendu = null; if (!fini) abandonne(Error('contexte perdu')); }, { once: true });
      vue = new ResizeObserver(taille); vue.observe(canvas); taille(); scene.style.visibility=''; if(animation.actif())anime();
    }).catch(abandonne);
    secours.hidden = true; scene.hidden = false; situe(); etat();
    return { close, choose, toggleDoor:toggle, state:()=>animation.etat(), dispose() { fini = true; vue?.disconnect(); if (image1) cancelAnimationFrame(image1); rendu?.libere(); rendu = null; }, prete: () => !!rendu || scene.hidden, visible(v, immobile = false) { visible = v; attend = immobile; if (!v) { if(image1)cancelAnimationFrame(image1); image1=0; animation.suspendre(); } if(v){taille();anime();} } };
  }
  return { mount, objets, projette, placeTouchee, designe, volumes, cible, emplacements, disposition, tiges, portePoint, mouvement, PORTE };
})();
