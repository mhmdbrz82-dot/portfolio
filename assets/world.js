// Nine stops, nine styles. The room is lit only by the films in it: every screen throws its own live colour on the floor, the rock and the buttons.
import * as T from './three.module.min.js'
const F=window.FILM,STOPS=window.STOPS,ROOT=document.body.dataset.root||'',$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)]
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>{t=clamp(t);return t*t*t*(t*(6*t-15)+10)}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=h=>new T.Color(h)
const phone=matchMedia('(pointer:coarse)').matches||innerWidth<760

export function start(){
const canvas=$('#world'),gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
gl.autoClear=true;gl.info.autoReset=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,420),mir=new T.PerspectiveCamera()
const U={time:{value:0},fogC:{value:C('#000')},skyT:{value:C('#000')},fogD:{value:.012},stars:{value:0},
  lp:{value:[V(),V(),V()]},lc:{value:[C('#000'),C('#000'),C('#000')]},res:{value:new T.Vector2(1,1)}}
const FOG=`uniform vec3 fogC;uniform float fogD;vec3 haze(vec3 c,float d,float k){return mix(fogC,c,exp(-fogD*k*d));}`
// three r170 hands video textures over still gamma-coded, so the shaders decode them
const VID=`vec3 vid(sampler2D t,vec2 u){vec3 c=texture2D(t,u).rgb;return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}`
const NOISE=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.25+vn(p*4.3+7.)*.125+vn(p*8.7+1.)*.0625;}`
const loadT=new T.TextureLoader(),tex=(u,s=true)=>{const t=loadT.load(ROOT+u);if(s)t.colorSpace=T.SRGBColorSpace;return t}

// ---------- sky
const sky=new T.Mesh(new T.SphereGeometry(300,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;uniform vec3 skyT,fogC;uniform float time,stars;${NOISE}
  void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec2 p=n.xz/(y+.22);float c=fb(p*1.3+time*.006);
  vec3 k=mix(fogC,skyT,pow(clamp(y*1.5,0.,1.),.55));k+=fogC*c*.55*smoothstep(.0,.25,y)*(1.-y);
  vec2 g=n.xz/(y+.6)*110.;float s=step(.988,h2(floor(g)))*smoothstep(.2,.0,length(fract(g)-.5))*(.4+h2(floor(g)+9.));k+=s*stars*smoothstep(.08,.4,y);
  gl_FragColor=vec4(k,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)

// ---------- screens
const panels=[]
const bent=(w,h,bend,n=28)=>{const g=new T.PlaneGeometry(w,h,n,1),p=g.attributes.position;if(bend){const R=w/bend;for(let i=0;i<p.count;i++){const a=p.getX(i)/R;p.setX(i,Math.sin(a)*R);p.setZ(i,(1-Math.cos(a))*R)}g.computeVertexNormals()}return g}
const blank=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.needsUpdate=true
const panelMat=(ar,o={})=>new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:{...U,a:{value:blank},b:{value:blank},k:{value:0},on:{value:0},ar:{value:ar},gain:{value:o.gain||1.08},rad:{value:o.rad??.035},white:{value:o.white||0},flip:{value:0},far:{value:o.fog??.1},veil:{value:o.veil||1e4}},
  vertexShader:`varying vec2 u;varying vec3 w;varying vec3 nn;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;nn=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec2 u;varying vec3 w;varying vec3 nn;uniform sampler2D a,b;uniform float k,on,ar,gain,rad,white,time,far,veil;${FOG}${NOISE}${VID}
  float box(vec2 p,vec2 s,float r){vec2 q=abs(p)-s+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  void main(){vec2 s=vec2(ar,1.)*.5,p=(u-.5)*vec2(ar,1.);float m=min(ar,1.);float d=box(p,s,rad*m*2.);float aa=fwidth(d);float al=1.-smoothstep(-aa,aa*.4,d);al*=1.-smoothstep(veil,veil+9.,length(w-cameraPosition));if(al<.01)discard;
  float dist=length(w-cameraPosition);vec3 v=normalize(cameraPosition-w);
  if(!gl_FrontFacing){float f=pow(1.-abs(dot(v,nn)),3.);gl_FragColor=vec4(haze(vec3(.012)+f*.08,dist,1.),al*smoothstep(1.5,4.,dist));return;}
  vec3 c=mix(texture2D(a,u).rgb,vid(b,u),k)*gain*on;
  if(white>0.){float g=fb(u*vec2(7.,4.)+time*.02);c=vec3(.96,.97,1.)*(.82+.1*g)*mix(.55,1.,smoothstep(.75,.05,length(p/vec2(ar,1.))))*on;}
  float e=smoothstep(-.012*m,0.,d);c+=e*(.05+c*.35);
  gl_FragColor=vec4(haze(c,dist,far),al*smoothstep(1.2,5.,dist));}`})
class Panel{
  constructor(slug,geo,ar,o={}){this.slug=slug;this.mat=panelMat(ar,o);this.mesh=new T.Mesh(geo,this.mat);this.mesh.userData.panel=this;this.at=V();this.live=0;this.on=o.dark?0:1;this.reach=o.reach||60;this.size=o.size||6;this.col=C('#000');this.setSlug(slug);panels.push(this)}
  setSlug(s){this.stop();this.slug=s;this.poster=null;const f=F[s];this.base=f?C(f.col):C('#e8ecf5');this.col.copy(this.base);this.mat.uniforms.a.value=blank}
  need(){if(!this.poster&&F[this.slug]){this.poster=tex(`media/${this.big&&!phone?'p':'t'}/${this.slug}.webp`);this.mat.uniforms.a.value=this.poster}}
  play(){if(this.vid||!F[this.slug])return;const v=this.vid=document.createElement('video');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.src=`${ROOT}media/${this.big&&!phone?'l':'c'}/${this.slug}.mp4`
    const t=this.vt=new T.VideoTexture(v);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;const me=v
    v.addEventListener('playing',()=>{if(this.vid===me){this.mat.uniforms.b.value=t;this.ready=true;this.seen=false}},{once:true});v.play().catch(()=>{})}
  stop(){if(!this.vid)return;const v=this.vid,t=this.vt;this.vid=this.vt=null;this.ready=false;this.live=0;this.mat.uniforms.k.value=0;this.mat.uniforms.b.value=blank;v.pause();v.removeAttribute('src');v.load();t.dispose()}
}
// hero screen, then nine stops: each has its own air, its own set and three films
const S={},ZS={film:-46,cafe:-76,company:-108,clothes:-190,nature:-220,stream:-250,idea:-280,product:-310,song:-340},D=16
const add=(id,slug,ar,o={})=>{const p=new Panel(slug,bent(ar,1,o.bend??.3),ar,{size:9,...o});scene.add(p.mesh);p.big=true;p.id=id;p.ar=ar;p.glow=.06;return p}
const fix=(p,x,y,z,w)=>{p.mesh.position.set(x,y,z);p.mesh.scale.setScalar(w/p.ar);p.at.set(x,y,z);p.w=w;p.h=w/p.ar;p.ry=0;return p}
const HERO=fix(add('hero','reel',16/9,{size:18,gain:.95}),0,5.2,-30,18),END=fix(add('end','',16/9,{white:1,size:18}),0,5.2,-510,18)
STOPS.forEach((s,i)=>{s.x=i%2?2.2:-2.2;s.z=ZS[s.id];s.p=s.m.map(m=>add(s.id,m,F[m].ar,{veil:32}));S[s.id]=s})
// the three films are placed in the picture, not in the room, so the frame holds on any screen shape
const arrange=()=>{const th=Math.tan(FOV()*Math.PI/360),tall=asp<.8;camY=th*D*.92+.25
  const set=(p,u,v,h,d,ry)=>{p.mesh.scale.setScalar(h*2*th*d);p.mesh.position.set(p.sx+u*th*asp*d,camY+v*th*d,p.sz-d);p.mesh.rotation.y=ry;p.at.copy(p.mesh.position);p.h=h*2*th*d;p.w=p.h*p.ar}
  const rail=$('.route').getBoundingClientRect().bottom+12
  for(const s of STOPS){const[a,b,c]=s.p,say=$(`#${s.id} .say`),box=$('.box',say);s.top=1-2*rail/H;s.bot=1-2*(innerHeight-parseFloat(getComputedStyle(say).paddingBottom)-box.offsetHeight-14)/H
    for(const p of s.p){p.sx=s.x;p.sz=s.z}
    if(a.ar>1){ // one wide film, two beside it
      const g=.09,sum=b.ar+c.ar+g,x=Math.max(.2,(s.top-s.bot)/2)
      if(tall){const h=Math.min(x*.52,.93*asp/a.ar),top=s.top-h,k=Math.min(x-h-.03,.86*asp/sum),y=top-h-.05-k;set(a,0,top,h,D,0);const w0=sum*k/asp;set(b,w0-b.ar*k/asp,y,k,D+3,-.06);set(c,-w0+c.ar*k/asp,y,k,D+3,.06)}
      else{const h=Math.min(.6,.525*asp/a.ar);set(a,-.39,.03,h,D,.13);const k=Math.min(.37,.31*asp/sum),w0=sum*k/asp,y=.72-k;set(b,.62+w0-b.ar*k/asp,y,k,D+4,-.12);set(c,.62-w0+c.ar*k/asp,y,k,D+4,-.05)}
    }else if(tall){const h=Math.min((s.top-s.bot)/2,.6*asp/a.ar),y=s.top-h,k=h*.8,u=(a.ar*h+b.ar*k)/asp+.05;set(a,0,y,h,D-1,0);set(b,u,y,k,D+3,-.3);set(c,-u,y,k,D+3,.3)}
    else{const h=Math.min(.62,.545*asp/(a.ar*2.75)),w=a.ar*h/asp*2;set(b,-.36+w*.97,.02,h*.88,D+2,-.16);set(a,-.36,.04,h,D-1,.03);set(c,-.36-w*.97,.02,h*.88,D+2,.22)}}}
