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
in vec2 a;uniform float w[7],T,fat,grow,pulse,hot,turns,wire,glow;uniform mat3 rot;uniform vec2 pos,size,mouse;uniform vec3 D[24];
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
/* elastic offset: a closed cubic spline through 24 sprung nodes */
vec3 E(float t){float k=fract(t/(2.*PI))*24.;int i=int(k);float f=k-float(i),g=1.-f;
 return (g*g*g*D[(i+23)%24]+(3.*f*f*f-6.*f*f+4.)*D[i%24]+(3.*g*g*g-6.*g*g+4.)*D[(i+1)%24]+f*f*f*D[(i+2)%24])/6.;}
void main(){float t=a.x,e=.01;vec3 p=P(t),el=E(t)*rot,d0=P(t+e)-P(t-e),d1=d0+(E(t+e)-E(t-e))*rot,d=normalize(d1);vec3 N=normalize(cross(d,vec3(.0001,0,1))),B=cross(d,N);
 float r=w[0]*.3+w[1]*.135+w[2]*.25+w[3]*.27+w[4]*.13+w[5]*.155+w[6]*wire;
 r*=1.+(w[0]*.3+w[2]*.3+w[4]*.18+w[5]*.2+w[1]*.1+w[3]*.1)*sin(t+T*.35);
 float u=t/(2.*PI),k=abs(fract(u-.5+.5)-.5)*2.;
 r*=1.+.42*exp(-pow((k-pulse*1.25)/.09,2.))*exp(-pulse*1.6)*step(.0001,pulse);
 r/=pow(max(1.,length(d1)/max(length(d0),1e-4)),.45);
 float cap=clamp((grow*1.08-k)/.07,0.,1.);r*=sqrt(1.-(1.-cap)*(1.-cap));
 vec3 m=cos(a.y)*N+sin(a.y)*B;
 float oc=0.;if(glow<.5){for(int i=0;i<18;i++){float q=float(i)*.349066+.17;float gap=abs(fract((q-t)/(2.*PI)+.5)-.5);if(gap<.09)continue;vec3 v=P(q)-(p+m*r);float L=length(v);oc+=max(0.,dot(m,v/L)+.1)*exp(-L*L*3.4);}}
 occ=clamp(oc*(.55-.33*w[3]),0.,.82);
 o=p+m*r;s=u;cz=p.z-w[0]*.455;vec3 q=rot*(p+el+m*r*mix(fat,min(fat,1.3),max(w[3],w[6])));
 vec2 dm=q.xy-mouse;float f=exp(-dot(dm,dm)*2.6)*hot;q.xy+=normalize(dm+.0001)*f*.2;q.z+=f*.3;
 n=normalize(rot*m+vec3(dm*f*.7,0.));
 gl_Position=vec4(pos+q.xy*size/(1.-q.z*.12),-q.z*.2,1.);}`;
const WASH=`uniform float S,A,tint;uniform vec2 pt;
vec3 wash(vec2 v,float S,float tint,float zoom){vec2 p=vec2(v.x*A,v.y);p=(p-vec2(A*.5,.5))*zoom+vec2(A*.5,.5);p.y+=S*.35;p+=tint;p+=.22*vec2(sin(p.y*2.3+T*.13),cos(p.x*2.1-T*.11));p+=.12*vec2(sin(p.y*4.1-T*.17),cos(p.x*3.7+T*.1));
 vec2 dm=vec2((v.x-pt.x)*A,v.y-pt.y);p+=dm*.35*exp(-dot(dm,dm)*5.);
 float a=.5+.5*sin(p.x*1.7+p.y*1.1),d=.5+.5*sin(p.y*2.2-p.x*1.3+2.),e=.5+.5*sin(p.x*2.4-p.y*1.9+4.2),f=.5+.5*sin(p.y*1.4+p.x*.8+S*.6);
 vec3 W=vec3(1.),k=vec3(1.,.968,.922);k=mix(k,mix(W,C,.42),pow(a,2.6)*.85);k=mix(k,mix(W,K,.36),pow(d,3.4)*.8);k=mix(k,mix(W,M,.75),pow(e*f,2.2)*.8);k=mix(k,mix(W,O,.4),pow((1.-a)*e,3.)*.9);return mix(k,mix(W,V,.26),pow(f*(1.-e),2.6)*.85);}`;
const FS=`#version 300 es
precision highp float;in vec3 n,o;in float s,cz,occ;uniform float T,glow,front,prog,gauge,hue,alpha,cut,dir,side,glass,metal,bend,ray;uniform vec3 res;uniform vec4 lens;uniform sampler2D txt;out vec4 c;${PAL}${WASH}
/* page lettering in css pixels, y down: red sits under the form canvas, green above it */
float ink(vec2 p){if(lens.z<1.)return 0.;vec2 u=(p-lens.xy)/lens.zw;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;vec4 k=texture(txt,u);return front>.5?max(k.r,k.g):k.r;}
vec3 field(vec3 q){float ch=cos(hue),sh=sin(hue);q.xy=mat2(ch,sh,-sh,ch)*q.xy;float k=1.5;
 vec3 d0=q-vec3(-1.05,.5+.25*sin(T*.4),.1),d1=q-vec3(.95+.2*sin(T*.31),.85,.2),d2=q-vec3(1.,-.55+.25*cos(T*.37),0.),d3=q-vec3(-.1,-1.1,.3),d4=q-vec3(-1.15+.2*cos(T*.29),-.55,-.1),d5=q-vec3(0.,.1+.9*sin(T*.21),-.4);
 float a=exp(-k*dot(d0,d0)),b=exp(-k*dot(d1,d1)),e=exp(-k*dot(d2,d2)),f=exp(-k*dot(d3,d3)),h=exp(-k*dot(d4,d4)),i=exp(-k*dot(d5,d5))*.55;
 vec3 Y=vec3(1.,.77,.2);float W=a+b+e+f+h+i+.0008;return (a*C+b*O+e*K+f*V+h*(V*.55+C*.45)+i*mix(M,Y,.45)+.0008*K)/W;}
