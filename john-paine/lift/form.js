/* Lift: one continuous body for the whole site.
   Any element with data-shape is a stage; the body is always pinned to the nearest one and morphs between them.
   Two canvases sit either side of the page's type, so strands with positive depth pass in front of letters. */
(()=>{
const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const NAMES=['knot','ring','ribbon','arch','orbit','braid','coil'];
const EXT=[1.86,1.5,2.42,1.5,2.3,2.75,1.62],TALL=[1.86,1.5,1.05,1.5,1.3,1.1,1.62],FREE=[1,.1,.32,.18,.28,.2,.9];
const mq=matchMedia('(prefers-reduced-motion: reduce)'),still=()=>mq.matches||root.classList.contains('still');
const PAL=`const vec3 V=vec3(.275,.2,.92),C=vec3(.137,.804,1.),M=vec3(.706,1.,.816),O=vec3(1.,.44,.18),K=vec3(1.,.196,.525);`;
const VS=`#version 300 es
precision highp float;
in vec2 a;uniform float w[7],T,fat,grow,pulse,hot,turns,wire;uniform mat3 rot;uniform vec2 pos,size,mouse;
out vec3 n,o;out float s,cz,occ;
const float PI=3.14159265;
vec3 P(float t){vec3 p=vec3(0.);
 if(w[0]>.001){float q=1.+.47*cos(3.*t);p+=w[0]*vec3(q*cos(2.*t),q*sin(2.*t),.54*sin(3.*t));}
 if(w[1]>.001){float q=1.22+.1*cos(3.*t+T*.2);p+=w[1]*vec3(q*cos(2.*t),q*sin(2.*t),.13*sin(3.*t+T*.2));}
 if(w[2]>.001)p+=w[2]*vec3(2.05*sin(t),.66*sin(2.*t+.22*sin(T*.5)),.62*exp(-6.5*(1.-cos(t+.13)))-.35-.12*(1.-cos(t))*.5);
 if(w[3]>.001){float an=1.5708+1.72*cos(t),R=1.12+.23*sin(t);p+=w[3]*vec3(cos(an)*R,sin(an)*R*1.12-.15,0.);}
 if(w[4]>.001){float c=cos(t),d=sin(t);p+=w[4]*vec3(2.08*c,-.36*d-.2*c+.05*sin(2.*t+T*.4),.7*d-.06);}
 if(w[5]>.001)p+=w[5]*vec3(2.5*cos(t),.52*sin(3.*t+.18*sin(T*.45))*(1.-.18*cos(2.*t)),.4*cos(3.*t*1.+1.1)*sin(t)-.13);
 if(w[6]>.001){float q=1.14+.25*cos(turns*t+T*.35);p+=w[6]*vec3(q*cos(t),q*sin(t),.25*sin(turns*t+T*.35));}
 return p;}
void main(){float t=a.x,e=.01;vec3 p=P(t),d=normalize(P(t+e)-P(t-e));vec3 N=normalize(cross(d,vec3(.0001,0,1))),B=cross(d,N);
 float r=w[0]*.3+w[1]*.135+w[2]*.25+w[3]*.27+w[4]*.13+w[5]*.155+w[6]*wire;
 r*=1.+(w[0]*.3+w[2]*.3+w[4]*.18+w[5]*.2+w[1]*.1+w[3]*.1)*sin(t+T*.35);
 float u=t/(2.*PI),k=abs(fract(u-.5+.5)-.5)*2.;
 r*=1.+.42*exp(-pow((k-pulse*1.25)/.09,2.))*exp(-pulse*1.6)*step(.0001,pulse);
 float cap=clamp((grow*1.08-k)/.07,0.,1.);r*=sqrt(1.-(1.-cap)*(1.-cap));
 vec3 m=cos(a.y)*N+sin(a.y)*B;
 float oc=0.;if(fat<1.05){for(int i=0;i<18;i++){float q=float(i)*.349066+.17;float gap=abs(fract((q-t)/(2.*PI)+.5)-.5);if(gap<.09)continue;vec3 v=P(q)-(p+m*r);float L=length(v);oc+=max(0.,dot(m,v/L)+.1)*exp(-L*L*3.4);}}
 occ=clamp(oc*(.55-.33*w[3]),0.,.82);
 o=p+m*r;s=u;cz=p.z-w[0]*.455;vec3 q=rot*(p+m*r*mix(fat,min(fat,1.3),max(w[3],w[6])));
 vec2 dm=q.xy-mouse;float f=exp(-dot(dm,dm)*2.6)*hot;q.xy+=normalize(dm+.0001)*f*.2;q.z+=f*.3;
 n=normalize(rot*m+vec3(dm*f*.7,0.));
 gl_Position=vec4(pos+q.xy*size/(1.-q.z*.12),-q.z*.2,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 n,o;in float s,cz,occ;uniform float T,glow,front,prog,gauge,hue,alpha,cut,dir,side;out vec4 c;${PAL}
vec3 field(vec3 q){float ch=cos(hue),sh=sin(hue);q.xy=mat2(ch,sh,-sh,ch)*q.xy;float k=1.5;
 vec3 d0=q-vec3(-1.05,.5+.25*sin(T*.4),.1),d1=q-vec3(.95+.2*sin(T*.31),.85,.2),d2=q-vec3(1.,-.55+.25*cos(T*.37),0.),d3=q-vec3(-.1,-1.1,.3),d4=q-vec3(-1.15+.2*cos(T*.29),-.55,-.1),d5=q-vec3(0.,.1+.9*sin(T*.21),-.4);
 float a=exp(-k*dot(d0,d0)),b=exp(-k*dot(d1,d1)),e=exp(-k*dot(d2,d2)),f=exp(-k*dot(d3,d3)),h=exp(-k*dot(d4,d4)),i=exp(-k*dot(d5,d5))*.55;
 vec3 Y=vec3(1.,.77,.2);float W=a+b+e+f+h+i+.0008;return (a*C+b*O+e*K+f*V+h*(V*.55+C*.45)+i*mix(M,Y,.45)+.0008*K)/W;}
float box(vec2 p,vec2 c,vec2 b,float r){vec2 d=abs(p-c)-b;return 1.-smoothstep(0.,r,length(max(d,0.)));}
void main(){vec3 N=normalize(n);float z=clamp(N.z,0.,1.);
 float vis=front>.5?smoothstep(-.03,.07,cz):1.;if(vis<.004)discard;
 vec3 sc=vec3(.86,1.,1.);
 if(glow>.5){float g=pow(z,3.6)*.16;vec3 k=field(o*.9);c=vec4(k*g,g)*vis*alpha;return;}
 vec3 k=field(o*sc+N*.42);
 float rim=pow(1.-z,2.3),l=.5+.5*dot(N,normalize(vec3(-.45,.8,.55)));
 k=mix(k,field(o.yxz*1.1-N*.8),rim*.55);
 k*=mix(.84,1.12,smoothstep(.05,.95,l));
 vec3 deep=k*k*vec3(.62,.5,.82);k=mix(k,deep,occ);
 /* lacquer: two soft lamps and a horizon, reflected */
 vec3 R=reflect(vec3(0.,0.,-1.),N);float fr=.05+.75*pow(1.-z,4.);
 float lamp=box(R.xy,vec2(-.42,.66),vec2(.2,.1),.34)*.75+box(R.xy,vec2(.62,.3),vec2(.03,.24),.26)*.4;
 float hz=smoothstep(-.9,.7,R.y);vec3 env=mix(vec3(.55,.42,1.),vec3(1.,.98,.95),hz);
 k+=env*fr*.42*(1.-occ);k=mix(k,vec3(1.,.99,.97),lamp*(.5+.4*fr)*(1.-occ*.9));
 vec3 film=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+z*1.1+o.x*.12));k=mix(k,k*(.72+.56*film),.3*rim+.05);
 float al=smoothstep(0.,.18,z);
 if(gauge>.01){float an=fract(atan(o.x,o.y)/6.283185+1.);float g=prog>1.?0.:max(smoothstep(prog-.022,prog+.022,an),1.-smoothstep(0.,.022,an));g*=gauge;
  float lum=dot(k,vec3(.3,.5,.2));k=mix(k,mix(vec3(.93,.92,1.),vec3(1.),lum)*(1.-occ*.22),g*.9);al*=1.-.42*g*(1.-rim*.6);}
 if(side>.01){float g=smoothstep(-.2,.2,(o.x-cut)*dir)*side;float lum=dot(k,vec3(.3,.5,.2));k=mix(k,mix(vec3(.93,.92,1.),vec3(1.),lum)*(1.-occ*.22),g*.9);al*=1.-.1*g;}
 k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.04;
 c=vec4(clamp(k,0.,1.),1.)*al*vis*alpha;}`;
const BV=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`;
const BF=`#version 300 es
precision highp float;in vec2 v;uniform float T,S,A,tint;uniform vec2 pt;out vec4 c;${PAL}
void main(){vec2 p=vec2(v.x*A,v.y+S*.35)+tint;p+=.22*vec2(sin(p.y*2.3+T*.13),cos(p.x*2.1-T*.11));p+=.12*vec2(sin(p.y*4.1-T*.17),cos(p.x*3.7+T*.1));
 vec2 dm=vec2((v.x-pt.x)*A,v.y-pt.y);p+=dm*.35*exp(-dot(dm,dm)*5.);
 float a=.5+.5*sin(p.x*1.7+p.y*1.1),d=.5+.5*sin(p.y*2.2-p.x*1.3+2.),e=.5+.5*sin(p.x*2.4-p.y*1.9+4.2),f=.5+.5*sin(p.y*1.4+p.x*.8+S*.6);
 vec3 W=vec3(1.),k=vec3(1.,.968,.922);k=mix(k,mix(W,C,.42),pow(a,2.6)*.85);k=mix(k,mix(W,K,.36),pow(d,3.4)*.8);k=mix(k,mix(W,M,.75),pow(e*f,2.2)*.8);k=mix(k,mix(W,O,.4),pow((1.-a)*e,3.)*.9);k=mix(k,mix(W,V,.26),pow(f*(1.-e),2.6)*.85);
 k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;c=vec4(k,1.);}`;
const make=(g,vs,fs)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(o));g.attachShader(p,o)}
  g.linkProgram(p);g.useProgram(p);const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const nm=g.getActiveUniform(p,i).name.replace('[0]','');u[nm]=g.getUniformLocation(p,nm)}return{g,p,u}};
const feed=(o,data)=>{const g=o.g;g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);const l=g.getAttribLocation(o.p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0)};
/* other scripts steer the body through this object */
const S=window.lift={prog:+(document.body.dataset.prog||.7),gauge:+(document.body.dataset.gauge||0),side:+(document.body.dataset.side||0),cut:+(document.body.dataset.cut||0),dir:1,turns:8,wire:.125};
const start=()=>{
const small=innerWidth<820,NU=small?300:420,NV=small?28:40,vb=[],ib=[];
for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++)vb.push((i/NU)*6.283185,j/NV*6.283185);
for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const q=i*(NV+1)+j,r=q+NV+1;ib.push(q,r,q+1,q+1,r,r+1)}
const body=cv=>{const g=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});if(!g)throw Error('webgl2');const o=make(g,VS,FS);o.cv=cv;feed(o,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ib),g.STATIC_DRAW);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);return o};
const back=body($('#form')),wash=$('#wash'),wg=wash.getContext('webgl2',{alpha:false}),bg=make(wg,BV,BF);feed(bg,[-1,-1,3,-1,-1,3]);
let front=null;if($$('[data-weave]').length)front=body($('#over'));
let W,H,dpr,cap=small?1.75:2,T=6,last=0,raf=0,mx=.5,my=.5,ox=0,oy=0,hot=0,hx=0,hy=0,pulse=0,grow=1,prog=1,cut=S.cut,dir=1,wire=.125,spin=0,slow=0,frames=0,frontOn=false;
/* arrive in the shape the last page left in */
let from=null,arrive=1;const box0={x:0,y:0,z:0};try{const s=JSON.parse(sessionStorage.lift||'null');if(s&&Date.now()-s.at<6000&&!still()){from=s;arrive=0;T=s.T;box0.x=s.x*innerWidth;box0.y=s.y*innerHeight;box0.z=s.z*Math.min(innerWidth,innerHeight)}else if(!still())grow=0}catch{if(!still())grow=0}
const hue=+(document.body.dataset.hue||0),tint=+(document.body.dataset.tint||0);
let stages=[];const scan=()=>{stages=$$('[data-shape]')};
let cur=null;
const size=()=>{const nw=innerWidth,nh=back.cv.clientHeight||innerHeight;if(nw===W&&nh===H&&back.cap===cap)return;W=nw;H=nh;back.cap=cap;dpr=Math.min(devicePixelRatio||1,cap);for(const o of[back,front])if(o){o.cv.width=W*dpr;o.cv.height=H*dpr;o.g.viewport(0,0,o.cv.width,o.cv.height)}wash.width=Math.ceil(W/3);wash.height=Math.ceil(H/3);wg.viewport(0,0,wash.width,wash.height);draw(0)};
const live=new Map;
const draw=dt=>{const w=[0,0,0,0,0,0,0];let x=0,y=0,z=0,f=0,sum=0,th=0,near=9,top=0;const A=[];
 for(const el of stages){if(!el.offsetParent&&getComputedStyle(el).position!=='fixed')continue;const r=el.getBoundingClientRect();if(!r.width)continue;const i=NAMES.indexOf(el.dataset.shape),cx=r.left+r.width/2,cy=r.top+r.height/2,away=Math.abs(cy-H/2)/H,a=Math.exp(-away*11);near=Math.min(near,Math.max(0,Math.abs(cy-H/2)-r.height/2)/H);
  let m=live.get(el);if(!m){m=[0,0,0,0,0,0,0];m[i]=1;live.set(el,m)}const e=dt?1-Math.exp(-dt*4.2):1;for(let j=0;j<7;j++)m[j]+=((j===i)-m[j])*e;
  let ex=0,ta=0,fr=0;for(let j=0;j<7;j++){ex+=m[j]*EXT[j];ta+=m[j]*TALL[j];fr+=m[j]*FREE[j]}
  const want=Math.min(r.width/2/ex,r.height/2/ta);m.z=m.z&&dt&&m.w===W?m.z+(want-m.z)*e:want;m.w=W;
  A.push([a,m,cx,cy,m.z,fr*(+el.dataset.free||1),'thread'in el.dataset?m[0]+m[6]:0]);sum+=a}
 if(!A.length)return;for(const[a,m,cx,cy,sz,fr,t0]of A){const q=a/sum;top=Math.max(top,q);th+=q*t0;x+=q*cx;y+=q*cy;z+=q*sz;f+=q*fr;for(let j=0;j<7;j++)w[j]+=q*m[j]}
 /* between far-apart stages it retreats, so it never drifts across copy */
 const far=Math.min(1,Math.max(0,(near-.2)/.28));z*=1-far*far*(3-2*far);const mix=Math.min(1,Math.max(0,(.97-top)/.3));const fade=1-mix*mix*(3-2*mix);{const m=A.find(q=>q[0]/sum===top);if(m){const k=1-fade;x+=(m[2]-x)*k;y+=(m[3]-y)*k;z+=(m[4]*(1-far*far*(3-2*far))-z)*k}}const pure=Math.min(1,Math.max(0,(top-.72)/.24));
 if(from){arrive=Math.min(1,arrive+dt/1.25);const e=1-Math.pow(1-arrive,3);x=box0.x+(x-box0.x)*e;y=box0.y+(y-box0.y)*e;z=box0.z+(z-box0.z)*e;for(let j=0;j<7;j++)w[j]=from.w[j]+(w[j]-from.w[j])*e;if(arrive>=1)from=null}
 cur={x:x/W,y:y/H,z:z/Math.min(W,H),w};
 grow=Math.min(1,grow+dt/1.9);const ge=1-Math.pow(1-grow,3);
 if(pulse>0){pulse+=dt;if(pulse>2.4)pulse=0}spin*=Math.exp(-dt*2.2);
 const e2=dt?1-Math.exp(-dt*3.4):1;prog+=(S.prog-prog)*e2;cut+=(S.cut-cut)*e2;dir+=(S.dir-dir)*e2;wire+=(S.wire-wire)*e2;
 ox+=((mx-.5)*2-ox)*.06;oy+=((my-.5)*2-oy)*.06;hot+=((hx>0?1:0)*.9-hot)*.08;
 const ax=(.42*Math.sin(T*.33)-.25+oy*.7)*f+oy*.1,ay=(.62*Math.sin(T*.27)+ox*.9)*f+ox*.1,az=(.5*Math.sin(T*.16)+spin)*f;
 const a=Math.cos(ax),sx=Math.sin(ax),e=Math.cos(ay),E=Math.sin(ay),c=Math.cos(az),Z=Math.sin(az),rot=[e*c,sx*E*c+a*Z,-a*E*c+sx*Z,-e*Z,-sx*E*Z+a*c,a*E*Z+sx*c,E,-sx*e,a*e];
 const on=z>14&&fade>.004&&y+z*3>0&&y-z*3<H,weave=w[2]+w[4]+w[5]+th;
 for(const o of[back,front]){if(!o)continue;const g=o.g,u=o.u,fr=o===front;if(fr&&(!on||weave<.03||pure<.01)){if(frontOn){g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);frontOn=false}continue}if(fr)frontOn=true;
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(!on)continue;
  g.uniform1fv(u.w,w);g.uniform1f(u.T,T);g.uniform1f(u.grow,ge);g.uniform1f(u.pulse,pulse);g.uniform1f(u.hot,hot);g.uniform1f(u.hue,hue);g.uniform1f(u.prog,prog>=.995?1.05:prog);g.uniform1f(u.gauge,w[1]*S.gauge);g.uniform1f(u.side,S.side*(w[3]+w[5]));g.uniform1f(u.cut,cut);g.uniform1f(u.dir,dir);g.uniform1f(u.turns,S.turns);g.uniform1f(u.wire,wire);g.uniform1f(u.front,fr?1:0);g.uniform1f(u.alpha,fr?Math.min(1,weave*1.6)*pure*fade:fade);
  g.uniform2f(u.mouse,(mx*W-x)/z,(y-my*H)/z);g.uniformMatrix3fv(u.rot,false,rot);g.uniform2f(u.pos,x/W*2-1,1-y/H*2);g.uniform2f(u.size,z/W*2,z/H*2);
  g.depthMask(false);g.disable(g.DEPTH_TEST);g.uniform1f(u.glow,1);if(!fr)for(const k of[2.5,1.75]){g.uniform1f(u.fat,k);g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}
  g.depthMask(true);g.enable(g.DEPTH_TEST);g.uniform1f(u.fat,1);g.uniform1f(u.glow,0);g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}
 const u=bg.u;wg.uniform1f(u.T,T);wg.uniform1f(u.S,scrollY/H);wg.uniform1f(u.A,W/H);wg.uniform1f(u.tint,tint);wg.uniform2f(u.pt,ox*.5+.5,.5-oy*.5);wg.drawArrays(wg.TRIANGLES,0,3)};
const loop=t=>{raf=0;const real=t-last,s=Math.min(.05,real/1000);last=t;T+=s;draw(s);
 /* ease resolution down on devices that can't hold the frame rate */
 if(++frames>40&&real<200){slow=slow*.95+real*.05;if(slow>26&&cap>1){cap=Math.max(1,cap-.4);frames=0;slow=0;size()}}
 if(!still()&&!document.hidden)raf=requestAnimationFrame(loop)};
const go=()=>{if(still()){grow=1;from=null;draw(0)}else if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}};
scan();size();const ro=new ResizeObserver(size);ro.observe(back.cv);go();
addEventListener('motion',go);mq.addEventListener('change',go);document.addEventListener('visibilitychange',go);
addEventListener('scroll',()=>{if(still())draw(0)},{passive:true});
addEventListener('pointermove',e=>{mx=e.clientX/W;my=e.clientY/H;hx=e.pointerType==='mouse'?1:0},{passive:true});
document.addEventListener('pointerleave',()=>{hx=0});
addEventListener('pointerdown',()=>{if(!still()){pulse=.001;spin+=.35}},{passive:true});
addEventListener('lift',e=>{if(e.detail==='scan')scan();if(!still()){pulse=.001;spin+=.6}else draw(0)});
addEventListener('pagehide',()=>{try{sessionStorage.lift=JSON.stringify({...cur,T,at:Date.now()})}catch{}});
};
try{start()}catch(e){console.warn('Static fallback:',e.message);root.classList.add('nogl')}
})();