let camY=5.6

// ---------- projector and the beam: the picture itself, sliced through the dust
const rig=new T.Group();scene.add(rig);
const PS=12,proj=new T.Group();proj.rotation.y=Math.PI;proj.scale.setScalar(PS);proj.position.set(0,2.2,0);rig.add(proj)
const reels=[]
Promise.all([fetch(ROOT+'assets/3d/projector.json').then(r=>r.json()),fetch(ROOT+'assets/3d/projector.mesh').then(r=>r.arrayBuffer())]).then(([J,B])=>{
  const arm=tex('assets/3d/proj-arm.webp',0),m=new T.MeshStandardMaterial({map:tex('assets/3d/proj-diff.webp'),normalMap:tex('assets/3d/proj-nor_gl.webp',0),roughnessMap:arm,metalnessMap:arm,metalness:1,roughness:.85,envMapIntensity:.55,side:T.DoubleSide})
  for(const k of['map','normalMap','roughnessMap'])m[k].flipY=false
  for(const p of J){let o=p.at;const g=new T.BufferGeometry(),a=(A,n,it,norm)=>{const x=new A(B,o,n*it);o+=x.byteLength;o+=-o&3;return new T.BufferAttribute(x,it,norm)}
    g.setAttribute('position',a(Float32Array,p.n,3));g.setAttribute('normal',a(Int8Array,p.n,3,true));g.setAttribute('uv',a(Float32Array,p.n,2));g.setIndex(a(Uint16Array,p.i,1))
    const me=new T.Mesh(g,m);me.position.fromArray(p.pivot);proj.add(me);if(p.name!=='body')reels.push(me)}
  ready.proj=true
})
const table=new T.Mesh(new T.CylinderGeometry(1.85,1.85,.1,96),new T.MeshStandardMaterial({color:'#15161a',roughness:.35,metalness:.6}));table.position.set(0,2.14,0);rig.add(table)
const leg=new T.Mesh(new T.CylinderGeometry(.16,.7,2.1,32),table.material);leg.position.set(0,1.05,0);rig.add(leg)
{ // soft boxes for the metal to reflect
  const e=new T.Scene(),bx=(c,i,x,y,z,sx,sy)=>{const m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
  e.background=C('#05060a');bx('#ffd2a0',9,6,4,3,3,5);bx('#9cc4ff',5,-6,3,-2,2,6);bx('#ffffff',7,0,8,0,5,1.5);bx('#ff9a5a',3,2,-1,-7,8,1)
  const pm=new T.PMREMGenerator(gl);scene.environment=pm.fromScene(e,.03).texture;pm.dispose()}
const pl=[0,1,2].map(()=>{const l=new T.PointLight('#fff',0,0,1.6);scene.add(l);return l})
const rim=new T.PointLight('#ffb070',60,30,1.8);rim.position.set(-3.5,6,-4);rig.add(rim)
const rim2=new T.PointLight('#8fb8ff',26,30,1.8);rim2.position.set(5,4,5);rig.add(rim2)
const LENS=V(.62,3.1,-1.9),NB=phone?24:56
const beam=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{...U,a:HERO.mat.uniforms.a,b:HERO.mat.uniforms.b,k:HERO.mat.uniforms.k,gain:{value:0},white:{value:0},n:{value:NB}},
  vertexShader:`varying vec2 u;varying float t;varying vec3 w;attribute float ti;void main(){u=uv;t=ti;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec2 u;varying float t;varying vec3 w;uniform sampler2D a,b;uniform float k,gain,n,time,white;${NOISE}${VID}
  void main(){vec3 c=mix(texture2D(a,u).rgb,vid(b,u),k);c=mix(c,vec3(.8,.84,.95),white);float l=dot(c,vec3(.33));c=mix(c,vec3(l)*vec3(1.1,1.,.88),.25);
  vec2 e=smoothstep(0.,.05,u)*smoothstep(1.,.95,u);float s=fb(w.xy*.55+vec2(w.z*.31+time*.05,-time*.03+w.z*.17));s=smoothstep(.18,.75,s);
  float near=smoothstep(1.,7.,length(w-cameraPosition));
  float fall=mix(1.5,.34,sqrt(t));gl_FragColor=vec4(c*c*e.x*e.y*(.25+s*1.5)*fall*near*gain*mix(1.5,.05,smoothstep(.12,.75,t))*(4.2/n),1.);}`}),NB)
{const ti=new Float32Array(NB),m=new T.Matrix4(),q=new T.Quaternion(),e=HERO
 for(let i=0;i<NB;i++){const t=((i+.5)/NB)**1.25;ti[i]=t;const p=V().lerpVectors(LENS,V(0,e.at.y,e.at.z+1),t);m.compose(p,q,V(mix(.12,e.w*.97,t),mix(.07,e.h*.97,t),1));beam.setMatrixAt(i,m)}
 beam.geometry.setAttribute('ti',new T.InstancedBufferAttribute(ti,1));beam.frustumCulled=false;beam.renderOrder=5;rig.add(beam)}