float box(vec2 p,vec2 c,vec2 b,float r){vec2 d=abs(p-c)-b;return 1.-smoothstep(0.,r,length(max(d,0.)));}
void main(){vec3 N=normalize(n);float z=clamp(N.z,0.,1.);
 float vis=front>.5?smoothstep(-.03,.07,cz):1.;if(vis<.004)discard;
 vec3 sc=vec3(.86,1.,1.);
 if(ray>.5){float h=ray-1.;vec3 k=h<.5?K:h<1.5?vec3(1.,.86,.25):vec3(.1,.78,1.);float g=pow(z,2.)*(h<.5?.3:.42)*glass;c=vec4(k*g,g)*alpha;return;}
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
 /* glass: a solid rod bends whatever is behind it, a little differently per colour */
 if(glass>.01){vec2 px=vec2(gl_FragCoord.x/res.z,res.y-gl_FragCoord.y/res.z);vec2 b=vec2(-N.x,N.y)*bend*(.22+1.1*pow(1.-z,1.5));
  vec2 q=px+b;vec3 g=wash(vec2(q.x/res.x,1.-q.y/res.y),S,tint,1.);vec3 L=vec3(ink(px+b*.8),ink(q),ink(px+b*1.24))*.92;g=mix(g,vec3(.063,.063,.075),L);
  vec3 kv=field(o*sc+N*.5);float edge=1.-z,body=.16+1.05*pow(edge,.9);vec3 dye=mix(kv,kv*kv,.55);
  g=mix(g,g*(dye*1.18+.05),min(body,1.));g=mix(g,dye,min(.9,.1+.62*pow(edge,1.6)+.3*occ));
  g=mix(g,dye*dye*.8,.55*smoothstep(.55,.8,edge)*smoothstep(1.,.86,edge));
  float back=pow(clamp(dot(N.xy,normalize(vec2(.5,-.8))),0.,1.),2.)*smoothstep(1.,.45,z);g=mix(g,mix(kv,vec3(1.),.62),back*.62);
  g=mix(g,vec3(1.),pow(1.-z,5.)*.55);g=mix(g,vec3(1.),lamp*.95);
  vec3 fm=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+z*1.7+s*3.));g=mix(g,g*(.7+.62*fm),.55*rim);
  k=mix(k,g,glass);}
 /* liquid metal: a bright sky and a coloured floor meeting at a moving horizon */
 if(metal>.01){vec3 q=normalize(N+.1*vec3(sin(o.y*4.+T*.7),cos(o.x*3.1-T*.6),0.));vec3 r=reflect(vec3(0.,0.,-1.),q);float y=r.y+.16*sin(r.x*2.6+o.x*1.4+T*.45);
  vec3 f1=field(vec3(r.x*1.1,abs(y)*1.2-.2,.1)+o*.55),f2=field(o.yxz-r*.8);
  vec3 m=mix(f1*f1*vec3(.42,.3,.62),mix(f2,vec3(1.),.12),smoothstep(-.02,-.75,y));m=mix(m,mix(vec3(1.,.99,.97),f1,.3),smoothstep(-.015,.06,y));m=mix(m,f1*1.02,smoothstep(.16,.62,y));m=mix(m,vec3(1.),smoothstep(.74,.9,y)*.85);
  m=mix(m,f2*1.08,rim*.6);m*=1.-occ*.35;k=mix(k,m,metal);}
 if(gauge>.01){float an=fract(atan(o.x,o.y)/6.283185+1.);float g=prog>1.?0.:max(smoothstep(prog-.022,prog+.022,an),1.-smoothstep(0.,.022,an));g*=gauge;
  float lum=dot(k,vec3(.3,.5,.2));k=mix(k,mix(vec3(.93,.92,1.),vec3(1.),lum)*(1.-occ*.22),g*.9);al*=1.-.42*g*(1.-rim*.6);}
 if(side>.01){float g=smoothstep(-.2,.2,(o.x-cut)*dir)*side;float lum=dot(k,vec3(.3,.5,.2));k=mix(k,mix(vec3(.93,.92,1.),vec3(1.),lum)*(1.-occ*.22),g*.9);al*=1.-.1*g;}
 k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.04;
 c=vec4(clamp(k,0.,1.),1.)*al*vis*alpha;}`;
const BV=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`;
const BF=`#version 300 es
precision highp float;in vec2 v;uniform float T;uniform vec4 gate;uniform float warp;out vec4 c;${PAL}${WASH}
/* gate: x radius in heights, y tint and z scroll of the page on the other side */
void main(){vec3 k=wash(v,S,tint,1.-.3*warp);if(gate.x>0.){vec2 d=vec2((v.x-.5)*A,v.y-.5);float i=smoothstep(gate.x+.004,gate.x-.004,length(d));if(i>0.)k=mix(k,wash(v,gate.z,gate.y,1.6-.6*gate.w),i);}
 k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;c=vec4(k,1.);}`;
