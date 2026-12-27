// Rendu 3D pré-calculé de la LS117BLACK, à profondeur conservée, et animation orthographique.
// Aucune donnée personnelle n'est envoyée. Les 30 emplacements restent ceux de la sauvegarde.
window.CAVE3D = (() => {
  const N = 5, K = 6, TYPES = ['cabinet','clayette','rouge','blanc','rose','effervescent'];
  const color = x => ({Rouge:'rouge',Blanc:'blanc',Rosé:'rose',Effervescent:'effervescent'}[x] || 'rouge');
  const target = row => Array.from({length:N},(_,r)=>r === row ? 1 : 0);
  const sub = (a,b) => a.map((v,k)=>v-b[k]);
  const add = (a,b,t=1) => a.map((v,k)=>v+b[k]*t);
  // Frontal cabinet: the advancing rack grows toward the viewer rather than sliding sideways.
  const expansion = (meta,p) => meta.frontDistance ? meta.frontDistance/(meta.frontDistance-meta.extension*p) : 1;
  const zoomPoint = (p,anchor,f) => [anchor[0]+(p[0]-anchor[0])*f,anchor[1]+(p[1]-anchor[1])*f];
  function rect(meta,l){const m=meta.assets[l.name],d=l.shift,scale=l.scale||1;let p=[m.x+d[0],m.y+d[1]];if(l.anchor)p=zoomPoint(p,l.anchor,scale);return [p[0],p[1],m.w*scale,m.h*scale];}
  function slotPoint(meta,r,k,p){const a=add(meta.rowPositions[r],meta.delta,p);return zoomPoint(add(meta.slotPositions[r][k],meta.delta,p),a,expansion(meta,p));}
  function slotAt(meta,r,x,y,p){let i=-1,d=40*meta.width/850;for(let k=0;k<K;k++){const s=slotPoint(meta,r,k,p),q=Math.hypot(x-s[0],y-s[1]);if(q<d){i=r*K+k;d=q;}}return i;}
  // The actual orthographic projection and camera-space depth are exported by Blender.
  function layers(meta,slots,opens){
    const result=[{name:'cabinet',shift:[0,0,0],brightness:1,row:-1,slot:-1}];
    for(let r=0;r<N;r++){
      const p=opens[r]||0, shift=add(sub(meta.rowPositions[r],meta.origin),meta.delta,p),anchor=add(meta.rowPositions[r],meta.delta,p),scale=expansion(meta,p);
      result.push({name:'clayette',shift,anchor,scale,brightness:.94+.06*p,row:r,slot:-1});
      for(let k=0;k<K;k++){
        const i=r*K+k,s=slots[i];if(!s)continue;
        const at=add(sub(meta.slotPositions[r][k],meta.originBottle),meta.delta,p);
        // Ambient light rises gradually as the bottle leaves the enclosure; inactive filter remains legible.
        result.push({name:color(s.couleur),shift:at,anchor,scale,brightness:(.91+.09*p)*(s.actif === false ? .36 : 1),row:r,slot:i});
      }
    }
    return result;
  }
  function shelfPoint(meta,r,open=0){const a=add(meta.rowPositions[r],meta.delta,open),p=zoomPoint(add(meta.rowPositions[r],meta.delta,(.565/2-.018-.1)/meta.extension+open),a,expansion(meta,open));return [p[0],p[1]+3*meta.height/920];}
  let cache=null;
  function loadAsset(src){return new Promise((ok,bad)=>{const a=new Image();a.onload=()=>ok(a);a.onerror=()=>bad(Error('Image non disponible : '+src));a.src=src;});}
  function load(root){
    if(cache?.root===root)return cache.promise;
    const promise=Promise.all(TYPES.map(async n=>[n,{color:await loadAsset(root+n+'.webp'),depth:await loadAsset(root+n+'-z.png')}])).then(p=>Object.fromEntries(p));
    cache={root,promise};promise.catch(()=>{if(cache?.promise===promise)cache=null;});return promise;
  }
  function gpu(canvas,meta,images) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL 2 non disponible');
    let pg,buffer,vao,tex=[];
    const vertex=`#version 300 es
    in vec2 a;uniform vec4 rect;uniform vec2 size;out vec2 uv;
    void main(){vec2 p=(rect.xy+a*rect.zw)/size;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);uv=a;}`;
    const fragment=`#version 300 es
    precision highp float;in vec2 uv;uniform sampler2D col,zmap;uniform float zshift,lum;out vec4 outColor;
    void main(){vec4 c=texture(col,uv);if(c.a<.012)discard;vec2 d=texture(zmap,uv).rg;float z=(floor(d.r*255.+.5)*256.+floor(d.g*255.+.5))/65535.;gl_FragDepth=clamp(z+zshift,0.,.99999);outColor=vec4(c.rgb*lum,c.a);}`;
    function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;}
    try{
      const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);pg=gl.createProgram();gl.attachShader(pg,vs);gl.attachShader(pg,fs);gl.linkProgram(pg);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);
      const u=Object.fromEntries(['rect','size','col','zmap','zshift','lum'].map(x=>[x,gl.getUniformLocation(pg,x)]));
      vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pg,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      function texture(image,depth){const t=gl.createTexture();tex.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,depth?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,depth?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}
      const textures=Object.fromEntries(TYPES.map(n=>[n,[texture(images[n].color,false),texture(images[n].depth,true)]]));
      gl.uniform1i(u.col,0);gl.uniform1i(u.zmap,1);gl.uniform2f(u.size,meta.width,meta.height);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      return {draw(items){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pg);gl.bindVertexArray(vao);for(const l of items){const m=meta.assets[l.name],d=l.shift,ts=textures[l.name];gl.uniform4fv(u.rect,rect(meta,l));gl.uniform1f(u.zshift,d[2]/(meta.depthRange[1]-meta.depthRange[0]));gl.uniform1f(u.lum,l.brightness);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ts[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ts[1]);gl.drawArrays(gl.TRIANGLES,0,6);}},dispose(){tex.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(pg);gl.getExtension('WEBGL_lose_context')?.loseContext();}};
    }catch(e){tex.forEach(t=>gl.deleteTexture(t));if(buffer)gl.deleteBuffer(buffer);if(vao)gl.deleteVertexArray(vao);if(pg)gl.deleteProgram(pg);gl.getExtension('WEBGL_lose_context')?.loseContext();throw e;}
  }
  // Software fallback: same real rendered images and same depth/sorting, on a smaller pixel grid.
  // This is also used to verify the compositing without a GPU. The inverse projection is linear.
  function rgbaDepthCompositor(meta,images,width,height,items){
    const scaleX=width/meta.width,scaleY=height/meta.height,buffer=new Uint8ClampedArray(width*height*4),zbuf=new Float32Array(width*height);zbuf.fill(1.00001);
    for(const l of items){
      const m=meta.assets[l.name],src=images[l.name],d=l.shift,zz=d[2]/(meta.depthRange[1]-meta.depthRange[0]);
      const box=rect(meta,l),x0=box[0]*scaleX,y0=box[1]*scaleY,x1=x0+box[2]*scaleX,y1=y0+box[3]*scaleY,sx=box[2]*scaleX/m.w,sy=box[3]*scaleY/m.h;
      for(let y=Math.max(0,Math.floor(y0));y<Math.min(height,Math.ceil(y1));y++)for(let x=Math.max(0,Math.floor(x0));x<Math.min(width,Math.ceil(x1));x++){
        const ix=Math.floor((x+.5-x0)/sx),iy=Math.floor((y+.5-y0)/sy);if(ix<0||iy<0||ix>=m.w||iy>=m.h)continue;
        const si=(iy*m.w+ix)*4,a=src.color[si+3]/255;if(a<.012)continue;
        const dep=(src.depth[si]*256+src.depth[si+1])/65535+zz,j=y*width+x;if(dep>zbuf[j]+.00001)continue;zbuf[j]=Math.min(1,dep);const di=j*4,old=buffer[di+3]/255,oa=a+old*(1-a);if(oa<=0)continue;
        for(let c=0;c<3;c++)buffer[di+c]=(src.color[si+c]*l.brightness*a+buffer[di+c]*old*(1-a))/oa;buffer[di+3]=oa*255;
      }
    }
    return buffer;
  }
  function cpu(canvas,meta,imgs){const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas 2D non disponible');const images={};for(const n of TYPES){const m=meta.assets[n],c=document.createElement('canvas');c.width=m.w;c.height=m.h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(imgs[n].color,0,0);const color=g.getImageData(0,0,m.w,m.h).data;g.clearRect(0,0,m.w,m.h);g.drawImage(imgs[n].depth,0,0);const depth=g.getImageData(0,0,m.w,m.h).data;images[n]={color,depth};}return{draw(items){const w=canvas.width,h=canvas.height;ctx.putImageData(new ImageData(rgbaDepthCompositor(meta,images,w,h,items),w,h),0,0);},dispose(){}};}
  function mount(host,slots,opts={}){
    const meta=opts.meta||window.CAVEMODELE;if(!meta)return null;
    let canvas=host.querySelector('canvas'),fallback=host.querySelector('.meuble'),scene=host.querySelector('.cave3d-scene'),hit=host.querySelector('.cave3d-hits'),placeholder=host.querySelector('.cave3d-base');if(!canvas||!fallback||!scene||!hit)return null;
    let row=Number.isInteger(opts.initial)&&opts.initial>=0&&opts.initial<N?opts.initial:-1,opens=target(row),from=opens.slice(),to=opens.slice(),start=0,frame=0,dead=false,visible=true,ready=false,backend=null,obs=null,gpuMode=true;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, root=opts.root||'interface/img/cave3d/';
    const buttons=[];const accessible=host.querySelector('.cave3d-accessibles');
    function status(){for(let r=0;r<N;r++){const yes=r===row;buttons[r]?.setAttribute('aria-pressed',String(yes));const b=accessible?.children[r];b?.setAttribute('aria-pressed',String(yes));}opts.onShelf?.(row);}
    function position(){for(let r=0;r<N;r++){const p=shelfPoint(meta,r,opens[r]);buttons[r].style.left=100*p[0]/meta.width+'%';buttons[r].style.top=100*p[1]/meta.height+'%';buttons[r].style.width=48*expansion(meta,opens[r])+'%';}}
    function draw(){if(!ready||dead||!visible)return;backend.draw(layers(meta,slots,opens));position();}
    function size(){if(!ready||dead)return;const rect=canvas.getBoundingClientRect();if(rect.width<2)return;const dpr=Math.min(devicePixelRatio||1,gpuMode?3:1.25);canvas.width=Math.max(1,Math.min(meta.width,Math.round(rect.width*dpr)));canvas.height=Math.round(canvas.width*meta.height/meta.width);draw();}
    function tick(t){frame=0;if(!visible||dead)return;if(!start)start=t;const d=reduced?1:Math.min(1,(t-start)/570),f=d*d*(3-2*d);opens=from.map((v,i)=>v+(to[i]-v)*f);draw();if(d<1)frame=requestAnimationFrame(tick);else{start=0;opens=to.slice();draw();}}
    function choose(r){if(r<0||r>=N)return;row=row===r?-1:r;from=opens.slice();to=target(row);start=0;if(frame)cancelAnimationFrame(frame);frame=0;status();if(visible&&ready)frame=requestAnimationFrame(tick);}
    function close(){if(row>=0)choose(row);}
    for(let r=0;r<N;r++){const b=document.createElement('button');b.type='button';b.className='cave3d-hit';b.setAttribute('aria-label',`Ouvrir ou fermer la clayette ${r+1}`);b.addEventListener('click',e=>onHit(e,r));hit.append(b);buttons.push(b);if(accessible){const n=document.createElement('button');n.type='button';n.textContent=String(r+1);n.setAttribute('aria-label',`Clayette ${r+1}`);n.addEventListener('click',()=>choose(r));accessible.append(n);}}
    function slotUnder(e){if(row<0)return -1;const rect=canvas.getBoundingClientRect();return slotAt(meta,row,(e.clientX-rect.left)*meta.width/rect.width,(e.clientY-rect.top)*meta.height/rect.height,opens[row]);}
    function onCanvas(e){const i=slotUnder(e);if(i>=0)opts.onSlot?.(i);}
    // The shelf hit area overlaps its own bottles: a tap on a bottle opens it, a tap on the wood closes the shelf.
    function onHit(e,r){const i=r===row&&e.detail?slotUnder(e):-1;if(i>=0)opts.onSlot?.(i);else choose(r);}
    let removeCanvasListener=()=>{};
    function replaceCPU(imgs){const c=canvas.cloneNode(false);canvas.replaceWith(c);removeCanvasListener();canvas=c;gpuMode=false;backend=cpu(canvas,meta,imgs);}
    load(root).then(imgs=>{
      if(dead)return;try{backend=gpu(canvas,meta,imgs);}catch(e){console.warn('Cave 3D : composition de secours',e);replaceCPU(imgs);}
      canvas.addEventListener('click',onCanvas);removeCanvasListener=()=>canvas.removeEventListener('click',onCanvas);
      canvas.addEventListener('webglcontextlost',e=>{if(dead||!gpuMode)return;e.preventDefault();try{obs?.disconnect();replaceCPU(imgs);canvas.addEventListener('click',onCanvas);removeCanvasListener=()=>canvas.removeEventListener('click',onCanvas);obs=new ResizeObserver(size);obs.observe(canvas);size();}catch(err){scene.hidden=true;fallback.hidden=false;}},{once:true});
      ready=true;fallback.hidden=true;scene.hidden=false;placeholder?.setAttribute('hidden','');obs=new ResizeObserver(size);obs.observe(canvas);size();status();draw();if(visible&&opens.some((p,r)=>Math.abs(p-to[r])>.001)){from=opens.slice();start=0;frame=requestAnimationFrame(tick);}
    }).catch(e=>{if(dead)return;console.warn('Cave 3D : images indisponibles',e);scene.hidden=true;fallback.hidden=false;});
    fallback.hidden=true;scene.hidden=false;position();status();
    return {close,choose,dispose(){dead=true;obs?.disconnect();if(frame)cancelAnimationFrame(frame);removeCanvasListener();backend?.dispose();},visible(v){visible=v;if(!v&&frame){cancelAnimationFrame(frame);frame=0;}if(v){size();if(ready&&opens.some((p,r)=>Math.abs(p-to[r])>.001)){from=opens.slice();start=0;frame=requestAnimationFrame(tick);}}}};
  }
  return {mount,layers,target,shelfPoint,slotPoint,slotAt,rect,expansion,rgbaDepthCompositor};
})();