const flare=new T.Sprite(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{pow:beam.material.uniforms.gain,c:{value:C('#ffd9a8')}},
  vertexShader:`varying vec2 u;void main(){u=uv-.5;vec4 p=modelViewMatrix*vec4(0,0,0,1);p.xy+=position.xy*vec2(modelMatrix[0][0],modelMatrix[1][1]);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 u;uniform float pow;uniform vec3 c;void main(){float r=length(u);gl_FragColor=vec4(c*(.018/(r*r+.012)*smoothstep(.5,.1,r)+.5*smoothstep(.02,.0,abs(u.y))*smoothstep(.5,.0,abs(u.x)))*pow,1.);}`}));flare.position.copy(LENS);flare.scale.set(2.6,2.6,1);rig.add(flare)

// ---------- the sets: one simple thing per style, lit by the films
const sets=[],rnd=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(7)
const prop=(id,geo,n,at,col,o={})=>{const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,col:{value:C(col)},emi:{value:o.emi||0},wave:{value:o.wave||0},bob:{value:o.bob||0},beat:{value:o.beat||0},gl:{value:o.gloss||0}},
  vertexShader:`varying vec3 w,n;uniform float time,wave,bob,beat;void main(){vec3 q=position,N=normal;vec3 c=instanceMatrix[3].xyz;if(wave>0.){float a=q.x*2.6+c.x+sin(q.y*.35+time*.35+c.x)*.6;q.z+=sin(a)*wave+sin(q.x*.8+time*.5+c.x)*wave*.7;N=normalize(vec3(-cos(a)*wave*2.6,0.,1.));}
  if(beat>0.)q.y*=.3+.7*pow(abs(sin(time*(1.1+fract(c.x*.37))+c.x*1.7)),1.5);vec4 p=instanceMatrix*vec4(q,1.);p.y+=sin(time*.5+c.x*2.+c.z)*bob;w=p.xyz;n=normalize(mat3(instanceMatrix)*N);gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`varying vec3 w,n;uniform vec3 col,skyT,lp[3],lc[3];uniform float emi,gl;${FOG}void main(){vec3 v=normalize(cameraPosition-w),N=normalize(n);if(dot(N,v)<0.)N=-N;
  vec3 c=col*(fogC*(.55+.45*N.y)+skyT*.3)+col*fogC*1.3*max(dot(N,normalize(vec3(-.5,.6,.6))),0.);for(int i=0;i<3;i++){vec3 L=lp[i]-w;float d2=dot(L,L);L/=sqrt(d2);c+=col*lc[i]*(max(dot(N,L)*.75+.25,0.)*150.+gl*pow(max(dot(N,normalize(L+v)),0.),50.)*500.)/(d2+50.);}
  c+=fogC*gl*pow(1.-max(dot(N,v),0.),4.);c=mix(c,col,emi);gl_FragColor=vec4(haze(c,length(w-cameraPosition),1.-emi*.6),smoothstep(.5,3.,length(w-cameraPosition)));}`,transparent:true});
  const me=new T.InstancedMesh(geo,m,n),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),s=S[id];for(let i=0;i<n;i++){const[x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0]=at(i);M.compose(V(s.x+x,y,s.z+z),Q.setFromEuler(E.set(rx,ry,rz)),V(sx,sy,sz));me.setMatrixAt(i,M)}
  me.frustumCulled=false;scene.add(me);sets.push([me,s.z-14,52]);return me}
const sd=i=>i%2?1:-1,box=new T.BoxGeometry(1,1,1),up=new T.BoxGeometry(1,1,1).translate(0,.5,0)
prop('film',new T.PlaneGeometry(9,19,70,1),6,i=>[sd(i)*(12+(i>>1)*8.5),9.4,-27-(i>>1)*.8],'#a3160f',{wave:.42,gloss:.12})
{const L=Array.from({length:26},(_,i)=>[sd(i)*(3.4+rnd()*15),8.2+rnd()*4.6,-20.5-rnd()*8.5]);prop('cafe',new T.SphereGeometry(.24,20,14),26,i=>L[i],'#ffc47a',{emi:1});prop('cafe',new T.CylinderGeometry(.025,.025,14,5).translate(0,7.2,0),26,i=>L[i],'#1a100a')}
prop('clothes',new T.PlaneGeometry(6,20,60,1),9,i=>[sd(i)*(6.5+rnd()*13),10.4,-21-i*.95,1,1,1,0,(rnd()-.5)*.7],'#e9b9bf',{wave:.3,gloss:.05})
prop('nature',new T.CylinderGeometry(.34,.62,44,12),phone?22:40,i=>{const k=.5+rnd()*.9;return[sd(i)*(4.5+rnd()*30),20,-22-rnd()*7.5,k,1,k,(rnd()-.5)*.05,0,(rnd()-.5)*.07]},'#4a4236')
prop('stream',box,34,i=>{const c=i%17;return[sd(i)*(9+(c%4)*4.6),1.3+Math.floor(c/4)*2.6,-22-(c%3)*2.4-(c>>3)*2,2.5,2.5,6,0,(rnd()-.5)*.12]},'#2d7f93',{gloss:.25})
prop('idea',new T.OctahedronGeometry(1,0),phone?46:90,i=>{const k=.12+rnd()**3*1.5;return[sd(i)*(3+rnd()*18),1+rnd()*13,-21.5-rnd()*8,k,k*1.7,k,rnd()*3,rnd()*3,rnd()*3]},'#86a9ff',{bob:.35,gloss:.6})
prop('product',new T.SphereGeometry(1,40,26),11,i=>{const k=.8+rnd()*2.3;return[sd(i)*(7+rnd()*12),k+(i%3?0:4+rnd()*4),-22.5-rnd()*6,k]},'#f2b51d',{gloss:.7})
prop('product',new T.CylinderGeometry(1,1,1,48),7,i=>[(i-3)*6.2,.5+i%3*.6,-26-(i%2)*3,2.4,1+i%3*1.2,2.4],'#c98a10',{gloss:.4})
prop('song',up,44,i=>{const a=(Math.floor(i/2)+2.6)*sd(i)*1.15;return[a,0,-29+Math.abs(a)*.3,.72,11,.72]},'#ff7a33',{beat:1,gloss:.3})

// ---------- the mine: terraces around a flooded pit
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)},fbm=(x,y)=>vn(x,y)*.5+vn(x*2.1,y*2.1)*.25+vn(x*4.3,y*4.3)*.13+vn(x*8.9,y*8.9)*.06
const height=(x,z)=>{const n=fbm(x*.05+9,z*.05),open=ss((-34-z)/14)*ss((z+128)/16);let d=Math.abs(x)-15-(n-.47)*16;let r=Math.max(d,-6)*1.15*(.35+.65*open);const st=2.7,f=r/st,i=Math.floor(f),q=f-i;let h=(i+ss((q-.62)/.38))*st;h+= (fbm(x*.35,z*.35)-.47)*1.5+(vn(x*1.7,z*1.7)-.5)*.35;return (d<0?Math.min(h,-.25+d*.1+ (vn(x*.6,z*.6)-.62)*1.2):h)-(1-open)*7}
{const nx=phone?110:210,nz=phone?170:330,g=new T.PlaneGeometry(130,128,nx,nz);g.rotateX(-Math.PI/2);g.translate(0,0,-81);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));g.computeVertexNormals();g.translate(0,0,-64)
 const rd=tex('assets/3d/rock-diffuse.webp'),rn=tex('assets/3d/rock-nor_gl.webp',0);for(const t of[rd,rn]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4}
 const m=new T.ShaderMaterial({uniforms:{...U,rd:{value:rd},rn:{value:rn}},vertexShader:`varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 w,n;uniform sampler2D rd,rn;uniform vec3 lp[3],lc[3],skyT;${FOG}
 void main(){if(w.y<-.04)discard;vec3 N=normalize(n),b=pow(abs(N),vec3(4.));b/=b.x+b.y+b.z;float s=.16;
 vec3 al=texture2D(rd,w.zy*s).rgb*b.x+texture2D(rd,w.xz*s).rgb*b.y+texture2D(rd,w.xy*s).rgb*b.z;
 vec3 tx=texture2D(rn,w.zy*s).xyz*2.-1.,ty=texture2D(rn,w.xz*s).xyz*2.-1.,tz=texture2D(rn,w.xy*s).xyz*2.-1.;
 N=normalize(N+1.1*(vec3(0.,tx.y,tx.x)*b.x+vec3(ty.x,0.,ty.y)*b.y+vec3(tz.x,tz.y,0.)*b.z));
 al=mix(al,vec3(dot(al,vec3(.33))),.45)*1.5;vec3 c=al*(fogC*(.32+.3*N.y)+skyT*.3*max(N.y,0.));
 vec3 sd=normalize(vec3(.3,.45,.6));c+=al*fogC*1.6*max(dot(N,sd),0.);
 for(int i=0;i<3;i++){vec3 L=lp[i]-w;float d2=dot(L,L);L/=sqrt(d2);c+=al*lc[i]*max(dot(N,L)*.8+.2,0.)*260./(d2+50.);}
 float wet=smoothstep(.9,.0,w.y);c*=mix(1.,.45,wet);gl_FragColor=vec4(haze(c,length(w-cameraPosition),1.),1.);}`})
 const me=new T.Mesh(g,m);me.frustumCulled=false;scene.add(me);sets.push([me,-145,95])}

// ---------- the film strip that swings over your head
const RZ=-376,FW=3.05,FH=4.9,strip=window.STRIP.filter(s=>F[s]),RL=strip.length*FW,axisY=4.1
const arc=s=>{const z=RZ-s*.93,th=1.72*Math.sin(s*.105+.9),R=6.1;return V(R*Math.sin(th),axisY+R*.92*Math.cos(th),z)}
const fr=s=>{const p=arc(s),t=arc(s+.05).sub(arc(s-.05)).normalize(),n=V(-p.x,axisY-p.y,0);n.addScaledVector(t,-n.dot(t)).normalize();const w=V().crossVectors(n,t).normalize();return{p,t,n,w}}
const ribbon=(s0,s1,hw,seg,off)=>{const g=new T.BufferGeometry(),P=[],N=[],Q=[],I=[];for(let i=0;i<=seg;i++){const s=mix(s0,s1,i/seg),f=fr(s);for(const v of[-1,1]){const q=f.p.clone().addScaledVector(f.w,v*hw).addScaledVector(f.n,off);P.push(q.x,q.y,q.z);N.push(f.n.x,f.n.y,f.n.z);Q.push(i/seg,(v+1)/2)}if(i<seg){const a=i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(I);return g}
{const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,len:{value:RL+FW*6}},vertexShader:`varying vec2 u;varying vec3 w,n;void main(){u=uv;w=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 u;varying vec3 w,n;uniform float len;uniform vec3 lp[3],lc[3];${FOG}
 void main(){float x=u.x*len,y=abs(u.y-.5)*2.;vec2 q=abs(vec2(fract(x/.62)-.5,(y-.925)/.09))-vec2(.24,.36);float d=length(max(q,0.));if(d<.06)discard;
 vec3 v=normalize(cameraPosition-w);vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float f=pow(1.-max(abs(dot(v,N)),0.),4.);vec3 c=vec3(.02,.014,.012)+f*vec3(.16,.13,.11);
 for(int i=0;i<3;i++){vec3 L=lp[i]-w;float d2=dot(L,L);L/=sqrt(d2);vec3 H=normalize(L+v);c+=lc[i]*(pow(max(dot(N,H),0.),40.)*1.2+.05)*60./(d2+30.);}
 gl_FragColor=vec4(haze(c,length(w-cameraPosition),1.),1.);}`});const me=new T.Mesh(ribbon(-FW*3,RL+FW*3,FH/2*1.23,strip.length*14,0),m);me.frustumCulled=false;scene.add(me)}
strip.forEach((s,i)=>{const a=i*FW+.12,b=(i+1)*FW-.12,g=ribbon(a,b,FH/2,10,.06);const p=new Panel(s,g,(FW-.24)/FH,{reach:26,size:4,rad:.045,fog:.55,gain:1.05});const f=fr((a+b)/2);p.at.copy(f.p);p.strip=true;p.mesh.geometry.computeBoundingSphere();scene.add(p.mesh)
 p.mat.side=T.FrontSide;if(f.w.y<0){const q=g.attributes.uv;for(let j=0;j<q.count;j++)q.setXY(j,1-q.getX(j),1-q.getY(j))}})

// ---------- wet floor
const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,...o})
const RM=rt(4,4,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const floor=new T.Mesh(new T.PlaneGeometry(700,700),new T.ShaderMaterial({uniforms:{...U,m:{value:RM.texture}},vertexShader:`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 w;uniform sampler2D m;uniform vec2 res;uniform vec3 lp[3],lc[3];uniform float time;${FOG}${NOISE}
 void main(){vec3 v=cameraPosition-w;float dist=length(v);v/=dist;vec2 s=gl_FragCoord.xy/res;s.x=1.-s.x;
 float pud=smoothstep(.34,.56,fb(w.xz*.16));float e=.06;vec2 q=w.xz*1.7;float n0=fb(q);vec2 g=vec2(fb(q+vec2(e,0.))-n0,fb(q+vec2(0.,e))-n0)/e;vec2 rp=vec2(sin(w.x*2.1+w.z*1.3+time*.7),cos(w.z*2.7-w.x*.8+time*.6))*.0012;
 vec2 o=g*mix(.012,.002,pud)+rp;float bl=mix(3.6,1.2,pud);vec3 r=vec3(0.);float W=0.;for(int i=-3;i<=3;i++){float k=1.-abs(float(i))*.2;r+=k*texture2D(m,clamp(s+o+vec2(0.,float(i)*mix(.02,.006,pud)),.002,.998),bl).rgb;W+=k;}r/=W;
 float f=mix(.24,1.,pow(1.-max(v.y,0.),3.));vec3 c=vec3(.009,.0095,.011)*(1.-pud*.5)*(.6+n0);
 for(int i=0;i<3;i++){vec3 L=lp[i]-w;float d2=dot(L,L);c+=lc[i]*(.03+.05*n0)*max(L.y/sqrt(d2),0.)*160./(d2+40.);}
 c+=r*f*mix(.42,.95,pud);gl_FragColor=vec4(haze(c,dist,1.),1.);}`}));floor.rotation.x=-Math.PI/2;scene.add(floor)

// ---------- dust
const ND=phone?500:1500,dust=(()=>{const g=new T.BufferGeometry(),p=new Float32Array(ND*3),r=new Float32Array(ND);for(let i=0;i<ND;i++){p[i*3]=Math.random()*30;p[i*3+1]=Math.random()*14;p[i*3+2]=Math.random()*30;r[i]=Math.random()}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('r',new T.BufferAttribute(r,1))
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...U,px:{value:1}},vertexShader:`attribute float r;uniform float time,px;uniform vec3 lp[3],lc[3],fogC;varying vec3 c;varying float f;
 void main(){vec3 B=vec3(30.,14.,30.);vec3 q=position+vec3(sin(time*.11+r*40.)*1.2,time*(.05+r*.1),cos(time*.09+r*60.)*1.2);vec3 o=cameraPosition-B*.5;q=o+mod(q-o,B);vec4 v=viewMatrix*vec4(q,1.);float d=-v.z;
 c=fogC*.5+.02;for(int i=0;i<3;i++){vec3 L=lp[i]-q;c+=lc[i]*34./(dot(L,L)+30.);}f=smoothstep(.4,2.2,d)*smoothstep(15.,7.,d);gl_PointSize=px*(8.+r*22.)/max(d,.6);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec3 c;varying float f;void main(){float a=smoothstep(.5,.0,length(gl_PointCoord-.5));gl_FragColor=vec4(c*a*a*f*.75,1.);}`});const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=6;scene.add(o);return o})()

// ---------- post: bloom, soft shoulder, grain
const quad=new T.Mesh(new T.PlaneGeometry(2,2)),qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad)
const fx=(u,f)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;${f}`})
const pass=(m,t)=>{quad.material=m;gl.setRenderTarget(t);gl.render(qs,qc)}
const MAIN=rt(4,4,{samples:matchMedia('(pointer:coarse)').matches?2:4}),B1=rt(4,4),B2=rt(4,4),C1=rt(4,4),C2=rt(4,4)
const mB=fx({t:{value:null}},`uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(3.))*smoothstep(.62,1.3,l),1.);}`)
const mG=fx({t:{value:null},d:{value:new T.Vector2()}},`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.196;c+=(texture2D(t,u+d*1.41).rgb+texture2D(t,u-d*1.41).rgb)*.297;c+=(texture2D(t,u+d*3.29).rgb+texture2D(t,u-d*3.29).rgb)*.0945;c+=(texture2D(t,u+d*5.2).rgb+texture2D(t,u-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}`)
const mO=fx({t:{value:MAIN.texture},a:{value:B1.texture},b:{value:C1.texture},time:U.time,fade:{value:0}},`uniform sampler2D t,a,b;uniform float time,fade;${NOISE}
 void main(){vec3 c=texture2D(t,u).rgb+texture2D(a,u).rgb*.12+texture2D(b,u).rgb*.24;vec2 q=u-.5;c*=1.-dot(q,q)*.75;c*=fade;c=mix(c,.78+(1.-exp(-(c-.78)/.22))*.22,step(.78,c));
 c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+floor(time*24.)*5.588,vec2(.06711056,.00583715))))-.5)*.014;gl_FragColor=vec4(c,1.);}`)