const make=(g,vs,fs)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(g.getShaderInfoLog(o));g.attachShader(p,o)}
  g.linkProgram(p);g.useProgram(p);const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const nm=g.getActiveUniform(p,i).name.replace('[0]','');u[nm]=g.getUniformLocation(p,nm)}return{g,p,u}};
const feed=(o,data)=>{const g=o.g;g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);const l=g.getAttribLocation(o.p,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0)};
/* other scripts steer the body through this object */
const S=window.lift={};const adopt=()=>{const d=document.body.dataset;Object.assign(S,{prog:+(d.prog||.7),gauge:+(d.gauge||0),side:+(d.side||0),cut:+(d.cut||0),dir:1,turns:8,wire:.125,hue:+(d.hue||0),tint:+(d.tint||0)})};adopt();S.still=still;
const start=()=>{
const small=innerWidth<820,NU=small?300:420,NV=small?28:40,vb=[],ib=[];
for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++)vb.push((i/NU)*6.283185,j/NV*6.283185);
for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const q=i*(NV+1)+j,r=q+NV+1;ib.push(q,r,q+1,q+1,r,r+1)}
const body=cv=>{const g=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true});if(!g)throw Error('webgl2');const o=make(g,VS,FS);o.cv=cv;feed(o,vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ib),g.STATIC_DRAW);g.enable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);return o};
const back=body($('#form')),wash=$('#wash'),wg=wash.getContext('webgl2',{alpha:false}),bg=make(wg,BV,BF);feed(bg,[-1,-1,3,-1,-1,3]);
let front=body($('#over'));
let W,H,dpr,cap=small?1.75:2,T=6,last=0,raf=0,mx=.5,my=.5,ox=0,oy=0,hot=0,hx=0,hy=0,pulse=0,grow=1,prog=1,cut=S.cut,dir=1,wire=.125,spin=0,slow=0,frames=0,frontOn=false;
/* arrive in the shape the last page left in */
let from=null,arrive=1;const box0={x:0,y:0,z:0};try{const s=JSON.parse(sessionStorage.lift||'null');if(s&&Date.now()-s.at<6000&&!still()){from=s;arrive=0;T=s.T;box0.x=s.x*innerWidth;box0.y=s.y*innerHeight;box0.z=s.z*Math.min(innerWidth,innerHeight)}else if(!still())grow=0}catch{if(!still())grow=0}
let hue=S.hue;
/* ---- soft body: 24 nodes on springs, plus a loose spring for the whole form ---- */
const NN=24,D=new Float32Array(NN*3),DV=new Float32Array(NN*3),B={x:0,y:0,vx:0,vy:0,yaw:0,pit:0,vyaw:0,vpit:0};
let grab=null,pose=null,mousePx=null,over=false,kick=0,lastScroll=scrollY;
const PI=Math.PI,TAU=PI*2,{sin,cos,exp,abs,min,max,hypot}=Math;
const P=(t,w)=>{let x=0,y=0,z=0,q;const g=S.turns;
 if(w[0]>.001){q=1+.47*cos(3*t);x+=w[0]*q*cos(2*t);y+=w[0]*q*sin(2*t);z+=w[0]*.54*sin(3*t)}
 if(w[1]>.001){q=1.22+.1*cos(3*t+T*.2);x+=w[1]*q*cos(2*t);y+=w[1]*q*sin(2*t);z+=w[1]*.13*sin(3*t+T*.2)}
 if(w[2]>.001){x+=w[2]*2.05*sin(t);y+=w[2]*.66*sin(2*t+.22*sin(T*.5));z+=w[2]*(.62*exp(-6.5*(1-cos(t+.13)))-.35-.06*(1-cos(t)))}
 if(w[3]>.001){const a=1.5708+1.72*cos(t),R=1.12+.23*sin(t);x+=w[3]*cos(a)*R;y+=w[3]*(sin(a)*R*1.12-.15)}
 if(w[4]>.001){const c=cos(t),d=sin(t);x+=w[4]*2.08*c;y+=w[4]*(-.36*d-.2*c+.05*sin(2*t+T*.4));z+=w[4]*(.7*d-.06)}
 if(w[5]>.001){x+=w[5]*2.5*cos(t);y+=w[5]*.52*sin(3*t+.18*sin(T*.45))*(1-.18*cos(2*t));z+=w[5]*(.4*cos(3*t+1.1)*sin(t)-.13)}
 if(w[6]>.001){q=1.14+.25*cos(g*t+T*.35);x+=w[6]*q*cos(t);y+=w[6]*q*sin(t);z+=w[6]*.25*sin(g*t+T*.35)}
 return[x,y,z]};