const blur=(a,b,w,h)=>{mG.uniforms.t.value=a.texture;mG.uniforms.d.value.set(1/w,0);pass(mG,b);mG.uniforms.t.value=b.texture;mG.uniforms.d.value.set(0,1/h);pass(mG,a)}

// ---------- camera: every section holds a shot, the space between is the move
const LOOK={hero:['#0b0b0f','#2a211d',.012,0],film:['#070304','#451310',.013,0],cafe:['#120a05','#5e361a',.013,0],company:['#39435a','#b98a63',.0065,0],clothes:['#4a3540','#b98590',.012,0],nature:['#04100f','#28493d',.013,.9],stream:['#03080f','#0f3a49',.013,0],idea:['#050918','#27437f',.011,.7],product:['#7a5a12','#d3a02a',.011,0],song:['#0c0603','#5c2410',.012,0],strip:['#08070c','#2a2030',.012,0],end:['#0a0c10','#2c3240',.013,0]}
for(const k in LOOK){LOOK[k][0]=C(LOOK[k][0]);LOOK[k][1]=C(LOOK[k][1])}
let W=1,H=1,ratio=1,keys=[],asp=1
const FOV=()=>asp<.8?52:asp<1.2?46:40
const pose=(id,q)=>{const tall=asp<.9
  if(id==='hero')return tall?{p:V(3.4-q*.6,4.3,8.6-q),l:V(.35,4.1,-9),sx:0,sy:.12}:{p:V(5-q*.6,4.1,8.2-q),l:V(1.5,3.7,-9),sx:.02,sy:.13}
  if(id==='strip'){const s=mix(-7,RL-12,q),z=RZ-s*.93;const f=arc(s+13);return{p:V(Math.sin(s*.05)*.8,3.3,z),l:V(f.x*.62,mix(axisY,f.y,.4),z-12),sx:0,sy:0}}
  if(id==='end'){const z=END.at.z+30;return tall?{p:V(3.4-q*.6,4.3,z+8.6-q),l:V(.35,4.1,z-9),sx:0,sy:.12}:{p:V(5-q*.6,4.1,z+8.2-q),l:V(1.5,3.7,z-9),sx:.02,sy:.13}}
  const s=S[id];return{p:V(s.x-.7+q*1.1,camY,s.z+1-q*1.9),l:V(s.x,camY,s.z-D),sx:0,sy:0}}
const measure=()=>{keys=$$('[data-cam]').map(e=>{const t=e.offsetTop;return{e,id:e.dataset.cam,a:t,b:t+Math.max(0,e.offsetHeight-innerHeight),say:$('.say',e)}})}
const resize=()=>{W=canvas.clientWidth;H=canvas.clientHeight;asp=W/H;cam.aspect=asp;cam.fov=FOV();gl.setPixelRatio(1);const w=Math.round(W*ratio),h=Math.round(H*ratio);gl.setSize(w,h,false);MAIN.setSize(w,h);U.res.value.set(w,h);const m=phone?3:2;RM.setSize(Math.ceil(w/m),Math.ceil(h/m));B1.setSize(w>>2,h>>2);B2.setSize(w>>2,h>>2);C1.setSize(w>>4,h>>4);C2.setSize(w>>4,h>>4);dust.material.uniforms.px.value=h/540;arrange();measure()}
const maxR=Math.min(devicePixelRatio||1,phone?1.25:1.5);ratio=maxR
let sm=scrollY,mx=0,my=0,px=0,py=0,here='hero',boot=0
const ready={},now={p:V(),l:V(),sx:0,sy:0}
const blend=(A,B,t)=>{now.p.lerpVectors(A.p,B.p,t);now.l.lerpVectors(A.l,B.l,t);now.sx=mix(A.sx,B.sx,t);now.sy=mix(A.sy,B.sy,t)}
const look=(a,b,t)=>{const A=LOOK[a],B=LOOK[b];U.skyT.value.lerpColors(A[0],B[0],t);U.fogC.value.lerpColors(A[1],B[1],t);U.fogD.value=mix(A[2],B[2],t);U.stars.value=mix(A[3],B[3],t)}
const place=y=>{let i=keys.findIndex(k=>y<=k.b);if(i<0)i=keys.length-1;const k=keys[i]
  if(y>=k.a||i===0){const q=k.b>k.a?clamp((y-k.a)/(k.b-k.a)):0,A=pose(k.id,q);blend(A,A,0);look(k.id,k.id,0);here=k.id}
  else{const j=keys[i-1],t=(y-j.b)/(k.a-j.b),e=ss(t);blend(pose(j.id,1),pose(k.id,0),e);look(j.id,k.id,e);here=t<.5?j.id:k.id}}