/* where a point of the centre line sits on screen right now */
const at=t=>{const{w,rot:R,x,y,z}=pose,p=P(t,w),k=((t/TAU*NN)%NN+NN)%NN,i=Math.floor(k),f=k-i,j=(i+1)%NN,d=n=>D[i*3+n]*(1-f)+D[j*3+n]*f;
 const X=R[0]*p[0]+R[3]*p[1]+R[6]*p[2]+d(0),Y=R[1]*p[0]+R[4]*p[1]+R[7]*p[2]+d(1),Z=R[2]*p[0]+R[5]*p[1]+R[8]*p[2]+d(2),q=1/(1-Z*.12);return[x+X*z*q,y-Y*z*q,Z]};
const RAD=[.3,.135,.25,.27,.13,.155,.125];
const pick=(px,py,pad)=>{if(!pose||!pose.on||grow<.6||S.gate)return null;let best=1e9,bt=0,bz=-9;const rad=max(pose.w.reduce((a,v,i)=>a+v*RAD[i],0)*pose.z,14)+pad;
 for(let i=0;i<144;i++){const t=i/144*TAU,p=at(t),d=hypot(p[0]-px,p[1]-py);if(d<rad&&(p[2]>bz+.15||d<best)){best=d;bt=t;bz=p[2]}}return best<rad?bt:null};
const spring=dt=>{const n=2,h=dt/n;for(let s=0;s<n;s++){let gx=0,gy=0,gi=-9;
  if(grab&&grab.on){const p=at(grab.t);gx=max(-2.4,min(2.4,(grab.x-p[0])/pose.z));gy=max(-2.4,min(2.4,(p[1]-grab.y)/pose.z));gi=grab.t/TAU*NN}
  for(let i=0;i<NN;i++){const a=(i+NN-1)%NN*3,b=(i+1)%NN*3,k=i*3;let pull=0;if(gi>-9){let d=abs(i-gi);d=min(d,NN-d);pull=exp(-d*d/3.4)}
   const wob=kick*(.5+.5*sin(i*TAU/NN*2+1));
   for(let c=0;c<3;c++){let f=-64*D[k+c]-4.6*DV[k+c]+430*(D[a+c]+D[b+c]-2*D[k+c])+2.4*(DV[a+c]+DV[b+c]-2*DV[k+c]);
    if(pull&&c<2)f+=pull*((c?gy:gx)*620-DV[k+c]*22);if(c===1)f+=wob;DV[k+c]=max(-16,min(16,DV[k+c]+f*h))}}
  for(let i=0;i<NN*3;i++)D[i]=max(-2.6,min(2.6,D[i]+DV[i]*h));
  const tx=grab&&grab.on?(grab.x-grab.x0)*.34:0,ty=grab&&grab.on?(grab.y-grab.y0)*.34:0,k=grab&&grab.on?70:30,c=grab&&grab.on?13:3.4;
  B.vx+=((tx-B.x)*k-B.vx*c)*h;B.vy+=((ty-B.y)*k-B.vy*c)*h;B.x+=B.vx*h;B.y+=B.vy*h;
  B.vyaw+=(-9*B.yaw-1.5*B.vyaw+(grab&&grab.on?gx*7:0))*h;B.vpit+=(-9*B.pit-1.5*B.vpit-(grab&&grab.on?gy*7:0))*h;B.yaw+=B.vyaw*h;B.pit+=B.vpit*h}
 kick*=exp(-dt*9)};