// ---------- which films run, and the colour they throw
const cv=document.createElement('canvas');cv.width=8;cv.height=8;const cx=cv.getContext('2d',{willReadFrequently:true})
const fr2=new T.Frustum(),pm=new T.Matrix4(),tmp=V(),MAXV=phone?3:6;let lastPick=0,lit=[],rot=0
const wpos=p=>tmp.copy(p.at)
const choose=()=>{pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr2.setFromProjectionMatrix(pm);const a=[]
  for(const p of panels){if(!p.mesh.visible)continue;wpos(p);const d=tmp.distanceTo(cam.position);if(d<p.reach+34)p.need();if(p===END){if(d<60)a.push([d,p]);continue}if(d<p.reach&&fr2.intersectsObject(p.mesh))a.push([d/p.size,p])}
  a.sort((x,y)=>x[0]-y[0]);const l=a.slice(0,MAXV).map(x=>x[1]);for(const p of panels)if(!l.includes(p))p.stop();if(!document.hidden)l.forEach(p=>p.play());lit=a.slice(0,3).map(x=>x[1])}
const sample=()=>{const p=lit[rot++%Math.max(1,lit.length)];if(!p?.ready||!p.seen||p.vid.readyState<2)return;try{cx.drawImage(p.vid,0,0,8,8)}catch{return}const d=cx.getImageData(0,0,8,8).data;let r=0,g=0,b=0;for(let i=0;i<256;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}if(r+g+b>0)p.seen=true;p.base.setRGB(r/16320,g/16320,b/16320,T.SRGBColorSpace)}
// a screen keeps its still picture until the browser really hands over film pixels, so it can never go black
const peek=p=>{if(p.vid.readyState<2||U.time.value-(p.pk||0)<.15)return;p.pk=U.time.value;try{cx.drawImage(p.vid,0,0,8,8);if(cx.getImageData(0,0,8,8).data.some((x,i)=>i%4<3&&x>0))p.seen=true}catch{}}
const hsl={},uiC=C('#ffb36b');let uiT=0
const tint=t=>{if(t-uiT<120)return;uiT=t;const p=lit[0];if(!p)return;const c=p===END?C('#dfe6f5'):p.col;c.getHSL(hsl,T.SRGBColorSpace);const u=C().setHSL(hsl.h,clamp(hsl.s*2,.42,.9),.76,T.SRGBColorSpace);uiC.lerp(u,here==='hero'?.07:.22);document.documentElement.style.setProperty('--lit','#'+uiC.getHexString())}