/* ---- lettering behind the glass, redrawn only when the word itself changes ---- */
const tc=document.createElement('canvas'),tx=tc.getContext('2d');let host=null,hostKey='',lbox=[0,0,0,0];
const letters=el=>{const key=el?W+'|'+el.textContent:'';if(el===host&&key===hostKey)return;host=el;hostKey=key;if(!el){lbox=[0,0,0,0];return}
 const b=el.getBoundingClientRect(),glyphs=[],tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),rg=document.createRange();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(let n;n=tw.nextNode();){const p=n.parentElement;if(!p||!p.getClientRects().length)continue;const cs=getComputedStyle(p),fs=parseFloat(cs.fontSize);if(fs<40)continue;const up=!!p.closest('.on');
  for(let i=0;i<n.data.length;i++){if(/\s/.test(n.data[i]))continue;rg.setStart(n,i);rg.setEnd(n,i+1);const r=rg.getBoundingClientRect();if(!r.width)continue;glyphs.push([n.data[i],r.left,r.top,r.height,`${cs.fontWeight} ${fs}px "DM Sans",Arial,sans-serif`,up]);x0=min(x0,r.left);y0=min(y0,r.top);x1=max(x1,r.right);y1=max(y1,r.bottom)}}
 if(!glyphs.length){lbox=[0,0,0,0];return}
 x0-=20;y0-=20;x1+=20;y1+=20;const k=min(dpr,1.5,2048/(x1-x0),2048/(y1-y0));tc.width=Math.ceil((x1-x0)*k);tc.height=Math.ceil((y1-y0)*k);tx.setTransform(k,0,0,k,0,0);tx.globalCompositeOperation='lighter';tx.textBaseline='alphabetic';
 for(const[c,l,t,h,f,up]of glyphs){tx.font=f;const m=tx.measureText(c),A=m.fontBoundingBoxAscent,De=m.fontBoundingBoxDescent;tx.fillStyle=up?'#0f0':'#f00';tx.fillText(c,l-x0,t-y0+(h-A-De)/2+A)}
 lbox=[x0-b.left,y0-b.top,x1-x0,y1-y0];
 for(const o of[back,front]){const g=o.g;g.bindTexture(g.TEXTURE_2D,o.tex||(o.tex=g.createTexture()));g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,tc);for(const[a,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,v)}};
if(document.fonts)document.fonts.ready.then(()=>{hostKey='';if(still())draw(0)});
let stages=[];const scan=()=>{stages=$$('[data-shape]')};
let cur=null;
const size=()=>{const nw=innerWidth,nh=back.cv.clientHeight||innerHeight;if(nw===W&&nh===H&&back.cap===cap)return;W=nw;H=nh;back.cap=cap;dpr=Math.min(devicePixelRatio||1,cap);for(const o of[back,front])if(o){o.cv.width=W*dpr;o.cv.height=H*dpr;o.g.viewport(0,0,o.cv.width,o.cv.height)}wash.width=Math.ceil(W/3);wash.height=Math.ceil(H/3);wg.viewport(0,0,wash.width,wash.height);draw(0)};
const live=new WeakMap,ZERO=new Float32Array(NN*3);let tint=S.tint;
const draw=dt=>{const w=[0,0,0,0,0,0,0];let x=0,y=0,z=0,f=0,sum=0,th=0,near=9,top=0;const A=[];
 for(const el of stages){if(!el.offsetParent&&getComputedStyle(el).position!=='fixed')continue;const r=el.getBoundingClientRect();if(!r.width)continue;const i=NAMES.indexOf(el.dataset.shape),cx=r.left+r.width/2,cy=r.top+r.height/2,away=Math.abs(cy-H/2)/H,a=Math.exp(-away*11),keep=el;near=Math.min(near,Math.max(0,Math.abs(cy-H/2)-r.height/2)/H);
  let m=live.get(el);if(!m){m=[0,0,0,0,0,0,0];m[i]=1;live.set(el,m)}const e=dt?1-Math.exp(-dt*4.2):1;for(let j=0;j<7;j++)m[j]+=((j===i)-m[j])*e;
  let ex=0,ta=0,fr=0;for(let j=0;j<7;j++){ex+=m[j]*EXT[j];ta+=m[j]*TALL[j];fr+=m[j]*FREE[j]}
  const want=Math.min(r.width/2/ex,r.height/2/ta);m.z=m.z&&dt&&m.w===W?m.z+(want-m.z)*e:want;m.w=W;
  A.push([a,m,cx,cy,m.z,fr*(+el.dataset.free||1),'thread'in el.dataset?m[0]+m[6]:0,keep]);sum+=a}
 const gate=S.gate;if(!A.length&&!gate)return;let lead=null;if(!sum)sum=1;for(const[a,m,cx,cy,sz,fr,t0]of A){const q=a/sum;top=Math.max(top,q);th+=q*t0;x+=q*cx;y+=q*cy;z+=q*sz;f+=q*fr;for(let j=0;j<7;j++)w[j]+=q*m[j]}
 /* between far-apart stages it retreats, so it never drifts across copy */
 const far=Math.min(1,Math.max(0,(near-.2)/.28));z*=1-far*far*(3-2*far);const mix=Math.min(1,Math.max(0,(.97-top)/.3));const fade=1-mix*mix*(3-2*mix);{const m=A.find(q=>q[0]/sum===top);if(m){lead=m[7];const k=1-fade;x+=(m[2]-x)*k;y+=(m[3]-y)*k;z+=(m[4]*(1-far*far*(3-2*far))-z)*k}}const pure=Math.min(1,Math.max(0,(top-.72)/.24));
 if(from){arrive=Math.min(1,arrive+dt/1.25);const e=1-Math.pow(1-arrive,3);x=box0.x+(x-box0.x)*e;y=box0.y+(y-box0.y)*e;z=box0.z+(z-box0.z)*e;for(let j=0;j<7;j++)w[j]=from.w[j]+(w[j]-from.w[j])*e;if(arrive>=1)from=null}
 let em=0,fd=fade;
 /* flight: the form becomes a ring around the camera and the camera goes through it */
 if(gate){em=gate.e;if(!A.length||fade<.05||z<20){x=gate.x;y=gate.y;z=0}x+=(W/2-x)*em;y+=(H/2-y)*em;z+=(gate.z-z)*em;f*=1-em;fd=fade+(1-fade)*min(1,em*3);for(let j=0;j<7;j++)w[j]+=((j===1)-w[j])*em;grow=1}
 cur={x:x/W,y:y/H,z:z/Math.min(W,H),w};hue+=(S.hue-hue)*(dt?1-Math.exp(-dt*3):1);x+=B.x*(1-em);y+=B.y*(1-em);
 grow=Math.min(1,grow+dt/1.9);const ge=1-Math.pow(1-grow,3);
 if(pulse>0){pulse+=dt;if(pulse>2.4)pulse=0}spin*=Math.exp(-dt*2.2);
 const e2=dt?1-Math.exp(-dt*3.4):1;prog+=(S.prog-prog)*e2;cut+=(S.cut-cut)*e2;dir+=(S.dir-dir)*e2;wire+=(S.wire-wire)*e2;
 ox+=((mx-.5)*2-ox)*.06;oy+=((my-.5)*2-oy)*.06;hot+=((hx>0&&!grab&&!over?1:0)*.45-hot)*.08;
 const lo=1-em,ax=(.42*Math.sin(T*.33)-.25+oy*.7)*f+oy*.1*lo+B.pit*lo,ay=(.62*Math.sin(T*.27)+ox*.9)*f+ox*.1*lo+B.yaw*lo,az=(.5*Math.sin(T*.16)+spin)*f+(gate?gate.roll:0);
 const a=Math.cos(ax),sx=Math.sin(ax),e=Math.cos(ay),E=Math.sin(ay),c=Math.cos(az),Z=Math.sin(az),rot=[e*c,sx*E*c+a*Z,-a*E*c+sx*Z,-e*Z,-sx*E*Z+a*c,a*E*Z+sx*c,E,-sx*e,a*e];
 const on=z>14&&fd>.004&&y+z*3>0&&y-z*3<H,weave=(w[2]+w[4]+w[5]+th)*(gate?0:1);
 pose={w,rot,x,y,z,on:on&&fd>.6};if(dt)spring(dt);
 if(mousePx&&!grab&&dt){const h=mousePx.free&&pick(mousePx.x,mousePx.y,2)!==null;if(h!==over){over=h;root.classList.toggle('can-grab',h)}}
 letters(on&&!gate&&lead?lead.closest('.name,.sky,h1,h2'):null);let lr=[0,0,0,0];if(host&&lbox[2]){const b=host.getBoundingClientRect();lr=[b.left+lbox[0],b.top+lbox[1],lbox[2],lbox[3]]}
 const gl=min(1,(w[0]+w[3]*(1-S.side)+w[6]))*(1-em),me=min(1,w[2]+w[4]+w[5]*(1-S.side)+em),rpx=w.reduce((a,v,i)=>a+v*RAD[i],0)*z,sc=scrollY/H;
 for(const o of[back,front]){if(!o)continue;const g=o.g,u=o.u,fr=o===front;if(fr&&(!on||weave<.03||pure<.01)){if(frontOn){g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);frontOn=false}continue}if(fr)frontOn=true;
  g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);if(!on)continue;g.uniform3fv(u.D,em>.98?ZERO:D);g.uniform1f(u.glass,gl);g.uniform1f(u.metal,me);g.uniform1f(u.bend,rpx*.6);g.uniform3f(u.res,W,H,dpr);g.uniform4fv(u.lens,lr);g.uniform1f(u.S,sc);g.uniform1f(u.A,W/H);g.uniform1f(u.tint,tint);g.uniform2f(u.pt,ox*.5+.5,.5-oy*.5);g.uniform1f(u.ray,0);
  g.uniform1fv(u.w,w);g.uniform1f(u.T,T);g.uniform1f(u.grow,ge);g.uniform1f(u.pulse,pulse);g.uniform1f(u.hot,hot);g.uniform1f(u.hue,hue);g.uniform1f(u.prog,prog>=.995?1.05:prog);g.uniform1f(u.gauge,w[1]*S.gauge*(1-em));g.uniform1f(u.side,S.side*(w[3]+w[5]));g.uniform1f(u.cut,cut);g.uniform1f(u.dir,dir);g.uniform1f(u.turns,S.turns);g.uniform1f(u.wire,wire);g.uniform1f(u.front,fr?1:0);g.uniform1f(u.alpha,fr?Math.min(1,weave*1.6)*pure*fd:fd);
  g.uniform2f(u.mouse,(mx*W-x)/z,(y-my*H)/z);g.uniformMatrix3fv(u.rot,false,rot);g.uniform2f(u.pos,x/W*2-1,1-y/H*2);g.uniform2f(u.size,z/W*2,z/H*2);
  g.depthMask(false);g.disable(g.DEPTH_TEST);g.uniform1f(u.glow,1);if(!fr)for(const k of[2.5,1.75]){g.uniform1f(u.fat,k);g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}
  if(!fr&&gl>.02){/* light focused through the glass, split into its colours */g.uniform1f(u.fat,.5);for(let i=0;i<3;i++){const q=.34+i*.12;g.uniform1f(u.ray,1+i);g.uniform2f(u.pos,(x+rpx*q*1.9)/W*2-1,1-(y+rpx*q*3.6)/H*2);g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}g.uniform1f(u.ray,0);g.uniform2f(u.pos,x/W*2-1,1-y/H*2)}
  g.depthMask(true);g.enable(g.DEPTH_TEST);g.uniform1f(u.fat,1);g.uniform1f(u.glow,0);g.drawElements(g.TRIANGLES,ib.length,g.UNSIGNED_SHORT,0)}
 const u=bg.u;wg.uniform1f(u.T,T);wg.uniform1f(u.S,gate?gate.scroll:sc);wg.uniform4f(u.gate,gate?gate.r/H:0,gate?gate.tint:0,gate?gate.scroll2:0,gate?gate.near:0);wg.uniform1f(u.warp,gate?gate.warp:0);wg.uniform1f(u.A,W/H);wg.uniform1f(u.tint,tint);wg.uniform2f(u.pt,ox*.5+.5,.5-oy*.5);wg.drawArrays(wg.TRIANGLES,0,3)};