// ---------- pointer
const ray=new T.Raycaster(),m2=new T.Vector2();let hot=null
const free=e=>!e.target.closest('a,button,input,select,textarea,nav,header,footer')
const hit=e=>{m2.set(e.clientX/W*2-1,1-e.clientY/H*2);ray.setFromCamera(m2,cam);const h=ray.intersectObjects(panels.filter(p=>F[p.slug]?.p&&(p.strip?here==='strip':p.id===here)).map(p=>p.mesh),false).find(x=>x.distance>3&&x.distance<46);return h?.object.userData.panel}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;{hot=free(e)?hit(e):null;document.documentElement.classList.toggle('hot',!!hot)
  const t=$('#tip');if(hot){t.textContent=F[hot.slug].t;t.style.transform=`translate(${clamp(e.clientX+18,8,innerWidth-t.offsetWidth-12)}px,${e.clientY+20}px)`;t.classList.add('on')}else t.classList.remove('on')}}},{passive:true})
document.addEventListener('click',e=>{if(!free(e)||getSelection().toString())return;const p=hit(e);if(p)location.href=`${ROOT}work/${p.slug}/`})

// ---------- loop
let cut=null,cutK=1,was='';const route=$$('.route a')
const jump=id=>{const k=keys.find(k=>k.id===id);if(!k)return;const y=k.a+(k.b-k.a)*.35;if(Math.abs(y-(cut?cut.y:scrollY))<innerHeight*2.6&&!cut)scrollTo({top:y,behavior:'smooth'});else cut={y}}
let last=0,acc=0,cnt=0,raf=0,slow=0
const frame=t=>{raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||.016);last=t;U.time.value+=dt
  sm+=(scrollY-sm)*(1-Math.exp(-dt*7));if(Math.abs(scrollY-sm)<.2)sm=scrollY;px+=(mx-px)*(1-Math.exp(-dt*3));py+=(my-py)*(1-Math.exp(-dt*3))
  place(sm);boot=Math.min(1,boot+dt/2.2);const lamp=boot<.18?0:boot<.24?.5:boot<.3?.15:ss((boot-.3)/.6)
  cam.position.copy(now.p);const r=tmp.subVectors(now.l,now.p).normalize().cross(cam.up.set(0,1,0));cam.position.addScaledVector(r,px*.45);cam.position.y=Math.max(.8,cam.position.y-py*.22);cam.lookAt(now.l)
  cam.fov=FOV();cam.setViewOffset(W,H,now.sx*W,now.sy*H,W,H);cam.updateMatrixWorld()
  sky.position.copy(cam.position);floor.position.set(cam.position.x,0,cam.position.z)
  for(const m of reels)m.rotation.x-=dt*1.5*lamp
  beam.material.uniforms.gain.value=lamp*(.94+.06*Math.sin(t*.031)*Math.sin(t*.017));const tail=cam.position.z<-420;rig.position.z=tail?END.at.z+30:0;rig.visible=tail||cam.position.z>-34;beam.material.uniforms.white.value=tail?1:0
  HERO.on=lamp
  for(const[m,z,d]of sets)m.visible=Math.abs(cam.position.z-z)<d
  if(t-lastPick>160){lastPick=t;choose()}sample()
  for(const p of panels){const u=p.mat.uniforms;if(p.ready&&!p.seen)peek(p);if(p.ready&&p.seen){p.live=Math.min(1,p.live+dt*3);u.k.value=p.live}{if(p.id&&p!==HERO){const near=here===p.id;p.glow+=((near?1:p===END?.02:.07)-p.glow)*(1-Math.exp(-dt*(near?3.2:2.4)));p.on=p.glow}u.on.value=p.on}p.col.lerp(p.base,1-Math.exp(-dt*5))}
  for(let i=0;i<3;i++){const p=lit[i],k=1-Math.exp(-dt*4),c=U.lc.value[i],q=U.lp.value[i];if(p){wpos(p);if(U.lp.value[i].distanceToSquared(tmp)>400)c.multiplyScalar(1-k*2);if(c.r+c.g+c.b<.02||q.distanceToSquared(tmp)<400)q.copy(tmp);const s=(p===END?1.5:1.25)*(p.on||0)*clamp(p.size/12,.3,1.4);c.r=mix(c.r,p.col.r*s,k);c.g=mix(c.g,p.col.g*s,k);c.b=mix(c.b,p.col.b*s,k)}else c.multiplyScalar(1-k)
    pl[i].position.copy(q);pl[i].color.copy(c);pl[i].intensity=140}
  tint(t);words()
  // reflection: camera mirrored in the floor, picture flipped back in the shader
  mir.position.set(cam.position.x,-cam.position.y,cam.position.z);const f=cam.getWorldDirection(V()),up=V(0,1,0).applyQuaternion(cam.quaternion);mir.up.set(up.x,-up.y,up.z);mir.lookAt(mir.position.x+f.x,mir.position.y-f.y,mir.position.z+f.z);mir.updateMatrixWorld();mir.projectionMatrix.copy(cam.projectionMatrix);mir.projectionMatrix.elements[8]*=-1;mir.projectionMatrixInverse.copy(mir.projectionMatrix).invert()
  floor.visible=dust.visible=false;gl.setRenderTarget(RM);gl.render(scene,mir);floor.visible=dust.visible=true
  gl.setRenderTarget(MAIN);gl.render(scene,cam)
  mB.uniforms.t.value=MAIN.texture;pass(mB,B1);blur(B1,B2,W*ratio/4,H*ratio/4);mG.uniforms.t.value=B1.texture;mG.uniforms.d.value.set(0,0);pass(mG,C1);blur(C1,C2,W*ratio/16,H*ratio/16);blur(C1,C2,W*ratio/24,H*ratio/24)
  if(cut){cutK=Math.max(0,cutK-dt*6);if(!cutK){scrollTo(0,cut.y);sm=cut.y;cut=null}}else cutK=Math.min(1,cutK+dt*3);mO.uniforms.fade.value=ss(boot*2.4)*cutK;pass(mO,null)
  // keep it smooth: drop resolution before dropping frames
  if(boot>=1&&!document.hidden){acc+=dt;if(++cnt===50){const a=acc/50;slow=a>.021?slow+1:0;if(slow>1&&ratio>.5){ratio=Math.max(.5,ratio*.8);slow=0;resize()}acc=cnt=0}}
}
const words=()=>{if(here!==was){was=here;for(const a of route){const on=a.dataset.go===here;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const b=a.parentElement,q=a.getBoundingClientRect(),w=b.getBoundingClientRect();b.scrollBy({left:q.left+q.width/2-w.left-w.width/2,behavior:'smooth'})}}}for(const k of keys){if(!k.say)continue;const v=innerHeight,o=clamp(Math.min((scrollY-k.a+v*.42)/(v*.3),(k.b+v*.42-scrollY)/(v*.3))),q=k.id==='hero'&&scrollY<=k.b?1:k.id==='end'&&scrollY>=k.a?1:o;if(q!==k.o){k.o=q;k.say.style.opacity=q;k.say.style.visibility=q<.02?'hidden':''}}}
resize()
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(canvas.clientWidth!==W||Math.abs(canvas.clientHeight-H)>120||!phone)resize();else measure()},120)});addEventListener('load',measure);document.fonts?.ready.then(()=>{arrange();measure()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;panels.forEach(p=>p.vid?.pause())}else if(!raf){last=performance.now();panels.forEach(p=>p.vid?.play().catch(()=>{}));raf=requestAnimationFrame(frame)}})
canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(raf);document.documentElement.classList.remove('deep')})
addEventListener('pagehide',()=>panels.forEach(p=>p.stop()))
raf=requestAnimationFrame(frame)
return{jump,stats:()=>({ratio,here,playing:panels.filter(p=>p.ready).length,calls:gl.info.render.calls,sm})}
}