const loop=t=>{raf=0;const real=t-last,s=Math.min(.05,real/1000);last=t;T+=s;S.tick?.(t);draw(s);
 /* ease resolution down on devices that can't hold the frame rate */
 if(++frames>40&&real<200){slow=slow*.95+real*.05;if(slow>26&&cap>1){cap=Math.max(1,cap-.4);frames=0;slow=0;size()}}
 if(!still()&&!document.hidden)raf=requestAnimationFrame(loop)};
const go=()=>{if(still()){grow=1;from=null;draw(0)}else if(!raf&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}};
scan();size();const ro=new ResizeObserver(size);ro.observe(back.cv);go();
addEventListener('motion',go);mq.addEventListener('change',go);document.addEventListener('visibilitychange',go);
addEventListener('scroll',()=>{const d=scrollY-lastScroll;lastScroll=scrollY;if(still())draw(0);else if(!S.gate)kick=max(-38,min(38,kick+d*.55))},{passive:true});
/* ---- hands on: pull, stretch, throw. Controls and plain links keep working ---- */
const busy=t=>!t.closest||!!t.closest('button,input,textarea,select,summary,label,dialog,iframe,.nav,.end,.cta,.line,.act,.mail,.back');
let tilt=false,swallow=false;
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||!tilt){mx=e.clientX/W;my=e.clientY/H}hx=e.pointerType==='mouse'?1:0;if(e.pointerType==='mouse'){mousePx={x:e.clientX,y:e.clientY,free:!busy(e.target)};if(grab)drag(e.clientX,e.clientY)}},{passive:true});
document.addEventListener('pointerleave',()=>{hx=0;mousePx=null;if(over){over=false;root.classList.remove('can-grab')}});
const take=(x,y,pad,t)=>{if(still()||busy(t))return false;const k=pick(x,y,pad);if(k===null)return false;grab={t:k,x,y,x0:x,y0:y,on:false,px:x,py:y,vx:0,vy:0,at:performance.now()};return true};
const drag=(x,y)=>{const n=performance.now(),d=max(8,n-grab.at)/1000;grab.vx=grab.vx*.6+(x-grab.px)/d*.4;grab.vy=grab.vy*.6+(y-grab.py)/d*.4;grab.px=grab.x=x;grab.py=grab.y=y;grab.at=n;if(!grab.on&&hypot(x-grab.x0,y-grab.y0)>5){grab.on=true;root.classList.add('grabbing')}};
const drop=()=>{if(!grab)return;const g=grab;grab=null;root.classList.remove('grabbing');if(!g.on){return}swallow=true;setTimeout(()=>swallow=false,60);if(performance.now()-g.at<90){B.vx+=max(-2600,min(2600,g.vx))*.55;B.vy+=max(-2600,min(2600,g.vy))*.55;B.vyaw+=max(-7,min(7,g.vx/260));B.vpit+=max(-7,min(7,g.vy/260))}};
addEventListener('mousedown',e=>{if(e.button===0&&take(e.clientX,e.clientY,4,e.target))e.preventDefault()});
addEventListener('mouseup',drop);addEventListener('blur',drop);addEventListener('dragstart',e=>{if(grab)e.preventDefault()});
addEventListener('click',e=>{if(swallow){swallow=false;e.preventDefault();e.stopPropagation()}},true);
/* touch: a sideways pull takes the form, an up-down swipe still scrolls the page */
let first=false;addEventListener('touchstart',e=>{if(e.touches.length>1){drop();return}const t=e.touches[0];first=take(t.clientX,t.clientY,12,e.target)},{passive:true});
addEventListener('touchmove',e=>{if(!grab)return;const t=e.touches[0];if(first){const dx=abs(t.clientX-grab.x0),dy=abs(t.clientY-grab.y0);if(max(dx,dy)<4)return;first=false;if(dy>dx*1.1||!e.cancelable){grab=null;return}}e.preventDefault();drag(t.clientX,t.clientY)},{passive:false});
const lean=e=>{if(e.gamma===null)return;tilt=true;base+=(e.beta-base)*.02;mx=.5+max(-.5,min(.5,e.gamma/50));my=.5+max(-.5,min(.5,(e.beta-base)/50))};let base=45,asked=false;
const touch=matchMedia('(pointer:coarse)').matches,DO=window.DeviceOrientationEvent;if(touch&&DO&&!DO.requestPermission)addEventListener('deviceorientation',lean,{passive:true});
addEventListener('touchend',()=>{const did=grab&&grab.on;drop();if(did&&!asked&&DO&&DO.requestPermission){asked=true;try{if(sessionStorage.lean)return;sessionStorage.lean=1}catch{}DO.requestPermission().then(r=>{if(r==='granted')addEventListener('deviceorientation',lean,{passive:true})}).catch(()=>{})}},{passive:true});addEventListener('touchcancel',drop,{passive:true});
addEventListener('pointerdown',()=>{if(!still()){pulse=.001;if(!over)spin+=.35}},{passive:true});
/* the router hands over a new page through these */
S.adopt=()=>{adopt();tint=S.tint};S.scan=el=>{stages=$$('[data-shape]',el||document)};S.retint=t=>{tint=t};S.regrow=()=>{grow=.1;prog=S.prog;cut=S.cut;wire=S.wire;D.fill(0);DV.fill(0)};S.ready=true;S.size=()=>[W,H];S.debug=()=>({grow,pose,D,at,grab,pick});
addEventListener('lift',e=>{if(e.detail==='scan')scan();if(!still()){pulse=.001;spin+=.6}else draw(0)});
addEventListener('pagehide',()=>{try{sessionStorage.lift=JSON.stringify({...cur,T,at:Date.now()})}catch{}});
};
try{start()}catch(e){console.warn('Static fallback:',e.message);root.classList.add('nogl')}
})();
