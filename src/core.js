/* ===== 加工エンジン（外部ライブラリなし） ===== */
const CORE=(()=>{
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const madd=(...a)=>{let r=a[0];for(let i=1;i<a.length;i+=2)r=add(r,mul(a[i],a[i+1]));return r};

/* --- CSG（BSP方式） --- */
const EPS=1e-5;
class Plane{
 constructor(n,w){this.n=n;this.w=w}
 clone(){return new Plane(this.n.slice(),this.w)}
 flip(){this.n=mul(this.n,-1);this.w=-this.w}
 split(p,cf,cb,f,b){
  let all=0;const ty=[];
  for(const v of p.vs){const t=dot(this.n,v)-this.w,k=t<-EPS?2:t>EPS?1:0;all|=k;ty.push(k)}
  if(all===0)(dot(this.n,p.plane.n)>0?cf:cb).push(p);
  else if(all===1)f.push(p);
  else if(all===2)b.push(p);
  else{
   const fs=[],bs=[],n=p.vs.length;
   for(let i=0;i<n;i++){
    const j=(i+1)%n,ti=ty[i],tj=ty[j],vi=p.vs[i],vj=p.vs[j];
    if(ti!==2)fs.push(vi);if(ti!==1)bs.push(vi);
    if((ti|tj)===3){const t=(this.w-dot(this.n,vi))/dot(this.n,sub(vj,vi)),v=lerp(vi,vj,t);fs.push(v);bs.push(v)}
   }
   if(fs.length>=3)f.push(new Poly(fs,p.plane.clone(),p.tag));
   if(bs.length>=3)b.push(new Poly(bs,p.plane.clone(),p.tag));
  }
 }
}
class Poly{
 constructor(vs,plane,tag){this.vs=vs;this.plane=plane;this.tag=tag===undefined?-1:tag}
 clone(){return new Poly(this.vs.slice(),this.plane.clone(),this.tag)}
 flip(){this.vs.reverse();this.plane.flip()}
}
class Node{
 constructor(ps){this.plane=null;this.front=null;this.back=null;this.ps=[];if(ps)this.build(ps)}
 invert(){for(const p of this.ps)p.flip();if(this.plane)this.plane.flip();if(this.front)this.front.invert();if(this.back)this.back.invert();const t=this.front;this.front=this.back;this.back=t}
 clip(ps){
  if(!this.plane)return ps.slice();
  let f=[],b=[];for(const p of ps)this.plane.split(p,f,b,f,b);
  if(this.front)f=this.front.clip(f);
  b=this.back?this.back.clip(b):[];
  return f.concat(b);
 }
 clipTo(o){this.ps=o.clip(this.ps);if(this.front)this.front.clipTo(o);if(this.back)this.back.clipTo(o)}
 all(){let r=this.ps.slice();if(this.front)r=r.concat(this.front.all());if(this.back)r=r.concat(this.back.all());return r}
 build(ps){
  if(!ps.length)return;
  if(!this.plane)this.plane=ps[0].plane.clone();
  const f=[],b=[];for(const p of ps)this.plane.split(p,this.ps,this.ps,f,b);
  if(f.length){if(!this.front)this.front=new Node();this.front.build(f)}
  if(b.length){if(!this.back)this.back=new Node();this.back.build(b)}
 }
}
/* --- 面の切り抜き（2次元）：元の面から、刃物の断面を引いた残りを凸な台形の集まりで返す --- */
function hull(P){
 P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(P.length<3)return P;
 const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const p of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-12)lo.pop();lo.push(p)}
 for(let i=P.length-1;i>=0;i--){const p=P[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=1e-12)up.pop();up.push(p)}
 up.pop();lo.pop();return lo.concat(up);
}
function section(parts,pl,to2){ /* 凸な刃物を平面で切った断面（凸多角形） */
 const out=[];
 for(const part of parts){
  const pts=[];let pos=0,neg=0;
  for(const q of part)for(let i=0;i<q.vs.length;i++){
   const a=q.vs[i],b=q.vs[(i+1)%q.vs.length],da=dot(pl.n,a)-pl.w,db=dot(pl.n,b)-pl.w;
   if(da>1e-7)pos++;else if(da<-1e-7)neg++;
   if(Math.abs(da)<=1e-7)pts.push(to2(a));
   else if((da>1e-7&&db<-1e-7)||(da<-1e-7&&db>1e-7))pts.push(to2(lerp(a,b,da/(da-db))));
  }
  if(!pos||!neg)continue;
  const h=hull(pts);if(h.length>=3)out.push(h);
 }
 return out;
}
function faceMinus(sp,cuts){
 const n=sp.plane.n,w=sp.plane.w,u=norm(Math.abs(n[0])<.9?cross(n,[1,0,0]):cross(n,[0,1,0])),v=cross(n,u);
 const to2=p=>[dot(p,u),dot(p,v)],to3=q=>madd(mul(n,w),u,q[0],v,q[1]);
 const base=sp.vs.map(to2),secs=[];
 for(const c of cuts)secs.push(...section(c.parts,sp.plane,to2));
 if(!secs.length)return[sp];
 let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9;
 for(const p of base){if(p[0]<bx0)bx0=p[0];if(p[0]>bx1)bx1=p[0];if(p[1]<by0)by0=p[1];if(p[1]>by1)by1=p[1]}
 const S=[];
 for(const h of secs){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(const p of h){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}
  if(x1>bx0&&x0<bx1&&y1>by0&&y0<by1)S.push(h);
 }
 if(!S.length)return[sp];
 const E=[];
 const addLoop=(L,src)=>{for(let i=0;i<L.length;i++){const a=L[i],b=L[(i+1)%L.length];if(a[0]!==b[0]){const x0=a[0]<b[0]?a[0]:b[0],x1=a[0]>b[0]?a[0]:b[0],y0=a[1]<b[1]?a[1]:b[1],y1=a[1]>b[1]?a[1]:b[1];E.push({a,b,src,x0,x1,y0,y1,k:(b[1]-a[1])/(b[0]-a[0])})}}};
 addLoop(base,-1);S.forEach((h,k)=>addLoop(h,k));
 E.sort((a,b)=>a.x0-b.x0);
 const X=[];for(const e of E)X.push(e.a[0],e.b[0]);
 for(let i=0;i<E.length;i++){
  const A=E[i],ax0=A.a[0],ay0=A.a[1],rx=A.b[0]-ax0,ry=A.b[1]-ay0;
  for(let j=i+1;j<E.length;j++){
   const B=E[j];if(B.x0>=A.x1)break;
   if(A.src===B.src||A.y1<=B.y0||B.y1<=A.y0)continue;
   const qx=B.b[0]-B.a[0],qy=B.b[1]-B.a[1],den=rx*qy-ry*qx;if(Math.abs(den)<1e-14)continue;
   const dx=B.a[0]-ax0,dy=B.a[1]-ay0,t=(dx*qy-dy*qx)/den,s2=(dx*ry-dy*rx)/den;
   if(t>1e-12&&t<1-1e-12&&s2>1e-12&&s2<1-1e-12)X.push(ax0+rx*t);
  }
 }
 X.sort((a,b)=>a-b);const XS=[];for(const x of X)if(!XS.length||x-XS[XS.length-1]>1e-9)XS.push(x);
 const yAt=(e,x)=>e.a[1]+e.k*(x-e.a[0]);
 let open=new Map(),ei=0;const pieces=[],act=[],inS=new Uint8Array(S.length);
 for(let i=0;i<XS.length-1;i++){
  const x0=XS[i],x1=XS[i+1],xm=(x0+x1)/2;if(xm<bx0||xm>bx1)continue;
  while(ei<E.length&&E[ei].x0<xm){if(E[ei].x1>xm)act.push(ei);ei++}
  let aw=0;const cr=[];
  for(let j=0;j<act.length;j++){const k=act[j],e=E[k];if(e.x1>xm){act[aw++]=k;cr.push([yAt(e,xm),k])}}
  act.length=aw;
  cr.sort((a,b)=>a[0]-b[0]);
  let inBase=false,cov=0;const next=new Map(),touched=[];
  for(let k=0;k<cr.length-1;k++){
   const e=E[cr[k][1]];
   if(e.src<0)inBase=!inBase;else{const v2=inS[e.src]^1;inS[e.src]=v2;if(v2)touched.push(e.src);cov+=v2?1:-1}
   if(inBase&&cov===0&&cr[k+1][0]-cr[k][0]>1e-12){
    const lo=cr[k][1],hi=cr[k+1][1],key=lo*65536+hi,o=open.get(key);
    if(o){o.x1=x1;next.set(key,o);open.delete(key)}else{const t={lo:E[lo],hi:E[hi],x0,x1};next.set(key,t);pieces.push(t)}
   }
  }
  for(let j=0;j<touched.length;j++)inS[touched[j]]=0;
  open=next;
 }
 const out=[];
 for(const t of pieces){
  const q=[[t.x0,yAt(t.lo,t.x0)],[t.x1,yAt(t.lo,t.x1)],[t.x1,yAt(t.hi,t.x1)],[t.x0,yAt(t.hi,t.x0)]],r=[];
  for(const p of q)if(!r.length||Math.hypot(p[0]-r[r.length-1][0],p[1]-r[r.length-1][1])>1e-9)r.push(p);
  if(r.length>3&&Math.hypot(r[0][0]-r[r.length-1][0],r[0][1]-r[r.length-1][1])<=1e-9)r.pop();
  if(r.length>=3)out.push(new Poly(r.map(to3),sp.plane.clone()));
 }
 return out;
}
const bboxOf=ps=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps)for(const v of p.vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}return{lo,hi}};
const bbHit=(a,b)=>[0,1,2].every(k=>a.lo[k]<=b.hi[k]+1e-6&&b.lo[k]<=a.hi[k]+1e-6);
/* 法線の向きをそろえて多角形を作る */
function newell(pts){const n=[0,0,0];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}return n}
function poly(pts,want){
 let n=newell(pts);if(want&&dot(n,want)<0){pts=pts.slice().reverse();n=mul(n,-1)}
 n=norm(n);return new Poly(pts,new Plane(n,dot(n,pts[0])));
}
const revKeep0=p=>[p[0],...p.slice(1).reverse()];
/* 断面（凸、または先頭点から扇形に分割できる形）を押し出した柱 */
function prism(prof,e,convex){
 if(dot(newell(prof),e)<0)prof=revKeep0(prof);
 const top=prof.map(p=>add(p,e)),out=[],n=prof.length;
 const cap=(ring,want)=>{if(convex)out.push(poly(ring.slice(),want));else for(let i=1;i<n-1;i++)out.push(poly([ring[0],ring[i],ring[i+1]],want))};
 cap(prof,mul(e,-1));cap(top,e);
 for(let i=0;i<n;i++){const j=(i+1)%n;out.push(poly([prof[i],prof[j],top[j],top[i]],cross(sub(prof[j],prof[i]),e)))}
 return out;
}
function ring(c,u,v,r,N){const a=[];for(let i=0;i<N;i++){const t=i/N*Math.PI*2;a.push(madd(c,u,r*Math.cos(t),v,r*Math.sin(t)))}return a}
function frustum(c0,r0,c1,r1,u,v,N){ /* c0→c1 の円すい台 */
 const A=ring(c0,u,v,r0,N),B=ring(c1,u,v,r1,N),ax=norm(sub(c1,c0)),out=[poly(A,mul(ax,-1)),poly(B,ax)];
 for(let i=0;i<N;i++){const j=(i+1)%N,mid=sub(add(A[i],A[j]),add(c0,c0));out.push(poly([A[i],A[j],B[j],B[i]],mid))}
 return out;
}
let segMin=20,segMax=48;
const segs=d=>Math.max(segMin,Math.min(segMax,Math.round(d*2.5)));

/* --- 標準部材 ---  断面は (z,y) 座標、長さ方向は X */
const r1=x=>Math.round(x*10)/10;
const STOCKS={
 plate:{t:'板・プレート',p:[['L','長さ',150],['W','幅',100],['T','厚み',12]],loops:s=>[rect(0,0,s.W,s.T)]},
 flat:{t:'フラットバー',p:[['L','長さ',300],['W','幅',50],['T','厚み',9]],loops:s=>[rect(0,0,s.W,s.T)]},
 square:{t:'角鋼',p:[['L','長さ',200],['A','一辺',32]],loops:s=>[rect(0,0,s.A,s.A)]},
 angle:{t:'アングル',p:[['L','長さ',200],['A','高さ',50],['B','幅',50],['t','厚み',6]],
  loops:s=>[[[0,0],[s.B,0],[s.B,s.t],[s.t,s.t],[s.t,s.A],[0,s.A]]],
  caps:s=>[rect(0,0,s.B,s.t),rect(0,s.t,s.t,s.A)]},
 channel:{t:'チャンネル',p:[['L','長さ',200],['H','幅（ウェブ）',100],['B','高さ（フランジ）',50],['t','厚み',6]],
  loops:s=>[[[0,0],[s.H,0],[s.H,s.B],[s.H-s.t,s.B],[s.H-s.t,s.t],[s.t,s.t],[s.t,s.B],[0,s.B]]],
  caps:s=>[rect(0,0,s.H,s.t),rect(0,s.t,s.t,s.B),rect(s.H-s.t,s.t,s.H,s.B)]},
 sqpipe:{t:'角パイプ',p:[['L','長さ',200],['A','幅',50],['B','高さ',50],['t','厚み',3.2],['R','外R（0=角）',0]],z:['R'],
  loops:s=>s.R>0?[rrect(0,0,s.A,s.B,s.R),revF(rrect(s.t,s.t,s.A-s.t,s.B-s.t,s.R-s.t))]:[rect(0,0,s.A,s.B),rect(s.t,s.t,s.A-s.t,s.B-s.t).reverse()],ring:1,
  info:s=>`${fmtN(s.A)}×${fmtN(s.B)}×t${fmtN(s.t)}${s.R>0?' R'+fmtN(s.R):''} L${fmtN(s.L)}`},
 hbeam:{t:'H形鋼',p:[['L','長さ',300],['H','高さ',100],['B','幅',100],['t1','ウェブ厚',6],['t2','フランジ厚',8]],outerFirst:1,
  loops:s=>{const a=s.B/2-s.t1/2,b=s.B/2+s.t1/2,f=s.t2,g=s.H-s.t2;return[[[0,0],[s.B,0],[s.B,f],[b,f],[b,g],[s.B,g],[s.B,s.H],[0,s.H],[0,g],[a,g],[a,f],[0,f]]]},
  caps:s=>[rect(0,0,s.B,s.t2),rect(s.B/2-s.t1/2,s.t2,s.B/2+s.t1/2,s.H-s.t2),rect(0,s.H-s.t2,s.B,s.H)],info:s=>`H${fmtN(s.H)}×${fmtN(s.B)}×${fmtN(s.t1)}×${fmtN(s.t2)} L${fmtN(s.L)}`},
 lipch:{t:'リップ溝形鋼',p:[['L','長さ',300],['H','幅（ウェブ）',100],['A','高さ',50],['C','リップ',20],['t','厚み',2.3]],outerFirst:1,
  loops:s=>{const{H,A,C,t}=s;return[[[0,0],[H,0],[H,A],[H-C,A],[H-C,A-t],[H-t,A-t],[H-t,t],[t,t],[t,A-t],[C,A-t],[C,A],[0,A]]]},
  caps:s=>{const{H,A,C,t}=s;return[rect(0,0,H,t),rect(0,t,t,A-t),rect(0,A-t,C,A),rect(H-t,t,H,A-t),rect(H-C,A-t,H,A)]},info:s=>`C${fmtN(s.H)}×${fmtN(s.A)}×${fmtN(s.C)}×${fmtN(s.t)} L${fmtN(s.L)}`},
 tbar:{t:'T形鋼',p:[['L','長さ',300],['H','高さ',50],['B','幅',100],['t1','ウェブ厚',6],['t2','フランジ厚',8]],outerFirst:1,
  loops:s=>{const a=s.B/2-s.t1/2,b=s.B/2+s.t1/2,g=s.H-s.t2;return[[[a,0],[b,0],[b,g],[s.B,g],[s.B,s.H],[0,s.H],[0,g],[a,g]]]},
  caps:s=>[rect(s.B/2-s.t1/2,0,s.B/2+s.t1/2,s.H-s.t2),rect(0,s.H-s.t2,s.B,s.H)],info:s=>`CT${fmtN(s.H)}×${fmtN(s.B)}×${fmtN(s.t1)}×${fmtN(s.t2)} L${fmtN(s.L)}`},
 hex:{t:'六角棒',p:[['L','長さ',200],['S','二面幅',17]],loops:s=>{const R=s.S/Math.sqrt(3),a=[];for(let i=0;i<6;i++){const t=i*Math.PI/3;a.push([R+R*Math.cos(t),s.S/2+R*Math.sin(t)])}return[a]},info:s=>`六角${fmtN(s.S)} L${fmtN(s.L)}`},
 rgroove:{t:'溝付き形材',p:[['L','長さ',300],['A','幅',40],['B','高さ',40],['R','外角R',4],['G','溝幅',10],['H','溝深さ',8],['r','溝底R',2]],
  outerFirst:1,loops:s=>[grooveProfile(s)],caps:s=>earClip(grooveProfile(s)),info:s=>`${fmtN(s.A)}×${fmtN(s.B)} R${fmtN(s.R)} 溝${fmtN(s.G)}×${fmtN(s.H)} L${fmtN(s.L)}`},
 round:{t:'丸鋼',p:[['L','長さ',200],['D','直径',32]],loops:s=>[circ(s.D/2,s.D/2,s.D/2)],curved:[1]},
 pipe:{t:'パイプ',p:[['L','長さ',200],['D','外径',48.6],['t','厚み',3.2]],
  loops:s=>[circ(s.D/2,s.D/2,s.D/2),circ(s.D/2,s.D/2,s.D/2-s.t).reverse()],ring:1,curved:[1,1]},
 gusset:{t:'三角ガセット',p:[['A','横幅',80],['B','縦高さ',80],['T','厚み',6],['C','角逃げ(0=なし)',10]],z:['C'],
  make:makeGusset,info:s=>`△${fmtN(s.A)}×${fmtN(s.B)}×t${fmtN(s.T)}${s.C>0?' C'+fmtN(s.C):''}`},
 disc:{t:'丸プレート・フランジ',p:[['D','外径',100],['T','厚み',9],['d','内径(0=丸板)',0]],z:['d'],
  make:makeDisc,info:s=>`φ${fmtN(s.D)}${s.d>0?'/内φ'+fmtN(s.d):''}×t${fmtN(s.T)}`},
 /* 曲げ材（板金・パイプ）：展開寸法を info に自動表示 */
 bendl:{t:'L曲げ板',bend:1,p:[['L','長さ',200],['A','立上り',50],['B','底幅',50],['t','厚み',3.2],['R','内R（0=角）',3.2],['ang','角度(°)',90]],z:['R'],outerFirst:1,
  loops:s=>[bendSheetLoop(bendlPts(s),s.t,s.R)],caps:s=>bendSheetCaps(bendlPts(s),s.t,s.R),
  info:s=>`L曲げ ${fmtN(s.A)}×${fmtN(s.B)}×t${fmtN(s.t)}${s.R>0?' R'+fmtN(s.R):''}${s.ang!==90?' '+fmtN(s.ang)+'°':''} L${fmtN(s.L)} (展開≈${fmtN(bendDev(bendlPts(s),s.t,s.R))})`},
 bendu:{t:'コの字曲げ板',bend:1,p:[['L','長さ',200],['H','幅（底）',100],['B','立上り',40],['t','厚み',3.2],['R','内R（0=角）',3.2]],z:['R'],outerFirst:1,
  loops:s=>[bendSheetLoop(benduPts(s),s.t,s.R)],caps:s=>bendSheetCaps(benduPts(s),s.t,s.R),
  info:s=>`コの字 ${fmtN(s.H)}×${fmtN(s.B)}×t${fmtN(s.t)}${s.R>0?' R'+fmtN(s.R):''} L${fmtN(s.L)} (展開≈${fmtN(bendDev(benduPts(s),s.t,s.R))})`},
 bendz:{t:'Z曲げ板',bend:1,p:[['L','長さ',200],['A','下幅',40],['H','段差高',50],['B','上幅',40],['t','厚み',3.2],['R','内R（0=角）',3.2]],z:['R'],outerFirst:1,
  loops:s=>[bendSheetLoop(bendzPts(s),s.t,s.R)],caps:s=>bendSheetCaps(bendzPts(s),s.t,s.R),
  info:s=>`Z曲げ ${fmtN(s.A)}×${fmtN(s.H)}×${fmtN(s.B)}×t${fmtN(s.t)}${s.R>0?' R'+fmtN(s.R):''} L${fmtN(s.L)} (展開≈${fmtN(bendDev(bendzPts(s),s.t,s.R))})`},
 bendbox:{t:'曲げ棚板・トレイ',bend:1,p:[['L','長さ',400],['W','幅',300],['H','立上り高',30],['t','厚み',2.3]],opt:{k:'dir',t:'向き',l:['上向き（トレイ）','下向き（棚板・蓋）']},
  make:makeBendBox,info:s=>`${s.dir&&s.dir.startsWith('下')?'棚板':'トレイ'} ${fmtN(s.L)}×${fmtN(s.W)}×H${fmtN(s.H)}×t${fmtN(s.t)} (展開≈${fmtN(s.L+2*(s.H-s.t))}×${fmtN(s.W+2*(s.H-s.t))})`},
 bendpipe:{t:'曲げパイプ',bend:1,p:[['D','外径',34],['t','厚み',2.3],['L1','直線1',150],['L2','直線2',150],['R','曲げR（中心）',80],['ang','角度(°)',90]],z:['L1','L2'],
  make:makeBendPipe,info:s=>`φ${fmtN(s.D)}×t${fmtN(s.t)} L1:${fmtN(s.L1)} L2:${fmtN(s.L2)} R${fmtN(s.R)} ${fmtN(s.ang)}° (展開≈${fmtN(s.L1+s.R*s.ang*Math.PI/180+s.L2)})`},
 bendpipeu:{t:'コの字パイプ',bend:1,p:[['D','外径',34],['t','厚み',2.3],['W','外幅',400],['H','左高さ',250],['H2','右高さ(0=同じ)',0],['R','曲げR（中心）',60]],z:['H2'],
  make:makeBendPipeU,info:s=>{const h2=s.H2>0?s.H2:s.H;return`φ${fmtN(s.D)}×t${fmtN(s.t)} W${fmtN(s.W)}×H${fmtN(s.H)}${s.H2>0?'/'+fmtN(s.H2):''} R${fmtN(s.R)} (展開≈${fmtN((s.H-s.D/2-s.R)+(h2-s.D/2-s.R)+(s.W-s.D-2*s.R)+Math.PI*s.R)})`}},
 bendround:{t:'曲げ丸棒',bend:1,p:[['D','直径',16],['L1','直線1',150],['L2','直線2',150],['R','曲げR（中心）',40],['ang','角度(°)',90]],z:['L1','L2'],
  make:makeBendRound,info:s=>`φ${fmtN(s.D)} L1:${fmtN(s.L1)} L2:${fmtN(s.L2)} R${fmtN(s.R)} ${fmtN(s.ang)}° (展開≈${fmtN(s.L1+s.R*s.ang*Math.PI/180+s.L2)})`},
 bendroundu:{t:'コの字丸棒',bend:1,p:[['D','直径',16],['W','外幅',250],['H','左高さ',180],['H2','右高さ(0=同じ)',0],['R','曲げR（中心）',35]],z:['H2'],
  make:makeBendRoundU,info:s=>{const h2=s.H2>0?s.H2:s.H;return`φ${fmtN(s.D)} W${fmtN(s.W)}×H${fmtN(s.H)}${s.H2>0?'/'+fmtN(s.H2):''} R${fmtN(s.R)} (展開≈${fmtN((s.H-s.D/2-s.R)+(h2-s.D/2-s.R)+(s.W-s.D-2*s.R)+Math.PI*s.R)})`}},
 /* 購入品（簡略形状）。取付面は上面、取付位置は取付面の中心 */
 caster:{t:'キャスター',buy:1,p:[['D','車輪径',100]],opt:{k:'k',t:'種類',l:['自在','固定','ストッパー付']},make:makeCaster,info:s=>{const d=casterDims(s.D);return`${s.k} φ${s.D} H${d.H}`}},
 adjuster:{t:'アジャスター',buy:1,thr:1,p:[['M','ねじ M',12],['H','高さ',60]],make:makeAdjuster,info:s=>`M${s.M} H${s.H}`},
 bolt:{t:'六角ボルト',buy:1,thr:1,nohit:1,p:[['M','ねじ M',12],['L','長さ（首下）',40]],opt:{k:'w',t:'座金',l:['なし','平座金']},make:makeBolt,info:s=>`M${s.M}×${s.L}${s.w==='平座金'?' 座金付':''}`},
 capbolt:{t:'六角穴付きボルト',buy:1,thr:1,nohit:1,p:[['M','ねじ M',8],['L','長さ（首下）',25]],opt:{k:'w',t:'座金',l:['なし','平座金']},make:makeBolt,info:s=>`CAP M${s.M}×${s.L}${s.w==='平座金'?' 座金付':''}`},
 csbolt:{t:'皿ボルト',buy:1,thr:1,nohit:1,p:[['M','ねじ M',6],['L','全長',20]],make:makeCsBolt,info:s=>`皿 M${s.M}×${s.L}`},
 nut:{t:'六角ナット',buy:1,nohit:1,p:[['M','ねじ M',12]],opt:{k:'w',t:'座金',l:['なし','平座金']},make:makeBolt,info:s=>`M${s.M}${s.w==='平座金'?' 座金付':''}`}};
/* 規格（よく使う寸法の目安）。選ぶと長さ以外の寸法が入る */
const STD=(lab,keys,rows)=>rows.map(r=>[lab(r),Object.fromEntries(keys.map((k,i)=>[k,r[i]]))]);
const xj=(...a)=>a.join('×');
STOCKS.plate.std=STD(r=>'t'+r[0],['T'],[[1.6],[2.3],[3.2],[4.5],[6],[9],[12],[16],[19],[22],[25]]);
STOCKS.flat.std=STD(r=>`FB ${r[1]}×${r[0]}`,['W','T'],[[25,6],[38,6],[50,6],[50,9],[65,9],[75,9],[50,12],[75,12],[100,12],[100,16],[100,19]]);
STOCKS.square.std=STD(r=>'□'+r[0],['A'],[[9],[12],[16],[19],[22],[25],[32],[38],[50]]);
STOCKS.round.std=STD(r=>'φ'+r[0],['D'],[[6],[8],[9],[10],[12],[13],[16],[19],[22],[25],[32],[38],[50]]);
STOCKS.hex.std=STD(r=>'六角'+r[0],['S'],[[10],[12],[13],[14],[17],[19],[21],[22],[24],[27],[30],[32],[36],[41]]);
STOCKS.angle.std=STD(r=>'L-'+xj(...r),['A','B','t'],[[20,20,3],[25,25,3],[30,30,3],[40,40,3],[40,40,5],[50,50,4],[50,50,6],[60,60,5],[65,65,6],[75,75,6],[75,75,9],[90,90,7],[100,100,7],[100,100,10],[75,50,6],[100,75,7]]);
STOCKS.channel.std=STD(r=>'[-'+xj(...r),['H','B','t'],[[75,40,5],[100,50,5],[125,65,6],[150,75,6.5],[200,80,7.5]]);
STOCKS.hbeam.std=STD(r=>'H-'+xj(...r),['H','B','t1','t2'],[[100,50,5,7],[100,100,6,8],[125,125,6.5,9],[150,75,5,7],[150,150,7,10],[175,175,7.5,11],[200,100,5.5,8],[200,200,8,12],[250,125,6,9],[250,250,9,14],[300,150,6.5,9],[300,300,10,15]]);
STOCKS.tbar.std=STD(r=>'CT-'+xj(...r),['H','B','t1','t2'],[[50,100,6,8],[62.5,125,6.5,9],[75,150,7,10],[100,200,8,12]]);
STOCKS.lipch.std=STD(r=>'C-'+xj(...r),['H','A','C','t'],[[60,30,10,1.6],[60,30,10,2.3],[75,45,15,2.3],[100,50,20,2.3],[100,50,20,3.2],[125,50,20,3.2],[150,50,20,3.2],[150,65,20,3.2]]);
/* 角パイプの外Rは目安（厚みの2倍） */
STOCKS.sqpipe.std=STD(r=>'□-'+xj(...r.slice(0,3)),['A','B','t','R'],[[25,25,1.6],[25,25,2.3],[30,30,2.3],[40,40,2.3],[50,50,2.3],[50,50,3.2],[60,60,3.2],[75,75,3.2],[100,100,3.2],[100,100,4.5],[50,30,2.3],[60,30,2.3],[75,45,3.2],[100,50,3.2],[125,75,4.5],[150,100,4.5]].map(r=>[...r,r1(2*r[2])]));
STOCKS.pipe.std=STD(r=>`${r[2]} φ${r[0]}×${r[1]}`,['D','t'],[[21.7,2.8,'15A'],[27.2,2.8,'20A'],[34,3.2,'25A'],[42.7,3.5,'32A'],[48.6,3.5,'40A'],[60.5,3.8,'50A'],[76.3,4.2,'65A'],[89.1,4.2,'80A'],[114.3,4.5,'100A'],[34,2.3,'STK'],[42.7,2.3,'STK'],[48.6,2.3,'STK'],[60.5,3.2,'STK']]);
STOCKS.gusset.std=STD(r=>`△${r[0]}×${r[1]}×t${r[2]}`,['A','B','T','C'],[[50,50,4.5,8],[60,60,6,10],[80,80,6,10],[100,100,6,12],[100,100,9,15],[120,120,9,15],[150,150,9,15]]);
STOCKS.disc.std=STD(r=>r[2]?`フランジ φ${r[0]}/内φ${r[2]}×t${r[1]}`:`丸板 φ${r[0]}×t${r[1]}`,['D','T','d'],[[60,6,0],[80,6,0],[100,6,0],[100,9,0],[120,9,0],[150,9,0],[90,6,34.5],[100,6,43.2],[120,9,49.2],[150,9,61]]);
STOCKS.bendl.std=STD(r=>`L-${r[0]}×${r[1]}×t${r[2]}${r[4]!==90?' '+r[4]+'°':''}`,['A','B','t','R','ang'],[[30,30,2.3,2.3,90],[40,40,3.2,3.2,90],[50,50,3.2,3.2,90],[75,50,4.5,4.5,90],[100,60,6,6,90],[60,60,3.2,3.2,135],[60,60,3.2,3.2,45]]);
STOCKS.bendu.std=STD(r=>`コ-${r[0]}×${r[1]}×t${r[2]}`,['H','B','t','R'],[[60,30,2.3,2.3],[80,40,3.2,3.2],[100,40,3.2,3.2],[150,50,3.2,3.2],[200,50,3.2,3.2],[250,40,2.3,2.3]]);
STOCKS.bendz.std=STD(r=>`Z-${r[0]}×${r[1]}×${r[2]}×t${r[3]}`,['A','H','B','t','R'],[[30,40,30,2.3,2.3],[40,50,40,3.2,3.2],[50,75,50,3.2,3.2],[60,100,60,4.5,4.5]]);
STOCKS.bendbox.std=STD(r=>`${r[0]}×${r[1]}×H${r[2]}×t${r[3]}`,['L','W','H','t'],[[300,200,25,1.6],[400,300,30,2.3],[600,400,30,2.3],[600,400,35,3.2],[900,600,35,3.2]]);
STOCKS.bendpipe.std=STD(r=>`${r[4]} φ${r[0]}×${r[1]} R${r[2]} ${r[3]}°`,['D','t','R','ang'],[[27.2,2.3,60,90,'STK'],[34,2.3,80,90,'STK'],[42.7,2.3,100,90,'STK'],[48.6,2.3,120,90,'STK'],[34,2.3,80,45,'STK'],[34,2.3,80,180,'STK'],[27.2,2.8,70,90,'20A'],[34,3.2,85,90,'25A'],[42.7,3.5,105,90,'32A'],[48.6,3.5,120,90,'40A']]);
STOCKS.bendpipeu.std=STD(r=>`${r[4]} φ${r[0]}×${r[1]} W${r[2]} R${r[3]}`,['D','t','W','R'],[[27.2,2.3,300,60,'STK'],[27.2,2.3,400,60,'STK'],[34,2.3,400,80,'STK'],[34,2.3,600,80,'STK'],[42.7,2.3,600,100,'STK'],[48.6,2.3,800,120,'STK']]);
STOCKS.bendround.std=STD(r=>`φ${r[0]} R${r[1]} ${r[2]}°`,['D','R','ang'],[[9,25,90],[10,25,90],[12,30,90],[13,35,90],[16,40,90],[19,50,90],[22,55,90],[25,65,90],[16,40,45],[16,40,180]]);
STOCKS.bendroundu.std=STD(r=>`φ${r[0]} W${r[1]} R${r[2]}`,['D','W','R'],[[9,150,25],[12,200,30],[16,250,35],[16,350,40],[19,350,45],[22,400,55],[25,450,65]]);
STOCKS.caster.std=STD(r=>'φ'+r[0],['D'],[[50],[65],[75],[100],[125],[150],[200]]);
STOCKS.adjuster.std=STD(r=>`M${r[0]} H${r[1]}`,['M','H'],[[8,50],[10,50],[10,70],[12,60],[12,80],[16,80],[16,100],[20,100],[20,125],[24,150]]);
STOCKS.bolt.std=STD(r=>`M${r[0]}×${r[1]}`,['M','L'],[[6,15],[6,20],[6,25],[6,30],[8,16],[8,20],[8,25],[8,30],[8,40],[10,20],[10,25],[10,30],[10,40],[10,50],[12,25],[12,30],[12,40],[12,50],[12,60],[16,40],[16,50],[16,60],[16,80],[20,50],[20,60],[20,80],[20,100]]);
STOCKS.capbolt.std=STD(r=>`M${r[0]}×${r[1]}`,['M','L'],[[3,8],[3,10],[3,12],[4,10],[4,12],[4,16],[5,10],[5,12],[5,16],[5,20],[6,12],[6,15],[6,20],[6,25],[6,30],[8,16],[8,20],[8,25],[8,30],[8,40],[10,20],[10,25],[10,30],[10,40],[10,50],[12,25],[12,30],[12,40],[12,50],[12,60],[16,40],[16,50],[16,60],[16,80],[20,50],[20,60],[20,80],[20,100]]);
STOCKS.csbolt.std=STD(r=>`M${r[0]}×${r[1]}`,['M','L'],[[4,10],[4,12],[4,16],[5,12],[5,16],[5,20],[6,15],[6,20],[6,25],[6,30],[8,20],[8,25],[8,30],[8,40],[10,25],[10,30],[10,40],[12,30],[12,40]]);
STOCKS.nut.std=STD(r=>'M'+r[0],['M'],[[6],[8],[10],[12],[16],[20],[24]]);
function casterDims(D){const wW=Math.round(Math.min(60,Math.max(20,D*.28+8))),W=Math.round(Math.min(150,Math.max(60,D*.55+30))),t=Math.round(3+D/50),hf=Math.round(D*.22+8);return{wW,W,t,hf,H:D+hf+t}}
function boxP(x0,y0,z0,x1,y1,z1){return prism([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,y1-y0,0],true)}
function cylP(c,ax,r,l,N){const u=norm(Math.abs(ax[1])<.9?cross(ax,[0,1,0]):cross(ax,[1,0,0])),v=cross(ax,u);return prism(ring(c,u,v,r,N),mul(ax,l),true)}
function makeCaster(s){
 const D=s.D,{wW,W,t,hf,H}=casterDims(D),ft=r1(2.2+D/110),g=wW/2+2,ps=[];
 /* 角R付きトッププレート＋取付穴の目印（4隅） */
 const rp=Math.min(10,W*.14),pl=rrect(-W/2,-W/2,W/2,W/2,rp).map(p=>[p[1],H-t,p[0]]);
 ps.push(...prism(pl,[0,t,0],true));
 const hd=Math.max(5,W*.09),ho=W/2-Math.max(8,W*.16);
 for(const sx0 of [-ho,ho])for(const sz0 of [-ho,ho])ps.push(...cylP([sx0,H+.002,sz0],[0,-1,0],hd/2,.3,10));
 /* 旋回ベアリング部（自在・ストッパー付） */
 const top=H-t-hf*.42;
 if(s.k!=='固定'){
  ps.push(...cylP([0,H-t-hf*.18,0],[0,1,0],W*.36,hf*.18,24));
  ps.push(...frustum([0,top,0],W*.29,[0,H-t-hf*.18,0],W*.33,[1,0,0],[0,0,1],24));
 }else{
  ps.push(...boxP(-D*.32,top,-g-ft,D*.32,H-t,g+ft));
 }
 /* テーパー形状のフォーク（左右側板＋上板） */
 const sx=D*.32,ar=Math.max(6,D*.15);
 ps.push(...boxP(-sx,top-ft,-g-ft,sx,top,g+ft));
 const forkProf=[];
 forkProf.push([-sx,top-ft],[sx,top-ft]);
 for(let i=0;i<=8;i++){const a=-Math.PI*i/8;forkProf.push([ar*Math.cos(a),D/2+ar*Math.sin(a)])}
 for(const z of [g,-g-ft]){
  const fp=forkProf.map(p=>[p[0],p[1],z]);
  ps.push(...prism(fp,[0,0,ft],true));
 }
 /* 車輪（タイヤ外周・両側面取り・リム・ハブ・六角車軸ボルト） */
 const bevel=Math.min(3.5,wW*.14),rTire=D/2,rSh=rTire-bevel*.65,rRim=D*.33,rHub=D*.17;
 ps.push(...cylP([0,D/2,-wW/2+bevel],[0,0,1],rTire,wW-2*bevel,28));
 ps.push(...frustum([0,D/2,-wW/2],rSh,[0,D/2,-wW/2+bevel],rTire,[1,0,0],[0,1,0],28));
 ps.push(...frustum([0,D/2,wW/2-bevel],rTire,[0,D/2,wW/2],rSh,[1,0,0],[0,1,0],28));
 ps.push(...cylP([0,D/2,-wW/2-.4],[0,0,1],rRim,wW+.8,22));
 ps.push(...cylP([0,D/2,-wW/2-1.3],[0,0,1],rHub,wW+2.6,16));
 const axR=Math.max(2.6,D*.055);
 ps.push(...cylP([0,D/2,-g-ft-2.2],[0,0,1],axR,2*(g+ft)+4.4,6));
 /* ストッパー付：踏板付きブレーキレバー */
 if(s.k==='ストッパー付'){
  const bx0=ar*.85,by0=D*.52,bx1=sx+D*.22,by1=D*.27,pw=g+ft*1.3;
  ps.push(...prism([[bx0,by0,g],[bx0,by0-ft*1.1,g],[bx1,by1-ft,g],[bx1,by1,g]],[0,0,ft*1.2],true));
  ps.push(...boxP(bx1-D*.04,by1-ft*.9,g-ft*.5,bx1+D*.12,by1+ft*.4,pw+ft));
 }
 return{polys:ps,top:[[-W/2,H,W/2],[W/2,H,W/2],[W/2,H,-W/2],[-W/2,H,-W/2]]};
}
/* JIS の六角ボルト・ナット・平座金（目安）：M → [二面幅, 頭の高さ, ナット高さ, 座金外径, 座金厚] */
const BOLT={3:[5.5,2,2.4,7,.5],4:[7,2.8,3.2,9,.8],5:[8,3.5,4,10,1],6:[10,4,5,12.5,1.6],8:[13,5.3,6.5,17,1.6],10:[17,6.4,8,21,2],12:[19,7.5,10,24,2.3],16:[24,10,13,30,3.2],20:[30,12.5,16,37,3],24:[36,15,19,44,4]};
/* JIS 六角穴付きボルト（目安）：M → [頭の径, 頭の高さ, 六角穴の二面幅] */
const CAP={3:[5.5,3,2.5],4:[7,4,3],5:[8.5,5,4],6:[10,6,5],8:[13,8,6],10:[16,10,8],12:[18,12,10],16:[24,16,14],20:[30,20,17],24:[36,24,19]};
const boltM=d=>{let m=0;for(const k in BOLT)if(+k<=d-.3)m=+k;return m};
/* 取付面は座面（下向き）。ボルトは軸が取付面の下（相手の穴の中）へ、頭・ナットは上へ */
function makeBolt(s){
 const [sf,k,m,wd,wt]=BOLT[s.M],w=s.w==='平座金'?wt:0,R=sf/Math.sqrt(3),ps=[],hx=y=>{const a=[];for(let i=0;i<6;i++){const t=Math.PI/6+i*Math.PI/3;a.push([R*Math.cos(t),y,R*Math.sin(t)])}return a};
 if(w)ps.push(...cylP([0,0,0],[0,1,0],wd/2,w,32));
 if(s.type==='capbolt'){/* 丸い頭に六角穴：上面は円と六角のあいだの帯、六角穴は頭の高さの6割 */
  const [dk,ck,hs]=CAP[s.M],N=24,y0=w,y1=w+ck,yd=y1-ck*.6,rr=dk/2,P=(r,t,y)=>[r*Math.cos(t),y,r*Math.sin(t)],hr=t=>{const a=((t%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6;return hs/2/Math.cos(a)};
  for(let i=0;i<N;i++){const t0=2*Math.PI*i/N,t1=2*Math.PI*(i+1)/N,o=[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)];
   ps.push(poly([P(rr,t0,y0),P(rr,t1,y0),P(rr,t1,y1),P(rr,t0,y1)],o),poly([P(rr,t0,y1),P(rr,t1,y1),P(hr(t1),t1,y1),P(hr(t0),t0,y1)],[0,1,0]),poly([P(hr(t0),t0,y1),P(hr(t1),t1,y1),P(hr(t1),t1,yd),P(hr(t0),t0,yd)],mul(o,-1)))}
  ps.push(poly(Array.from({length:N},(_,i)=>P(rr,2*Math.PI*i/N,y0)),[0,-1,0]),poly(Array.from({length:N},(_,i)=>P(hr(2*Math.PI*i/N),2*Math.PI*i/N,yd)),[0,1,0]))}
 else ps.push(...prism(hx(w),[0,s.L!==undefined?k:m,0],true));
 if(s.L!==undefined)for(const q of cylP([0,w-s.L,0],[0,1,0],s.M/2,s.L,20)){q.tag=-5;ps.push(q)}/* -5＝ねじ山表示のときは隠す軸 */
 const h=Math.max(w?wd:0,s.type==='capbolt'?CAP[s.M][0]:sf)/2;return{polys:ps,n:[0,-1,0],top:[[-h,0,-h],[h,0,-h],[h,0,h],[-h,0,h]],pieces:[]};
}
function adjDims(M){return{B:Math.round(Math.max(25,M*3)),bt:Math.round(6+M*.4),sf:Math.round(M*1.6),nt:Math.round(M*.8)}}
function makeAdjuster(s){
 const M=s.M,H=s.H,{B,bt,sf,nt}=adjDims(M),ps=[],rB=B/2,rN=sf/Math.sqrt(3);
 const hx=y=>Array.from({length:6},(_,i)=>{const a=Math.PI/6+i*Math.PI/3;return[rN*Math.cos(a),y,rN*Math.sin(a)]});
 /* ツバ付き皿状ベース（標準アジャスターボルト風：平ツバ→テーパーお椀→首段） */
 const y1=bt*.22,y2=bt*.82;
 ps.push(...cylP([0,0,0],[0,1,0],rB,y1,28));
 ps.push(...frustum([0,y1,0],rB*.8,[0,y2,0],rN*.76,[1,0,0],[0,0,1],28));
 ps.push(...frustum([0,y2,0],rN*.76,[0,bt,0],rN*.6,[1,0,0],[0,0,1],24));
 /* 根元ダブルナット（下：薄めのロックナット／上：本ナット） */
 const h1=Math.min(nt*.62,Math.max(2,(H-bt)*.45)),h2=nt*.82,gap=.6;
 if(H>=bt+h1+h2+gap+4){
  ps.push(...prism(hx(bt),[0,h1,0],true));
  ps.push(...cylP([0,bt+h1,0],[0,1,0],sf*.43,gap,16));
  ps.push(...prism(hx(bt+h1+gap),[0,h2,0],true));
 }else if(H>=bt+nt+2){
  ps.push(...prism(hx(bt),[0,nt,0],true));
 }
 /* ねじ軸（上部をわずかに面取り） */
 const ch=Math.min(1.5,M*.12);
 for(const q of cylP([0,bt,0],[0,1,0],M/2,Math.max(1,H-bt-ch),20)){q.tag=-5;ps.push(q)}
 for(const q of frustum([0,H-ch,0],M/2,[0,H,0],M/2*.82,[1,0,0],[0,0,1],20)){q.tag=-5;ps.push(q)}
 return{polys:ps,top:hx(H)};
}
/* 皿ボルト（90°皿頭＋六角穴、頭の上面 Y=0 が相手面とツライチになる） */
function makeCsBolt(s){
 const M=s.M,L=s.L,dk=M*2,kh=M/2,N=24,hs=CAP[M]?CAP[M][2]*.78:M*.58,yd=-Math.min(kh*.72,M*.34);
 const P=(r,t,y)=>[r*Math.cos(t),y,r*Math.sin(t)],hr=t=>{const a=((t%(Math.PI/3))+Math.PI/3)%(Math.PI/3)-Math.PI/6;return hs/2/Math.cos(a)};
 const ps=[];
 /* 円すい皿頭側面（y=-kh 半径M/2 → y=0 半径dk/2）＋上面リング＋六角穴 */
 for(let i=0;i<N;i++){
  const t0=2*Math.PI*i/N,t1=2*Math.PI*(i+1)/N,o=[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)];
  const nCone=norm([o[0],-1,o[2]]);
  ps.push(poly([P(M/2,t0,-kh),P(M/2,t1,-kh),P(dk/2,t1,0),P(dk/2,t0,0)],nCone));
  ps.push(poly([P(dk/2,t0,0),P(dk/2,t1,0),P(hr(t1),t1,0),P(hr(t0),t0,0)],[0,1,0]));
  ps.push(poly([P(hr(t0),t0,0),P(hr(t1),t1,0),P(hr(t1),t1,yd),P(hr(t0),t0,yd)],mul(o,-1)));
 }
 ps.push(poly(Array.from({length:N},(_,i)=>P(hr(2*Math.PI*i/N),2*Math.PI*i/N,yd)),[0,1,0]));
 /* ねじ軸（y=-L から y=-kh、ねじ山表示時は隠す -5 タグ） */
 const shL=Math.max(1,L-kh);
 for(const q of cylP([0,-L,0],[0,1,0],M/2,shL,20)){q.tag=-5;ps.push(q)}
 const h=dk/2;
 return{polys:ps,n:[0,-1,0],top:[[-h,0,-h],[h,0,-h],[h,0,h],[-h,0,h]],pieces:[]};
}
/* 三角ガセットプレート（溶接補強リブ・角逃げC付き）。XY平面の直角三角を +Z に厚み T 押し出し */
function makeGusset(s){
 const {A,B,T,C}=s,pts2=C>0?[[C,0],[A,0],[0,B],[0,C]]:[[0,0],[A,0],[0,B]];
 const p0=pts2.map(([x,y])=>[x,y,0]),p1=pts2.map(([x,y])=>[x,y,T]);
 const polys=prism(p0,[0,0,T],true);
 const faces=[],edges=[];
 const addF=(id,name,n,pts)=>{const f={id,name,...frameFor(norm(n),pts),pts};faces.push(f);return f};
 const fBack=addF('back','背面',[0,0,-1],p0),fFront=addF('front','正面',[0,0,1],p1);
 const sideF=[];
 for(let i=0;i<pts2.length;i++){
  const j=(i+1)%pts2.length,a=pts2[i],b=pts2[j],n=[b[1]-a[1],-(b[0]-a[0]),0];
  const q=[p0[i],p0[j],p1[j],p1[i]];
  let id,nm;
  if(Math.abs(a[1])<1e-6&&Math.abs(b[1])<1e-6){id='bottom';nm='下面'}
  else if(Math.abs(a[0])<1e-6&&Math.abs(b[0])<1e-6){id='left';nm='左端面'}
  else if(n[0]>0&&n[1]>0){id='slant';nm='斜辺面'}
  else{id='relief';nm='角逃げ面'}
  sideF.push(addF(id,nm,n,q));
 }
 const addE=(a,b,f1,f2)=>edges.push({id:[f1.id,f2.id].sort().join('/'),a,b,n1:f1.n,n2:f2.n,f:[f1.id,f2.id],name:`${f1.name}と${f2.name}`,len:len(sub(b,a))});
 for(let i=0;i<pts2.length;i++){
  const j=(i+1)%pts2.length,fA=sideF[(i-1+pts2.length)%pts2.length],fB=sideF[i];
  addE(p0[i],p1[i],fA,fB);
  addE(p0[i],p0[j],fBack,fB);
  addE(p1[i],p1[j],fFront,fB);
 }
 const piece={pl:polys.map(q=>({n:q.plane.n,w:q.plane.w})),vs:polys.flatMap(q=>q.vs)};
 return{polys,faces,edges,cyls:[],pieces:[piece]};
}
/* 丸プレート・フランジ（外径D×厚みT、内径d>0でリング状）。中心 (D/2, y, D/2) */
function makeDisc(s){
 const D=s.D,T=s.T,d=s.d||0,ro=D/2,ri=d/2,N=36,polys=[],pieces=[],cyls=[];
 const P=(r,i,y)=>{const a=2*Math.PI*i/N;return[ro+r*Math.cos(a),y,ro+r*Math.sin(a)]};
 const outBot=Array.from({length:N},(_,i)=>P(ro,i,0)),outTop=Array.from({length:N},(_,i)=>P(ro,i,T));
 if(!(ri>0)){
  polys.push(poly(outBot.slice(),[0,-1,0]),poly(outTop.slice(),[0,1,0]));
  for(let i=0;i<N;i++){
   const j=(i+1)%N,am=2*Math.PI*(i+.5)/N,n=[Math.cos(am),0,Math.sin(am)];
   polys.push(poly([outBot[i],outBot[j],outTop[j],outTop[i]],n));
  }
  const pcP=Array.from({length:16},(_,i)=>{const a=2*Math.PI*i/16;return[ro+ro*Math.cos(a),0,ro+ro*Math.sin(a)]});
  const ps=prism(pcP,[0,T,0],true);
  pieces.push({pl:ps.map(q=>({n:q.plane.n,w:q.plane.w})),vs:ps.flatMap(q=>q.vs)});
 }else{
  const inBot=Array.from({length:N},(_,i)=>P(ri,i,0)),inTop=Array.from({length:N},(_,i)=>P(ri,i,T));
  for(let i=0;i<N;i++){
   const j=(i+1)%N,am=2*Math.PI*(i+.5)/N,n=[Math.cos(am),0,Math.sin(am)];
   polys.push(poly([outBot[i],outBot[j],outTop[j],outTop[i]],n));
   polys.push(poly([inBot[i],inTop[i],inTop[j],inBot[j]],mul(n,-1)));
   polys.push(poly([outTop[i],outTop[j],inTop[j],inTop[i]],[0,1,0]));
   polys.push(poly([outBot[i],inBot[i],inBot[j],outBot[j]],[0,-1,0]));
  }
  /* 当たり判定用：12分割の凸台形柱（内穴を通るパイプ等と誤干渉しない） */
  const Ns=12;
  for(let i=0;i<Ns;i++){
   const a0=2*Math.PI*i/Ns,a1=2*Math.PI*(i+1)/Ns;
   const q=[[ro+ro*Math.cos(a0),0,ro+ro*Math.sin(a0)],[ro+ro*Math.cos(a1),0,ro+ro*Math.sin(a1)],[ro+ri*Math.cos(a1),0,ro+ri*Math.sin(a1)],[ro+ri*Math.cos(a0),0,ro+ri*Math.sin(a0)]];
   const ps=prism(q,[0,T,0],true);
   pieces.push({pl:ps.map(p=>({n:p.plane.n,w:p.plane.w})),vs:ps.flatMap(p=>p.vs)});
  }
 }
 const fTop={id:'top',name:'上面',...frameFor([0,1,0],outTop),pts:outTop};
 const fBot={id:'bottom',name:'下面',...frameFor([0,-1,0],outBot),pts:outBot};
 cyls.push({id:'cyl1',p0:[ro,0,ro],ax:[0,1,0],ur:[1,0,0],vr:[0,0,1],c:[ro,ro],r:ro,s:0,sw:Math.PI*2,full:true,conc:1,L:T,name:'外周'});
 if(ri>0)cyls.push({id:'cyl2',p0:[ro,0,ro],ax:[0,1,0],ur:[1,0,0],vr:[0,0,1],c:[ro,ro],r:ri,s:0,sw:Math.PI*2,full:true,conc:-1,L:T,name:'内周'});
 return{polys,faces:[fTop,fBot],edges:[],cyls,pieces};
}
/* 4辺曲げ棚板・トレイ（Tジョイントなしの14面水密構造＋5箱の当たり判定） */
function makeBendBox(s){
 const {L,W,H,t}=s,down=!!(s.dir&&s.dir.startsWith('下'));
 const Y=y=>down?H-y:y,N=n=>down?[n[0],-n[1],n[2]]:n;
 const Q=(pts,n)=>poly(pts.map(p=>[p[0],Y(p[1]),p[2]]),N(n));
 const polys=[
  /* 外側：底面＋4側面 */
  Q([[0,0,0],[L,0,0],[L,0,W],[0,0,W]],[0,-1,0]),
  Q([[0,0,W],[L,0,W],[L,H,W],[0,H,W]],[0,0,1]),
  Q([[0,0,0],[0,H,0],[L,H,0],[L,0,0]],[0,0,-1]),
  Q([[0,0,0],[0,0,W],[0,H,W],[0,H,0]],[-1,0,0]),
  Q([[L,0,0],[L,H,0],[L,H,W],[L,0,W]],[1,0,0]),
  /* 縁（4つの台形ストリップ：頂点完全一致） */
  Q([[0,H,0],[L,H,0],[L-t,H,t],[t,H,t]],[0,1,0]),
  Q([[0,H,W],[t,H,W-t],[L-t,H,W-t],[L,H,W]],[0,1,0]),
  Q([[0,H,0],[t,H,t],[t,H,W-t],[0,H,W]],[0,1,0]),
  Q([[L,H,0],[L,H,W],[L-t,H,W-t],[L-t,H,t]],[0,1,0]),
  /* 内側：内底＋4内壁 */
  Q([[t,t,t],[L-t,t,t],[L-t,t,W-t],[t,t,W-t]],[0,1,0]),
  Q([[t,t,t],[L-t,t,t],[L-t,H,t],[t,H,t]],[0,0,1]),
  Q([[t,t,W-t],[t,H,W-t],[L-t,H,W-t],[L-t,t,W-t]],[0,0,-1]),
  Q([[t,t,t],[t,H,t],[t,H,W-t],[t,t,W-t]],[1,0,0]),
  Q([[L-t,t,t],[L-t,t,W-t],[L-t,H,W-t],[L-t,H,t]],[-1,0,0])
 ];
 const F=(id,name,pts,n)=>({id,name,...frameFor(n,pts),pts});
 const faces=down?[
  F('top','上面',[[0,H,0],[L,H,0],[L,H,W],[0,H,W]],[0,1,0]),
  F('bottom','下面（内裏）',[[t,H-t,t],[L-t,H-t,t],[L-t,H-t,W-t],[t,H-t,W-t]],[0,-1,0]),
  F('bottom2','下縁',[[0,0,0],[L,0,0],[L,0,W],[0,0,W]],[0,-1,0]),
  F('front','正面',[[0,0,W],[L,0,W],[L,H,W],[0,H,W]],[0,0,1]),
  F('back','背面',[[0,0,0],[L,0,0],[L,H,0],[0,H,0]],[0,0,-1]),
  F('left','左端面',[[0,0,0],[0,0,W],[0,H,W],[0,H,0]],[-1,0,0]),
  F('right','右端面',[[L,0,0],[L,0,W],[L,H,W],[L,H,0]],[1,0,0])
 ]:[
  F('bottom','下面',[[0,0,0],[L,0,0],[L,0,W],[0,0,W]],[0,-1,0]),
  F('top','上面（内底）',[[t,t,t],[L-t,t,t],[L-t,t,W-t],[t,t,W-t]],[0,1,0]),
  F('top2','上縁',[[0,H,0],[L,H,0],[L,H,W],[0,H,W]],[0,1,0]),
  F('front','正面',[[0,0,W],[L,0,W],[L,H,W],[0,H,W]],[0,0,1]),
  F('back','背面',[[0,0,0],[L,0,0],[L,H,0],[0,H,0]],[0,0,-1]),
  F('left','左端面',[[0,0,0],[0,0,W],[0,H,W],[0,H,0]],[-1,0,0]),
  F('right','右端面',[[L,0,0],[L,0,W],[L,H,W],[L,H,0]],[1,0,0])
 ];
 const yA=down?H-t:0,yB=down?H:t,wA=down?0:t,wB=down?H-t:H;
 const pieces=[
  boxPiece([0,yA,0],[L,yB,W]),
  boxPiece([0,wA,0],[L,wB,t]),
  boxPiece([0,wA,W-t],[L,wB,W]),
  boxPiece([0,wA,t],[t,wB,W-t]),
  boxPiece([L-t,wA,t],[L,wB,W-t])
 ];
 return{polys,faces,edges:[],cyls:[],pieces};
}
function rrect(z0,y0,z1,y1,r){const o=[],N=6;[[z1-r,y0+r,-90],[z1-r,y1-r,0],[z0+r,y1-r,90],[z0+r,y0+r,180]].forEach(([cz,cy,a0])=>{for(let k=0;k<=N;k++){const a=(a0+90*k/N)*Math.PI/180;o.push([cz+r*Math.cos(a),cy+r*Math.sin(a),k<N?1:0])}});return o}
const revF=p=>{const n=p.length;return p.map((_,k)=>{const q=p[n-1-k];return[q[0],q[1],p[(2*n-2-k)%n][2]]})};
function rect(z0,y0,z1,y1){return[[z0,y0],[z1,y0],[z1,y1],[z0,y1]]}
function circ(cz,cy,r){const a=[];for(let i=0;i<48;i++){const t=i/48*Math.PI*2;a.push([cz+r*Math.cos(t),cy+r*Math.sin(t)])}return a}
const fmtN=x=>String(Math.round(x*10)/10);
/* --- 曲げ板金ヘルパー（2D (z,y) 座標、進行方向の左側が板厚側） --- */
function bendlPts(s){const th=s.ang*Math.PI/180;return[[s.A*Math.cos(th),s.A*Math.sin(th)],[0,0],[s.B,0]]}
function benduPts(s){return[[0,s.B],[0,0],[s.H,0],[s.H,s.B]]}
function bendzPts(s){return[[0,0],[s.A,0],[s.A,s.H-s.t],[s.A-s.t+s.B,s.H-s.t]]}
function bendSheetPairs(P,t,R){
 const nrm=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
 const lft=e=>[-e[1],e[0]],out=[];
 const push=(o,i,a)=>out.push([o[0],o[1],i[0],i[1],a?1:0]);
 {const e=nrm([P[1][0]-P[0][0],P[1][1]-P[0][1]]),n=lft(e);push(P[0],[P[0][0]+t*n[0],P[0][1]+t*n[1]],0)}
 for(let k=1;k<P.length-1;k++){
  const e1=nrm([P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]]),e2=nrm([P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]]);
  const n1=lft(e1),n2=lft(e2),cr=e1[0]*e2[1]-e1[1]*e2[0],sgn=cr>=0?1:-1;
  const phi=Math.acos(Math.max(-1,Math.min(1,e1[0]*e2[0]+e1[1]*e2[1])));
  if(phi<1e-6){push(P[k],[P[k][0]+t*n1[0],P[k][1]+t*n1[1]],0);continue}
  if(!(R>0)){
   const bi=nrm([n1[0]+n2[0],n1[1]+n2[1]]),sc=t/Math.cos(phi/2);
   push(P[k],[P[k][0]+sc*bi[0],P[k][1]+sc*bi[1]],0);continue;
  }
  const rO=sgn>0?R+t:R,rI=sgn>0?R:R+t,d=rO*Math.tan(phi/2);
  const C=[P[k][0]-d*e1[0]+sgn*rO*n1[0],P[k][1]-d*e1[1]+sgn*rO*n1[1]];
  const pS=[P[k][0]-d*e1[0],P[k][1]-d*e1[1]],a0=Math.atan2(pS[1]-C[1],pS[0]-C[0]);
  const N=Math.max(4,Math.min(10,Math.round(phi/(Math.PI/2)*6)));
  for(let j=0;j<=N;j++){
   const a=a0+sgn*phi*j/N,ca=Math.cos(a),sa=Math.sin(a);
   push([C[0]+rO*ca,C[1]+rO*sa],[C[0]+rI*ca,C[1]+rI*sa],j<N);
  }
 }
 {const M=P.length-1,e=nrm([P[M][0]-P[M-1][0],P[M][1]-P[M-1][1]]),n=lft(e);push(P[M],[P[M][0]+t*n[0],P[M][1]+t*n[1]],0)}
 return out;
}
function bendSheetLoop(P,t,R){
 const pr=bendSheetPairs(P,t,R),o=pr.map(q=>[q[0],q[1],q[4]]),m=pr.length;
 /* 内側の弧フラグは逆順にずらす */
 const inn=pr.slice().reverse().map((q,k)=>[q[2],q[3],k<m-1&&pr[m-2-k][4]?1:0]);
 return[...o,...inn];
}
function bendSheetCaps(P,t,R){
 const pr=bendSheetPairs(P,t,R),out=[];
 for(let k=0;k<pr.length-1;k++){
  const a=pr[k],b=pr[k+1];
  if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6&&Math.hypot(a[2]-b[2],a[3]-b[3])<1e-6)continue;
  out.push([[a[0],a[1]],[b[0],b[1]],[b[2],b[3]],[a[2],a[3]]]);
 }
 return out;
}
function bendDev(P,t,R){
 const nrm=v=>{const l=Math.hypot(v[0],v[1])||1;return[v[0]/l,v[1]/l]};
 let len=0,ded=0,ba=0;
 for(let k=0;k<P.length-1;k++)len+=Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]);
 for(let k=1;k<P.length-1;k++){
  const e1=nrm([P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]]),e2=nrm([P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]]);
  const cr=e1[0]*e2[1]-e1[1]*e2[0],sgn=cr>=0?1:-1;
  const phi=Math.acos(Math.max(-1,Math.min(1,e1[0]*e2[0]+e1[1]*e2[1])));
  if(phi<1e-6)continue;
  const rO=sgn>0?R+t:R,d=rO*Math.tan(phi/2);
  ded+=2*d;ba+=phi*(R+t*0.4);
 }
 return len-ded+ba;
}
/* --- 曲げパイプ（L/斜め・コの字共通のスイープ生成。両端が端面 left / right） --- */
function bendPipePath(s){
 const th=s.ang*Math.PI/180,R=s.R,Na=Math.max(5,Math.round(s.ang/15)),st=[];
 if(s.L1>0)st.push({p:[0,0,0],t:[1,0,0]});
 for(let j=0;j<=Na;j++){
  const a=th*j/Na;
  st.push({p:[s.L1+R*Math.sin(a),R-R*Math.cos(a),0],t:[Math.cos(a),Math.sin(a),0]});
 }
 if(s.L2>0){const e=st[st.length-1];st.push({p:[e.p[0]+s.L2*e.t[0],e.p[1]+s.L2*e.t[1],0],t:e.t})}
 return st;
}
function bendPipeUPath(s){
 const Wc=s.W-s.D,Hc=s.H-s.D/2,Hc2=(s.H2>0?s.H2:s.H)-s.D/2,R=s.R,leg1=Hc-R,leg2=Hc2-R,top=Wc-2*R,Na=6,st=[];
 if(leg1>1e-6)st.push({p:[0,0,0],t:[0,1,0]});
 for(let j=0;j<=Na;j++){const a=Math.PI/2*j/Na;st.push({p:[R-R*Math.cos(a),leg1+R*Math.sin(a),0],t:[Math.sin(a),Math.cos(a),0]})}
 for(let j=(top>1e-6?0:1);j<=Na;j++){const a=Math.PI/2*j/Na;st.push({p:[Wc-R+R*Math.sin(a),leg1+R*Math.cos(a),0],t:[Math.cos(a),-Math.sin(a),0]})}
 if(leg2>1e-6)st.push({p:[Wc,leg1-leg2,0],t:[0,-1,0]});
 return st;
}
function sweepPipe(st,s,solid){
 const ro=s.D/2,ri=solid?0:s.D/2-s.t,Nr=20,B=[0,0,1],polys=[],pieces=[],cyls=[];
 const rings=st.map(q=>{const N=cross(B,q.t),roP=[],riP=[],pcP=[];
  for(let i=0;i<Nr;i++){const a=2*Math.PI*i/Nr,ca=Math.cos(a),sa=Math.sin(a);
   const d=madd([0,0,0],B,ca,N,sa);roP.push(madd(q.p,d,ro));if(!solid)riP.push(madd(q.p,d,ri))}
  for(let i=0;i<8;i++){const a=2*Math.PI*i/8,d=madd([0,0,0],B,Math.cos(a),N,Math.sin(a));pcP.push(madd(q.p,d,ro))}
  return{p:q.p,t:q.t,N,roP,riP,pcP};
 });
 for(let k=0;k<rings.length-1;k++){
  const A=rings[k],C=rings[k+1],seg=sub(C.p,A.p),sl=len(seg);if(sl<1e-6)continue;
  for(let i=0;i<Nr;i++){
   const j=(i+1)%Nr;
   const om=sub(add(A.roP[i],A.roP[j]),add(A.p,A.p));
   polys.push(poly([A.roP[i],C.roP[i],C.roP[j],A.roP[j]],om));
   if(!solid)polys.push(poly([A.riP[i],A.riP[j],C.riP[j],C.riP[i]],mul(om,-1)));
  }
  /* 直線区間を円筒面 cyl として登録（0°=外側/上、90°=正面 +Z） */
  if(dot(A.t,C.t)>0.9999&&sl>1){
   const ax=mul(seg,1/sl),vr=B,ur=cross(vr,ax);
   cyls.push({id:'cyl'+(cyls.length+1),p0:A.p,ax,ur,vr,c:[A.p[2],A.p[1]],r:ro,s:0,sw:Math.PI*2,full:true,conc:1,L:sl,name:`直線部${cyls.length+1}`});
  }
  /* 当たり判定用：各区間の8角柱（曲げの内側が誤って重なり判定されない） */
  const ps=prism(A.pcP,seg,true),pl=[],vs=[];
  for(const q of ps){pl.push({n:q.plane.n,w:q.plane.w});for(const v of q.vs)vs.push(v)}
  pieces.push({pl,vs});
 }
 const r0=rings[0],rL=rings[rings.length-1],n0=mul(r0.t,-1),nL=rL.t;
 if(solid){polys.push(poly(r0.roP.slice(),n0));polys.push(poly(rL.roP.slice(),nL))}
 else for(let i=0;i<Nr;i++){
  const j=(i+1)%Nr;
  polys.push(poly([r0.roP[i],r0.roP[j],r0.riP[j],r0.riP[i]],n0));
  polys.push(poly([rL.roP[i],rL.riP[i],rL.riP[j],rL.roP[j]],nL));
 }
 const f0={id:'left',...frameFor(n0,r0.roP),pts:r0.roP,name:'端面1'};
 const fL={id:'right',...frameFor(nL,rL.roP),pts:rL.roP,name:'端面2'};
 return{polys,faces:[f0,fL],cyls,pieces};
}
function makeBendPipe(s){return sweepPipe(bendPipePath(s),s,false)}
function makeBendPipeU(s){return sweepPipe(bendPipeUPath(s),s,false)}
function makeBendRound(s){return sweepPipe(bendPipePath(s),s,true)}
function makeBendRoundU(s){return sweepPipe(bendPipeUPath(s),s,true)}
/* 4辺に溝のある角材の断面（反時計回り）。点の3番目が1なら、次の点までは円弧の一部 */
function grooveProfile(s){
 const out=[],sides=[[[0,0],[1,0],[0,1],s.A],[[s.A,0],[0,1],[-1,0],s.B],[[s.A,s.B],[-1,0],[0,-1],s.A],[[0,s.B],[0,-1],[1,0],s.B]];
 const nArc=r=>Math.max(4,Math.min(12,Math.round(r*1.5)));
 for(const [o,t,m,Ls] of sides){
  const P=(a,h,arc)=>out.push([o[0]+t[0]*a+m[0]*h,o[1]+t[1]*a+m[1]*h,arc?1:0]);
  const arc=(ca,ch,r,a0,a1)=>{const N=nArc(r);for(let i=0;i<N;i++){const a=a0+(a1-a0)*i/N;P(ca+r*Math.cos(a),ch+r*Math.sin(a),1)}};
  const c=Ls/2,g0=c-s.G/2,g1=c+s.G/2,R=s.R,r=s.r,H=s.H;
  P(R,0,0);P(g0,0,0);
  if(r>1e-6){arc(g0+r,H-r,r,Math.PI,Math.PI/2);P(g0+r,H,0);arc(g1-r,H-r,r,Math.PI/2,0);P(g1,H-r,0)}else{P(g0,H,0);P(g1,H,0)}
  P(g1,0,0);
  if(R>1e-6)arc(Ls-R,R,R,-Math.PI/2,0);else P(Ls,0,0);
 }
 /* 同じ位置の点（角R=0 のとき）を除く */
 return out.filter((p,i)=>{const q=out[(i+1)%out.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-9});
}
/* 穴のない多角形（反時計回り）を三角形に分ける（耳切り法） */
function earClip(lp){
 const idx=lp.map((_,i)=>i),tris=[],cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 let guard=0;
 while(idx.length>3&&guard++<10000){
  let cut=false;
  for(let k=0;k<idx.length;k++){
   const ia=idx[(k-1+idx.length)%idx.length],ib=idx[k],ic=idx[(k+1)%idx.length],a=lp[ia],b=lp[ib],c=lp[ic];
   if(cr(a,b,c)<=1e-12)continue;
   let inside=false;
   for(const j of idx){if(j===ia||j===ib||j===ic)continue;const p=lp[j];if(cr(a,b,p)>=-1e-12&&cr(b,c,p)>=-1e-12&&cr(c,a,p)>=-1e-12){inside=true;break}}
   if(inside)continue;
   tris.push([a,b,c]);idx.splice(k,1);cut=true;break;
  }
  if(!cut)break;
 }
 if(idx.length===3)tris.push(idx.map(i=>lp[i]));
 return tris;
}
function stockParams(st){const S=STOCKS[st.type]||STOCKS.plate,o={type:STOCKS[st.type]?st.type:'plate'};S.p.forEach(([k,,d])=>{const v=+st[k];o[k]=v>0||(S.z&&S.z.includes(k)&&v===0&&st[k]!==''&&st[k]!==undefined)?v:d});if(S.opt){const v=st[S.opt.k];o[S.opt.k]=S.opt.l.includes(v)?v:S.opt.l[0]}return o}
function stockError(s){
 const t=s.type;
 if(t==='angle'&&!(s.t<s.A&&s.t<s.B))return'厚みは高さ・幅より小さくしてください';
 if(t==='channel'&&!(2*s.t<s.H&&s.t<s.B))return'厚みが大きすぎます';
 if(t==='sqpipe'&&!(2*s.t<s.A&&2*s.t<s.B))return'厚みが大きすぎます';
 if(t==='sqpipe'&&s.R>0&&!(s.R>s.t&&2*s.R<Math.min(s.A,s.B)))return'外Rは0か、厚みより大きく幅・高さの半分未満にしてください';
 if((t==='hbeam'||t==='tbar')&&!((t==='hbeam'?2:1)*s.t2<s.H&&s.t1<s.B))return'厚みが大きすぎます';
 if(t==='lipch'&&!(s.t<s.C&&2*s.C<s.H&&2*s.t<s.A))return'リップは厚みより大きく、幅の半分未満にしてください';
 if((t==='bolt'||t==='nut'||t==='capbolt'||t==='csbolt')&&!(BOLT[s.M]&&(t!=='capbolt'||CAP[s.M])))return`ねじは ${Object.keys(BOLT).map(k=>'M'+k).join('・')} から選んでください`;
 if(t==='csbolt'&&!(s.L>s.M*.8+1))return'全長はねじ径より大きくしてください';
 if(t==='pipe'&&!(2*s.t<s.D))return'厚みが大きすぎます';
 if(t==='gusset'&&s.C>0&&!(s.C<Math.min(s.A,s.B)-1))return'角逃げは横幅・縦高さより小さくしてください';
 if(t==='disc'&&s.d>0&&!(s.d<s.D-1))return'内径は外径より小さくしてください';
 if(t==='bendbox'&&!(2*s.t<Math.min(s.L,s.W)&&s.t<s.H))return'厚みが大きすぎます';
 if(t==='bendl'){if(!(s.ang>=15&&s.ang<=165))return'角度は15〜165°で入れてください';const d=(s.R+s.t)/Math.tan(s.ang*Math.PI/360);if(!(s.t<Math.min(s.A,s.B)&&s.A>d+.5&&s.B>d+.5))return'立上り・底幅が曲げRと厚みに対して小さすぎます'}
 if(t==='bendu'){const d=s.R+s.t;if(!(s.H>2*d+.5&&s.B>d+.5&&s.t<s.B))return'幅・立上りが曲げRと厚みに対して小さすぎます'}
 if(t==='bendz'){const d=s.R+s.t;if(!(s.A>d+.5&&s.B>d+.5&&s.H>2*d+.5&&s.t<Math.min(s.A,s.B,s.H)))return'各寸法が曲げRと厚みに対して小さすぎます'}
 if(t==='bendpipe'){if(!(2*s.t<s.D))return'厚みが大きすぎます';if(!(s.R>s.D/2+1))return'曲げRは外径の半分より大きくしてください';if(!(s.ang>=15&&s.ang<=180))return'角度は15〜180°で入れてください'}
 if(t==='bendpipeu'){const Wc=s.W-s.D,Hc=s.H-s.D/2,Hc2=(s.H2>0?s.H2:s.H)-s.D/2;if(!(2*s.t<s.D))return'厚みが大きすぎます';if(!(s.R>s.D/2+1))return'曲げRは外径の半分より大きくしてください';if(!(Wc>=2*s.R-.01))return'外幅が小さすぎます（外径＋曲げR×2 以上）';if(!(Hc>=s.R-.01&&Hc2>=s.R-.01))return'左・右高さが小さすぎます（外径/2＋曲げR 以上）'}
 if(t==='bendround'){if(!(s.R>s.D/2+1))return'曲げRは直径の半分より大きくしてください';if(!(s.ang>=15&&s.ang<=180))return'角度は15〜180°で入れてください'}
 if(t==='bendroundu'){const Wc=s.W-s.D,Hc=s.H-s.D/2,Hc2=(s.H2>0?s.H2:s.H)-s.D/2;if(!(s.R>s.D/2+1))return'曲げRは直径の半分より大きくしてください';if(!(Wc>=2*s.R-.01))return'外幅が小さすぎます（直径＋曲げR×2 以上）';if(!(Hc>=s.R-.01&&Hc2>=s.R-.01))return'左・右高さが小さすぎます（直径/2＋曲げR 以上）'}
 if(t==='rgroove'){const m=Math.min(s.A,s.B);
  if(!(s.G<m-2*s.R-1))return'溝幅が大きすぎます（外角Rと重なります）';
  if(!(2*s.H<m-1))return'溝深さが大きすぎます（反対側の溝とぶつかります）';
  if(!(s.r<=s.G/2&&s.r<s.H))return'溝底Rは溝幅の半分以下・溝深さ未満にしてください'}
 if(t==='caster'&&!(s.D>=50&&s.D<=200))return'車輪径は50〜200で入れてください';
 if(t==='adjuster'){if(!(s.M>=6&&s.M<=30))return'ねじは M6〜M30 で入れてください';const d=adjDims(s.M);if(!(s.H>=d.bt+d.nt+5))return`高さは ${d.bt+d.nt+5} 以上にしてください`}
 return'';
}
const P3=(x,p)=>[x,p[1],p[0]];
const NAMES={top:'上面',bottom:'下面',front:'正面',back:'背面',left:'左端面',right:'右端面'};
function dirName(n){const a=n.map(Math.abs),i=a.indexOf(Math.max(...a));return i===0?(n[0]>0?'right':'left'):i===1?(n[1]>0?'top':'bottom'):(n[2]>0?'front':'back')}
function frameFor(n,pts){
 const v=Math.abs(n[1])>.9?(n[1]>0?[0,0,-1]:[0,0,1]):norm(sub([0,1,0],mul(n,n[1]))),u=cross(v,n);
 let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of pts){const a=dot(p,u),b=dot(p,v);a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
 return{n,u,v,o:madd(mul(n,dot(n,pts[0])),u,a0,v,b0),su:a1-a0,sv:b1-b0};
}
/* 断面の円弧の区間を「円筒面」として拾う。c=中心(z,y)、s=始まりの角度、sw=回る量（符号つき）、conc=1 出っ張り／-1 へこみ */
function circ3(a,b,c){const d=2*(a[0]*(b[1]-c[1])+b[0]*(c[1]-a[1])+c[0]*(a[1]-b[1]));if(Math.abs(d)<1e-12)return null;const A=a[0]*a[0]+a[1]*a[1],B=b[0]*b[0]+b[1]*b[1],C=c[0]*c[0]+c[1]*c[1];return[(A*(b[1]-c[1])+B*(c[1]-a[1])+C*(a[1]-b[1]))/d,(A*(c[0]-b[0])+B*(a[0]-c[0])+C*(b[0]-a[0]))/d]}
function inSweep(cy,ph){if(cy.full)return true;const T=Math.PI*2,t=cy.sw>0?((ph-cy.s)%T+T)%T:((cy.s-ph)%T+T)%T;return t<=Math.abs(cy.sw)+1e-3}
function cylFaces(loops,curved,L){
 const out=[],lp0=loops[0];let z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;for(const p of lp0){z0=Math.min(z0,p[0]);z1=Math.max(z1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 const pc=[(z0+z1)/2,(y0+y1)/2],used={};
 loops.forEach((lp,li)=>{
  const m=lp.length,isA=i=>!!(curved[li]||lp[(i+m)%m][2]);
  if(!lp.some((_,i)=>isA(i)))return;
  const runs=[];if(lp.every((_,i)=>isA(i)))runs.push(null);else for(let i=0;i<m;i++)if(isA(i)&&!isA(i-1)){let j=i;while(isA(j+1))j++;runs.push([i,j])}
  for(const rn of runs){
   const P=rn?Array.from({length:rn[1]-rn[0]+2},(_,k)=>lp[(rn[0]+k)%m]):lp,full=!rn,n=P.length;
   const c=full?circ3(P[0],P[n/3|0],P[2*n/3|0]):circ3(P[0],P[n>>1],P[n-1]);if(!c)continue;
   const r=Math.hypot(P[0][0]-c[0],P[0][1]-c[1]),ang=q=>Math.atan2(q[1]-c[1],q[0]-c[0]);
   const dir=(P[0][0]-c[0])*(P[1][1]-c[1])-(P[0][1]-c[1])*(P[1][0]-c[0])>0?1:-1,T=Math.PI*2;
   let sw=full?dir*T:((dir*(ang(P[n-1])-ang(P[0])))%T+T)%T*dir;
   const a=P[0],b=P[1],mid=[(a[0]+b[0])/2-c[0],(a[1]+b[1])/2-c[1]],conc=((b[1]-a[1])*mid[0]-(b[0]-a[0])*mid[1])>0?1:-1;
   let name;
   if(full)name=conc>0?'外周':'内周';
   else{/* 出っ張りの角Rは「上・正面の角R4」、へこみの隅Rは「下の隅R2（正面寄り）」のように呼ぶ */
    const pm=ang(P[0])+sw/2,rz=c[0]+r*Math.cos(pm)-pc[0],ry=c[1]+r*Math.sin(pm)-pc[1],mx=Math.max(Math.abs(rz),Math.abs(ry))||1,R1=Math.round(r*10)/10;
    const wy=ry>0?'上':'下',wz=rz>0?'正面':'背面',sy=Math.abs(ry)>mx*.25,sz=Math.abs(rz)>mx*.25;
    if(conc>0)name=`${[sy&&wy,sz&&wz].filter(Boolean).join('・')||'中'}の角R${R1}`;
    else{const yMain=Math.abs(ry)>=Math.abs(rz),main=yMain?wy:wz,sub=yMain?(sz&&wz):(sy&&wy);name=`${main}の隅R${R1}`+(sub?`（${sub}寄り）`:'')}}
   used[name]=(used[name]||0)+1;if(used[name]>1)name+='-'+used[name];
   out.push({id:'cyl'+(out.length+1),c,r,s:ang(P[0]),sw,full,conc,L,name});
  }
 });
 /* 同じ名前が2つ以上なら1つ目にも番号を付ける */
 for(const k in used)if(used[k]>1){const f=out.find(q=>q.name===k);if(f)f.name+='-1'}
 return out;
}
/* 当たり判定用：凸な塊（面の集まり pl と頂点 vs）。点が全部の面の内側なら塊の中 */
function prismPiece(c,L){
 let a=0;for(let i=0;i<c.length;i++){const p=c[i],q=c[(i+1)%c.length];a+=p[0]*q[1]-q[0]*p[1]}
 const q=a<0?c.slice().reverse():c,pl=[{n:[-1,0,0],w:0},{n:[1,0,0],w:L}];
 for(let i=0;i<q.length;i++){const p0=q[i],p1=q[(i+1)%q.length],n=norm([0,-(p1[0]-p0[0]),p1[1]-p0[1]]);if(len(sub(P3(0,p1),P3(0,p0)))<1e-9)continue;pl.push({n,w:dot(n,P3(0,p0))})}
 return{pl,vs:q.flatMap(p=>[P3(0,p),P3(L,p)])};
}
function boxPiece(lo,hi){const pl=[0,1,2].flatMap(k=>{const a=[0,0,0],b=[0,0,0];a[k]=-1;b[k]=1;return[{n:a,w:-lo[k]},{n:b,w:hi[k]}]}),vs=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])vs.push([x,y,z]);return{pl,vs}}
function buildStock(stIn){
 const s0=stockParams(stIn),S0=STOCKS[s0.type];
 if(S0.make){const r=S0.make(s0),f=r.top?{id:'top',...frameFor(r.n||[0,1,0],r.top),pts:r.top,name:'取付面'}:null;let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of r.polys)for(const v of p.vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}return{s:s0,polys:r.polys,faces:r.faces||(f?[f]:[]),edges:r.edges||[],lo,hi,buy:S0.buy?1:0,noFeat:S0.noFeat?1:0,cyls:r.cyls||[],pieces:r.pieces||[boxPiece(lo,hi)]}}
 const s=s0,S=S0,L=s.L,loops=S.loops(s),curved=S.curved||[],polys=[],faces=[],edges=[],used={};
 const fname=n=>{const k=dirName(n);used[k]=(used[k]||0)+1;return used[k]>1?k+used[k]:k};
 const face=(n,pts)=>{const f={id:fname(n),...frameFor(n,pts),pts};f.name=NAMES[f.id.replace(/\d+$/,'')]+(f.id.match(/\d+$/)||[''])[0];faces.push(f);return f};
 const side=[];
 loops.forEach((lp,li)=>{
  const m=lp.length;side[li]=[];
  for(let i=0;i<m;i++){
   const a=lp[i],b=lp[(i+1)%m],n=[0,-(b[0]-a[0]),b[1]-a[1]],nn=norm(n),q=[P3(0,a),P3(0,b),P3(L,b),P3(L,a)];
   polys.push(poly(q,nn));
   if(!curved[li]&&!a[2])side[li][i]=face(nn,q);
  }
 });
 if(S.outerFirst){/* 同じ向きの面は、外側にあるものから番号なし→2→3 の順に名前を付け直す */
  const g={};faces.forEach(f=>{const k=f.id.replace(/\d+$/,'');(g[k]=g[k]||[]).push(f)});
  for(const k in g)g[k].map((f,i)=>[f,i]).sort((x,y)=>(dot(y[0].n,y[0].pts[0])-dot(x[0].n,x[0].pts[0]))||(x[1]-y[1])).forEach(([f],i)=>{f.id=i?k+(i+1):k;f.name=NAMES[k]+(i?i+1:'')});
 }
 const capPieces=S.caps?S.caps(s):S.ring?loops[0].map((p,i)=>{const m=loops[0].length,j=(i+1)%m,inn=loops[1].slice().reverse();return[p,loops[0][j],inn[j],inn[i]]}):[loops[0]];
 const ends=[[0,[-1,0,0]],[L,[1,0,0]]].map(([x,n])=>{capPieces.forEach(c=>polys.push(poly(c.map(p=>P3(x,p)),n)));return face(n,loops[0].map(p=>P3(x,p)))});
 const ename=(f1,f2)=>[f1.id,f2.id].sort().join('/');
 const edge=(a,b,f1,f2)=>edges.push({id:ename(f1,f2),a,b,n1:f1.n,n2:f2.n,f:[f1.id,f2.id],name:`${f1.name}と${f2.name}`,len:len(sub(b,a))});
 loops.forEach((lp,li)=>{
  if(curved[li])return;const m=lp.length;
  for(let i=0;i<m;i++){
   const p0=lp[(i-1+m)%m],p=lp[i],p1=lp[(i+1)%m],c=(p[0]-p0[0])*(p1[1]-p[1])-(p[1]-p0[1])*(p1[0]-p[0]);
   if(c>1e-9&&side[li][(i-1+m)%m]&&side[li][i])edge(P3(0,p),P3(L,p),side[li][(i-1+m)%m],side[li][i]);
  }
  for(let i=0;i<m;i++){if(!side[li][i])continue;const a=lp[i],b=lp[(i+1)%m];edge(P3(0,a),P3(0,b),ends[0],side[li][i]);edge(P3(L,a),P3(L,b),ends[1],side[li][i])}
 });
 let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of polys)for(const v of p.vs)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}
 /* 角パイプ（外Rあり）の外周4面は公称の大外枠（L×A / L×B）を基準にして、ツライチが 0 になるようにする */
 if(s.type==='sqpipe'&&s.R>0){
  const box=[];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])box.push([x,y,z]);
  for(const f of faces){
   if(!/^(top|bottom|front|back)$/.test(f.id))continue;
   const w=dot(f.n,f.o),on=box.filter(p=>Math.abs(dot(f.n,p)-w)<1e-3);
   if(on.length===4){
    const fr=frameFor(f.n,on);
    Object.assign(f,fr,{pts:[fr.o,madd(fr.o,fr.u,fr.su),madd(fr.o,fr.u,fr.su,fr.v,fr.sv),madd(fr.o,fr.v,fr.sv)]});
   }
  }
 }
 return{s,polys,faces,edges,lo,hi,cyls:cylFaces(loops,curved,L),pieces:capPieces.map(c=>prismPiece(c,L))};
}

/* --- 加工の種類 --- pos=面上の位置を使う。f=入力項目 */
const TYPES={
 hole:{t:'穴',on:'face',f:[['x','X',0],['y','Y',0],['d','径',9],['depth','深さ(0=貫通)',0]]},
 cbore:{t:'ザグリ',on:'face',f:[['x','X',0],['y','Y',0],['d','穴径',9],['D','ザグリ径',14],['cd','ザグリ深さ',8.6]]},
 csink:{t:'皿穴',on:'face',f:[['x','X',0],['y','Y',0],['d','穴径',6.6],['D','皿径',13]]},
 tap:{t:'タップ',on:'face',f:[['x','X',0],['y','Y',0],['m','ねじ M',8],['depth','深さ(0=貫通)',0]]},
 rect:{t:'角穴',on:'face',f:[['x','X',0],['y','Y',0],['w','幅（X）',30],['h','高さ（Y）',20],['r','角R',0],['depth','深さ(0=貫通)',0]]},
 miter:{t:'斜め切り',on:'face',nopos:1,f:[['ang','角度',45],['dir','向き',0]]},
 cope:{t:'えぐり（魚口）',on:'face',nopos:1,f:[['D','相手パイプ径',34],['ang','角度(°)',90],['rot','回転(°)',0]]},
 ccut:{t:'角カット',on:'face',nopos:1,corner:1,f:[['a','X方向',10],['b','Y方向',10]]},
 rcut:{t:'Rカット',on:'face',nopos:1,corner:1,f:[['r','半径',10]]},
 slot:{t:'長穴',on:'face',f:[['x','X',0],['y','Y',0],['w','幅',9],['l','全長',25],['a','角度',0]]},
 round:{t:'角R',on:'edge',f:[['r','半径',5]]},
 notch:{t:'切り欠き',on:'edge',f:[['w','幅',20],['h','奥行',20]]},
 chamfer:{t:'面取りC',on:'edge',f:[['c','寸法',2]]}};
function featError(f){
 const g=k=>+f[k];
 if(f.type==='hole'&&!(g('d')>0))return'径を入れてください';
 if(f.type==='cbore'){if(!(g('d')>0))return'穴径を入れてください';if(!(g('D')>g('d')))return'ザグリ径は穴径より大きく';if(!(g('cd')>0))return'ザグリ深さを入れてください'}
 if(f.type==='csink'){if(!(g('d')>0))return'穴径を入れてください';if(!(g('D')>g('d')))return'皿径は穴径より大きく'}
 if(f.type==='tap'&&!(g('m')>=1&&g('m')<=64))return'ねじの呼び径（M1〜M64）を入れてください';
 if(f.type==='slot'){if(!(g('w')>0))return'幅を入れてください';if(!(g('l')>=g('w')))return'全長は幅以上に'}
 if(f.type==='round'&&!(g('r')>0))return'半径を入れてください';
 if(f.type==='chamfer'&&!(g('c')>0))return'寸法を入れてください';
 if(f.type==='notch'&&!(g('w')>0&&g('h')>0))return'幅と奥行を入れてください';
 if(f.type==='rect'){if(!(g('w')>0&&g('h')>0))return'幅と高さを入れてください';if(g('r')<0||g('r')>Math.min(g('w'),g('h'))/2)return'角Rは幅・高さの半分までです'}
 if(f.type==='miter'&&!(g('ang')>0&&g('ang')<=75))return'角度は1〜75°で入れてください';
 if(f.type==='cope'){if(!(g('D')>0))return'相手パイプ径を入れてください';if(!(g('ang')>=15&&g('ang')<=165))return'角度は15〜165°で入れてください'}
 if(f.type==='ccut'&&!(g('a')>0&&g('b')>0))return'X方向・Y方向の長さを入れてください';
 if(f.type==='rcut'&&!(g('r')>0))return'半径を入れてください';
 if(TYPES[f.type]&&TYPES[f.type].corner&&!(Array.isArray(f.pts)&&f.pts.length))return'角の印を触って選んでください';
 return'';
}
/* 材料の厚み（面のその位置から裏へ抜けるまで） */
function thickness(polys,o,dir){
 let best=0;
 for(const p of polys){
  const n=p.plane.n,dn=dot(n,dir);if(dn<1e-9)continue;
  const t=(p.plane.w-dot(n,o))/dn;if(t<1e-6||(best&&t>=best))continue;
  const x=madd(o,dir,t);let ok=true;
  for(let i=0;i<p.vs.length;i++){const a=p.vs[i],b=p.vs[(i+1)%p.vs.length];if(dot(cross(sub(b,a),sub(x,a)),n)<-1e-7){ok=false;break}}
  if(ok)best=t;
 }
 return best;
}
const M=1;/* はみ出し量 */
/* メートル並目ねじ：呼び径 → ピッチ・下穴径 */
const TAPS={3:[.5,2.5],4:[.7,3.3],5:[.8,4.2],6:[1,5],8:[1.25,6.8],10:[1.5,8.5],12:[1.75,10.2],14:[2,12],16:[2,14],18:[2.5,15.5],20:[2.5,17.5],22:[2.5,19.5],24:[3,21],27:[3,24],30:[3.5,26.5]};
function tapInfo(m){const t=TAPS[m];return t?{pitch:t[0],drill:t[1]}:{pitch:0,drill:Math.round(m*.85*10)/10}}
/* 加工の位置と向き：P=位置、n=面の外向き、u・v=面に沿う2方向。曲面（cylN）は x と角度 ang（上=0°、正面=90°）で決める */
const isCylId=id=>/^cyl\d+$/.test(id||'');
function cylBasis(cy){return cy.ax?{p0:cy.p0,ax:cy.ax,ur:cy.ur,vr:cy.vr}:{p0:[0,cy.c[1],cy.c[0]],ax:[1,0,0],ur:[0,1,0],vr:[0,0,1]}}
function featFrame(st,f){
 if(isCylId(f.face)){
  const cy=(st.cyls||[]).find(c=>c.id===f.face);if(!cy)return null;
  const b=cylBasis(cy),ph=(90-(+f.ang||0))*Math.PI/180,rad=madd([0,0,0],b.ur,Math.sin(ph),b.vr,Math.cos(ph)),n=mul(rad,cy.conc),u=b.ax;
  return{P:madd(b.p0,b.ax,+f.x,rad,cy.r),n,u,v:cross(n,u),cy,ph};
 }
 const fc=st.faces.find(x=>x.id===f.face);if(!fc)return null;
 return{P:madd(fc.o,fc.u,+f.x,fc.v,+f.y),n:fc.n,u:fc.u,v:fc.v,fc};
}
/* 曲面の上に乗せた点（タップの 3/4 円を曲面に沿わせる） */
function onCyl(cy,q,off){const b=cylBasis(cy),d=sub(q,b.p0),t=dot(d,b.ax),rv=madd(d,b.ax,-t),rd=len(rv)||1,r=cy.r+off*cy.conc;return madd(b.p0,b.ax,t,rv,r/rd)}
const CYL_T=['hole','tap'];
/* 角カット・Rカットの形：pts は [x, y, 辺1の向き, 辺2の向き]（面の座標・ラジアン）。辺1・2は角から外形に沿って出る向き */
function cornerGeo(st,f){const fc=st.faces.find(q=>q.id===f.face);if(!fc||!Array.isArray(f.pts))return null;
 return f.pts.map(([x,y,a1,a2])=>{const P=madd(fc.o,fc.u,+x,fc.v,+y),e1=madd([0,0,0],fc.u,Math.cos(a1),fc.v,Math.sin(a1)),e2=madd([0,0,0],fc.u,Math.cos(a2),fc.v,Math.sin(a2));
  const sw=Math.abs(Math.cos(a1))>=Math.abs(Math.cos(a2)),th=Math.acos(Math.max(-1,Math.min(1,dot(e1,e2)))),bis=norm(add(e1,e2)),g={P,e1,e2,n:fc.n};
  if(f.type==='ccut'){g.l1=sw?+f.a:+f.b;g.l2=sw?+f.b:+f.a;g.A=madd(P,e1,g.l1);g.B=madd(P,e2,g.l2)}
  else{const r=+f.r,t=r/Math.tan(th/2);g.t=t;g.T1=madd(P,e1,t);g.T2=madd(P,e2,t);g.C=madd(P,bis,r/Math.sin(th/2));g.M=madd(g.C,bis,-r);
   const a=sub(g.T1,g.C),b=sub(g.T2,g.C),an=Math.acos(Math.max(-1,Math.min(1,dot(norm(a),norm(b))))),ax=norm(cross(a,b)),N=12;g.arc=[];
   for(let i=0;i<=N;i++){const q=an*i/N;g.arc.push(add(g.C,madd(mul(a,Math.cos(q)),cross(ax,a),Math.sin(q))))}}
  return g})}
/* 斜め切りの軸：da＝短くなる向き、db＝ヒンジ（残る辺）の向き。a0 の辺を残し、a1 側が span×tan(ang) だけ短くなる */
function miterAx(fc,f){const dg=(+f.dir||0)*Math.PI/180,t=Math.tan(+f.ang*Math.PI/180),da=madd([0,0,0],fc.u,Math.cos(dg),fc.v,Math.sin(dg)),db=cross(fc.n,da),w0=dot(fc.o,fc.n);
 let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const q of fc.pts){a0=Math.min(a0,dot(q,da));a1=Math.max(a1,dot(q,da));b0=Math.min(b0,dot(q,db));b1=Math.max(b1,dot(q,db))}
 return{da,db,t,a0,a1,b0,b1,Q:(a,b,z)=>madd(mul(da,a),db,b,fc.n,w0+z)}}
function cutters(st,f){
 const T=TYPES[f.type];if(!T)return null;
 if(T.on==='edge'){
  const e=st.edges.find(x=>x.id===f.edge);if(!e)return null;
  const ax=norm(sub(e.b,e.a)),E=madd(e.a,ax,-M),n1=e.n1,n2=e.n2,k=f.type==='round'?+f.r:+f.c,Eo=madd(E,n1,M,n2,M);
  let prof;
  if(f.type==='notch'){const w=+f.w,h=+f.h,pr=[madd(E,n2,M,n1,M),madd(E,n2,-w,n1,M),madd(E,n2,-w,n1,-h),madd(E,n2,M,n1,-h)],ps=prism(pr,mul(ax,e.len+2*M),true);return[{polys:ps,parts:[ps]}]}
  if(f.type==='chamfer')prof=[Eo,madd(E,n2,-k,n1,M),madd(E,n2,-k),madd(E,n1,-k),madd(E,n1,-k,n2,M)];
  else{
   const C=madd(E,n1,-k,n2,-k),arc=[];
   for(let i=0;i<=16;i++){const t=Math.PI/2*(1-i/16);arc.push(madd(C,n2,k*Math.cos(t),n1,k*Math.sin(t)))}
   prof=[Eo,madd(E,n2,-k,n1,M),...arc,madd(E,n1,-k,n2,M)];
  }
  const ext=mul(ax,e.len+2*M),polys=prism(prof,ext,f.type==='chamfer');
  const parts=f.type==='chamfer'?[polys]:prof.slice(1,-1).map((p,i)=>prism([prof[0],p,prof[i+2]],ext,true));
  return[{polys,parts}];
 }
 const fr=featFrame(st,f);if(!fr)return null;const fc=fr.fc;
 if(fr.cy){if(!CYL_T.includes(f.type))return'cylonly';if(!inSweep(fr.cy,fr.ph))return'outside'}
 if(T.corner){
  /* 角カット・Rカット：選んだ面に垂直に、部品を貫通して角を落とす */
  const G=cornerGeo(st,f);if(!G||!G.length)return null;const D=len(sub(st.hi,st.lo))+2*M,out=[];
  for(const g of G){const top=q=>madd(q,g.n,M),ext=mul(g.n,-(D+M)),Po=madd(g.P,g.e1,-M,g.e2,-M);
   if(g.arc){const pr=[Po,...g.arc].map(top),ps=prism(pr,ext,false);out.push({polys:ps,parts:pr.slice(1,-1).map((q,i)=>prism([pr[0],q,pr[i+2]],ext,true))})}
   else{const ps=prism([Po,g.A,g.B].map(top),ext,true);out.push({polys:ps,parts:[ps]})}}
  return out;
 }
 if(f.type==='miter'){
  /* 端面を角度 ang で斜めに落とす。dir の向き（面の X から反時計回り）の側が短くなる */
  if(!(fc.id==='left'||fc.id==='right'))return'endonly';
  const {t,a0,a1,b0,b1,db,Q}=miterAx(fc,f),A0=a0-2,A1=a1+2,B0=b0-2;
  const ps=prism([Q(A0,B0,M+2*t),Q(A1,B0,M),Q(A1,B0,-(A1-a0)*t),Q(A0,B0,-(A0-a0)*t)],mul(db,b1-b0+4),true);
  return[{polys:ps,parts:[ps]}];
 }
 if(f.type==='cope'){
  /* 端面を相手パイプ径 D・交差角 ang でえぐる（魚口）。先端（縁）は元の長さ L のまま残る */
  if(!(fc.id==='left'||fc.id==='right'))return'endonly';
  const Rm=+f.D/2,Rp=Math.max(fc.su,fc.sv)/2,th=(+f.ang||90)*Math.PI/180,rr=(+f.rot||0)*Math.PI/180;
  const dLat=madd([0,0,0],fc.v,Math.cos(rr),fc.u,Math.sin(rr));
  const ax=norm(madd([0,0,0],dLat,Math.sin(th),fc.n,Math.cos(th)));
  const eU=norm(cross(fc.n,ax)),eV=cross(ax,eU);
  const C=madd(fc.o,fc.u,fc.su/2,fc.v,fc.sv/2);
  const off=Rm>Rp?Math.sqrt(Rm*Rm-Rp*Rp)/Math.max(.1,Math.sin(th)):0;
  const Pc=madd(C,fc.n,off),Lext=Math.max(Rm,Rp)*2+len(sub(st.hi,st.lo))+4;
  const ps=prism(ring(madd(Pc,ax,-Lext/2),eU,eV,Rm,segs(Rm*2)),mul(ax,Lext),true);
  return[{polys:ps,parts:[ps]}];
 }
 const P=fr.P,n=fr.n,u=fr.u,v=fr.v,th=thickness(st.polys,madd(P,n,-1e-3),mul(n,-1));
 if(!(th>0))return'empty';
 /* へこんだ曲面（隅R・内周）は穴の縁で面が持ち上がるので、刃物の始まりをその分上げる */
 const hd=Math.max(+f.d||0,+f.D||0,f.type==='tap'?tapInfo(+f.m).drill:0)/2,lift=fr.cy&&fr.cy.conc<0?(hd<fr.cy.r?fr.cy.r-Math.sqrt(fr.cy.r*fr.cy.r-hd*hd):fr.cy.r):0;
 const top=madd(P,n,M+lift),through=th+2*M;
 const one=ps=>({polys:ps,parts:[ps]}),cyl=(d,depth)=>{const N=segs(d);return one(prism(ring(top,u,v,d/2,N),mul(n,-(depth+M+lift)),true))};
 if(f.type==='hole')return[cyl(+f.d,+f.depth>0?+f.depth:through-M)];
 if(f.type==='tap')return[cyl(tapInfo(+f.m).drill,+f.depth>0?+f.depth:through-M)];
 if(f.type==='cbore')return[cyl(+f.D,+f.cd),cyl(+f.d,through-M)];
 if(f.type==='csink'){const h=(f.D-f.d)/2;return[one(frustum(top,f.D/2+M,madd(P,n,-h),f.d/2,u,v,segs(+f.D))),cyl(+f.d,through-M)]}
 if(f.type==='rect'){
  const w=+f.w,h=+f.h,r=Math.max(0,Math.min(+f.r||0,w/2-1e-3,h/2-1e-3)),pr=[];
  const cn=(cx,cy,a0)=>{if(r<1e-6){pr.push(madd(top,u,cx,v,cy));return}for(let i=0;i<=6;i++){const t=a0+Math.PI/2*i/6;pr.push(madd(top,u,cx-Math.sign(cx)*r+r*Math.cos(t),v,cy-Math.sign(cy)*r+r*Math.sin(t)))}};
  cn(w/2,-h/2,-Math.PI/2);cn(w/2,h/2,0);cn(-w/2,h/2,Math.PI/2);cn(-w/2,-h/2,Math.PI);
  return[one(prism(pr,mul(n,-(+f.depth>0?+f.depth+M:through)),true))];
 }
 if(f.type==='slot'){
  const a=(+f.a||0)*Math.PI/180,w=+f.w,h=Math.max(0,(+f.l-w)/2),du=madd([0,0,0],u,Math.cos(a),v,Math.sin(a)),dv=madd([0,0,0],u,-Math.sin(a),v,Math.cos(a)),N=Math.max(10,segs(w)/2|0),pr=[];
  if(h<1e-6)return[cyl(w,through-M)];
  for(let i=0;i<=N;i++){const t=-Math.PI/2+Math.PI*i/N;pr.push(madd(top,du,h+w/2*Math.cos(t),dv,w/2*Math.sin(t)))}
  for(let i=0;i<=N;i++){const t=Math.PI/2+Math.PI*i/N;pr.push(madd(top,du,-h+w/2*Math.cos(t),dv,w/2*Math.sin(t)))}
  return[one(prism(pr,mul(n,-through),true))];
 }
 return null;
}

/* --- 形状を作って、表示用の三角形と輪郭線を返す --- */
function build(model){
 const st=buildStock(model.stock||{}),errs=[],cuts=[];
 const featsIn=st.buy||st.noFeat?[]:(model.features||[]);
 /* 加工が多い部品は自動で円分割を軽くして計算を高速化（12件以下は高精細のまま） */
 const nf=featsIn.length;
 segMin=nf>28?12:nf>12?16:20;segMax=nf>28?18:nf>12?24:48;
 /* 斜め切りの斜面を面（slant-left／slant-right）にする。穴あけ・くっつけに使える。各端の最初の斜め切りだけ */
 featsIn.forEach((f,i)=>{
  const fc=f.type==='miter'&&!featError(f)&&st.faces.find(q=>q.id===f.face&&/^(left|right)$/.test(q.id));if(!fc||st.faces.some(q=>q.id==='slant-'+fc.id))return;
  const m=miterAx(fc,f),pts=fc.pts.map(q=>madd(q,fc.n,-(dot(q,m.da)-m.a0)*m.t));if(pts.some(q=>q[0]<-1e-6||q[0]>st.s.L+1e-6))return;
  st.faces.push({id:'slant-'+fc.id,...frameFor(norm(madd(fc.n,m.da,m.t)),pts),pts,name:(fc.id==='left'?'左':'右')+'の斜面',mi:i});
 });
 featsIn.forEach((f,i)=>{
  const er=featError(f);if(er){errs[i]=er;return}
  let cs;try{cs=cutters(st,f)}catch(e){cs=null}
  if(cs==='empty'){errs[i]='この位置に材料がありません';return}
  if(cs==='endonly'){errs[i]='斜め切り・えぐりは端面（左端面・右端面）に付けます';return}
  if(cs==='cylonly'){errs[i]='曲面には穴・タップだけ付けられます';return}
  if(cs==='outside'){errs[i]='角度がこの曲面の範囲の外です';return}
  if(!cs){errs[i]='対象の面・辺がありません';return}
  for(const c of cs){c.bb=bboxOf(c.polys);c.fi=i;cuts.push(c)}
 });
 segMin=20;segMax=48;
 /* 残る面＝元の面から刃物の断面を引いたもの ＋ 材料の中にある刃物の面（裏返す）。加工0件時はBSP構築を省略 */
 let out;
 if(!cuts.length){
  out=st.polys;
 }else{
  out=[];const inv=new Node(st.polys.map(p=>p.clone()));inv.invert();
  for(const sp of st.polys){const bb=bboxOf([sp]);const cs=cuts.filter(c=>bbHit(c.bb,bb));out.push(...(cs.length?faceMinus(sp,cs):[sp]))}
  cuts.forEach((c,i)=>{
   try{
    let w=inv.clip(c.polys.map(p=>p.clone()));
    for(let j=0;j<cuts.length&&w.length;j++){
     if(j===i)continue;const d=cuts[j];if(!bbHit(c.bb,d.bb))continue;
     if(!d.bsp)d.bsp=new Node(d.polys.map(p=>p.clone()));
     w=d.bsp.clip(w);
    }
    for(const p of w){p.flip();p.tag=c.fi;out.push(p)}
   }catch(e){errs[c.fi]='計算できませんでした'}
  });
 }
 /* 加工（角カット・切り欠き・面取りC・角穴・長穴）で新しく生まれた平面を st.faces に追加し、結合対象にできるようにする */
 {const CUT_F=['ccut','notch','chamfer','rect','slot'],feats0=st.buy?[]:(model.features||[]),groups=new Map(),openFi={};
  for(const p of out){
   if(p.tag<0)continue;const f=feats0[p.tag];if(!f||!CUT_F.includes(f.type))continue;
   if((f.type==='rect'||f.type==='slot')&&!openFi[p.tag]){
    const fr0=featFrame(st,f),fn=fr0?fr0.n:[0,0,0];
    if(p.vs.some(v=>{for(let k=0;k<3;k++){if(Math.abs(fn[k])>.9)continue;if(Math.abs(v[k]-st.lo[k])<1e-2||Math.abs(v[k]-st.hi[k])<1e-2)return true}return false}))openFi[p.tag]=true;
   }
   const n=p.plane.n;
   if(f.type==='rect'&&+f.r>0){const fr=featFrame(st,f);if(fr&&Math.abs(dot(n,fr.u))<.999&&Math.abs(dot(n,fr.v))<.999&&Math.abs(dot(n,fr.n))<.999)continue}
   if(f.type==='slot'){const fr=featFrame(st,f);if(fr){const a=(+f.a||0)*Math.PI/180,dv=madd([0,0,0],fr.u,-Math.sin(a),fr.v,Math.cos(a));if(Math.abs(dot(n,dv))<.999&&Math.abs(dot(n,fr.n))<.999)continue}}
   let area=0;for(let i=1;i<p.vs.length-1;i++)area+=len(cross(sub(p.vs[i],p.vs[0]),sub(p.vs[i+1],p.vs[0])));
   if(area<1e-4)continue;
   const k=p.tag+'|'+n.map(x=>Math.round(x*1e3)).join(',')+'|'+Math.round(p.plane.w*1e2);
   let g=groups.get(k);if(!g)groups.set(k,g={fi:p.tag,f,n,w:p.plane.w,pts:[],area:0});
   g.pts.push(...p.vs);g.area+=area;
  }
  const cnt={};
  for(const g of groups.values()){
   if(g.area<.5)continue;
   const fr=frameFor(g.n,g.pts);if(fr.su<.2||fr.sv<.2)continue;
   const to2=q=>[dot(sub(q,fr.o),fr.u),dot(sub(q,fr.o),fr.v)],h2=hull(g.pts.map(to2));
   const pts=h2.length>=3?h2.map(q=>madd(fr.o,fr.u,q[0],fr.v,q[1])):[fr.o,madd(fr.o,fr.u,fr.su),madd(fr.o,fr.u,fr.su,fr.v,fr.sv),madd(fr.o,fr.v,fr.sv)];
   cnt[g.fi]=(cnt[g.fi]||0)+1;const idx=cnt[g.fi];
   const isOpen=(g.f.type==='rect'||g.f.type==='slot')?!!openFi[g.fi]:true;
   const dn=NAMES[dirName(g.n)]||'';
   const nm=g.f.type==='ccut'?`角カット面${idx>1?idx:''}`:g.f.type==='chamfer'?`面取り面${idx>1?idx:''}`:g.f.type==='notch'?`切り欠き(${dn})`:g.f.type==='rect'?`角穴(${dn})`:`長穴(${dn})`;
   st.faces.push({id:`cut-${g.fi}-${idx}`,...fr,pts,name:nm,cutFi:g.fi,isCut:1,isOpen});
  }
 }
 const r={st,errs,...mesh(out,st)};
 /* 加工で削った所（当たり判定で除く） */
 r.cutPieces=cuts.flatMap(c=>c.parts.map(pt=>({pl:pt.map(q=>({n:q.plane.n,w:q.plane.w})),vs:pt.flatMap(q=>q.vs),fi:c.fi})));
 /* 中心線の元データ：a から方向 d に l0〜l1、r は端から見た円の半径 */
 const axes=[],s=st.s;
 (st.buy||st.noFeat?[]:model.features||[]).forEach((f,i)=>{
  if(errs[i]||!TYPES[f.type]||TYPES[f.type].on!=='face'||TYPES[f.type].nopos)return;const fc=featFrame(st,f);if(!fc)return;
  const P=fc.P,th=thickness(st.polys,madd(P,fc.n,-1e-3),mul(fc.n,-1)),dn=mul(fc.n,-1);
  const dep=(f.type==='hole'||f.type==='tap'||f.type==='rect')&&+f.depth>0?+f.depth:th;
  if(f.type==='slot'){const a=(+f.a||0)*Math.PI/180,w=+f.w,h=Math.max(0,(+f.l-w)/2),du=madd([0,0,0],fc.u,Math.cos(a),fc.v,Math.sin(a));
   for(const k of h>0?[h,-h]:[0])axes.push({a:madd(P,du,k),d:dn,l0:-3,l1:dep+3,r:w/2});
   if(h>0)axes.push({a:madd(P,du,-h-w/2-3),d:du,l0:0,l1:2*h+w+6,r:0,face:fc.n});return}
  axes.push({a:P,d:dn,l0:-3,l1:dep+3,r:f.type==='rect'?Math.max(+f.w,+f.h)/2:Math.max(+f.d||0,+f.D||0,+f.m||0)/2});
 });
 if(s.type==='round'||s.type==='pipe')axes.push({a:[0,s.D/2,s.D/2],d:[1,0,0],l0:-3,l1:s.L+3,r:s.D/2});
 if(s.type==='disc')axes.push({a:[s.D/2,0,s.D/2],d:[0,1,0],l0:-3,l1:s.T+3,r:s.D/2});
 if(s.type==='bendpipe'||s.type==='bendpipeu'||s.type==='bendround'||s.type==='bendroundu'){const bp=(s.type==='bendpipe'||s.type==='bendround')?bendPipePath(s):bendPipeUPath(s);for(let k=0;k<bp.length-1;k++){const d=sub(bp[k+1].p,bp[k].p),l=len(d);if(l>1e-6)axes.push({a:bp[k].p,d:mul(d,1/l),l0:k===0?-3:0,l1:l+(k===bp.length-2?3:0),r:k===0||k===bp.length-2?s.D/2:0})}}
 if(s.type==='caster'){const d=casterDims(s.D);axes.push({a:[0,s.D/2,-d.wW/2-8],d:[0,0,1],l0:0,l1:d.wW+16,r:s.D/2});axes.push({a:[0,-3,0],d:[0,1,0],l0:0,l1:d.H+6,r:0})}
 if(s.type==='adjuster'){const d=adjDims(s.M);axes.push({a:[0,0,0],d:[0,1,0],l0:-3,l1:s.H+3,r:d.B/2})}
 if((s.type==='bolt'||s.type==='nut'||s.type==='capbolt')&&BOLT[s.M]){const b=BOLT[s.M],y0=s.type==='nut'?0:-s.L,hd=s.type==='capbolt'&&CAP[s.M]?CAP[s.M]:[b[0],b[1]];axes.push({a:[0,y0,0],d:[0,1,0],l0:-3,l1:-y0+hd[1]+b[4]+3,r:hd[0]/2})}
 if(s.type==='csbolt'&&BOLT[s.M])axes.push({a:[0,-s.L,0],d:[0,1,0],l0:-3,l1:s.L+3,r:s.M});
 r.axes=axes;
 /* ねじ山（らせん）の元データ。表示するときだけ面を作る。めねじは下穴の壁から内側に山を出す（穴の寸法は変えない） */
 r.threads=[];
 if((s.type==='bolt'||s.type==='capbolt')&&BOLT[s.M]){const p=tapInfo(s.M).pitch,w=s.w==='平座金'?BOLT[s.M][4]:0;r.threads.push({a:[[0,w,0],[0,-1,0],[1,0,0],[0,0,1],s.M/2-.6134*p,s.M/2,p,s.L,false],src:-1})}
 if(s.type==='csbolt'&&BOLT[s.M]){const p=tapInfo(s.M).pitch,kh=s.M/2;if(s.L-kh>p)r.threads.push({a:[[0,-kh,0],[0,-1,0],[1,0,0],[0,0,1],s.M/2-.6134*p,s.M/2,p,s.L-kh,false],src:-1})}
 if(s.type==='adjuster'&&tapInfo(s.M).pitch){const p=tapInfo(s.M).pitch,d=adjDims(s.M);r.threads.push({a:[[0,d.bt,0],[0,1,0],[1,0,0],[0,0,1],s.M/2-.6134*p,s.M/2,p,s.H-d.bt,false],src:-1})}
 (st.buy||st.noFeat?[]:model.features||[]).forEach((f,i)=>{if(f.type!=='tap'||errs[i])return;const fr=featFrame(st,f);if(!fr||fr.cy)return;const ti=tapInfo(+f.m);if(!ti.pitch)return;
  const th=thickness(st.polys,madd(fr.P,fr.n,-1e-3),mul(fr.n,-1)),r0=ti.drill/2-.02;r.threads.push({a:[fr.P,mul(fr.n,-1),fr.u,fr.v,r0-(+f.m-ti.drill)/2,r0,ti.pitch,+f.depth>0?Math.min(+f.depth,th):th,true],src:i})});
 /* タップは、ねじ山の代わりに呼び径の 3/4 円を描く（図面のねじの表し方） */
 const ex=[];
 (st.buy||st.noFeat?[]:model.features||[]).forEach((f,i)=>{if(f.type!=='tap'||errs[i])return;const fc=featFrame(st,f);if(!fc)return;
  const P=madd(fc.P,fc.n,.02),R=+f.m/2,N=36,on=q=>fc.cy?onCyl(fc.cy,q,.02):q;
  for(let k=0;k<N;k++){const a0=Math.PI/2+k/N*1.5*Math.PI,a1=Math.PI/2+(k+1)/N*1.5*Math.PI;ex.push(...on(madd(P,fc.u,R*Math.cos(a0),fc.v,R*Math.sin(a0))),...on(madd(P,fc.u,R*Math.cos(a1),fc.v,R*Math.sin(a1))))}});
 if(ex.length){const L=new Float32Array(r.lines.length+ex.length);L.set(r.lines);L.set(ex,r.lines.length);r.lines=L}
 /* 正味体積（cm³）：加工後の実メッシュから符号付き体積を算出 */
 {let v6=0;const P=r.pos;for(let i=0;i<P.length;i+=9){const ax=P[i],ay=P[i+1],az=P[i+2],bx=P[i+3],by=P[i+4],bz=P[i+5],cx=P[i+6],cy=P[i+7],cz=P[i+8];v6+=ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx)}r.vol=Math.max(0,v6/6000)}
 return r;
}
/* らせん（ねじ山）の面：P0 から dir 方向に len、半径は rMin〜rMaj。internal=めねじ（材料が外側）。表示専用 */
function threadM(P0,dir,u,v,rMin,rMaj,pitch,len,internal){
 const NA=24,K=6,rows=Math.max(2,Math.ceil(len/pitch*K)),pos=[],nor=[];
 const f=p=>{const a=Math.abs(p-.5)*2;return Math.min(1,Math.max(0,(1-a)*1.6-.3))};
 const R=(th,z)=>{const k=f(((z/pitch-th/(2*Math.PI))%1+1)%1);return internal?rMaj-(rMaj-rMin)*k:rMin+(rMaj-rMin)*k};
 const S=(th,z)=>{const r=R(th,z);return madd(P0,dir,z,u,r*Math.cos(th),v,r*Math.sin(th))};
 const Nm=(th,z)=>{const e=1e-3;let n=norm(cross(sub(S(th+e,z),S(th-e,z)),sub(S(th,z+e),S(th,z-e))));if(dot(n,sub(S(th,z),madd(P0,dir,z)))*(internal?-1:1)<0)n=mul(n,-1);return n};
 const G=[],GN=[];for(let j=0;j<=rows;j++){const z=len*j/rows;G.push([]);GN.push([]);for(let i=0;i<=NA;i++){const th=2*Math.PI*i/NA;G[j].push(S(th,z));GN[j].push(Nm(th,z))}}
 const T=(a,b,c,na,nb,nc)=>{pos.push(...a,...b,...c);nor.push(...na,...nb,...nc)};
 for(let j=0;j<rows;j++)for(let i=0;i<NA;i++){T(G[j][i],G[j+1][i],G[j+1][i+1],GN[j][i],GN[j+1][i],GN[j+1][i+1]);T(G[j][i],G[j+1][i+1],G[j][i+1],GN[j][i],GN[j+1][i+1],GN[j][i+1])}
 if(!internal){const c=madd(P0,dir,len);for(let i=0;i<NA;i++)T(c,G[rows][i+1],G[rows][i],dir,dir,dir)}
 return{pos,nor};
}
function mesh(ps,st){
 const key=v=>v.map(x=>Math.round(x*1e4)).join(','),buck=new Map();
 const pinfo=ps.map(p=>{
  const n=p.plane.n;let area=0;for(let i=1;i<p.vs.length-1;i++)area+=len(cross(sub(p.vs[i],p.vs[0]),sub(p.vs[i+1],p.vs[0])));
  for(const v of p.vs){const k=key(v);let b=buck.get(k);if(!b)buck.set(k,b=[]);b.push([n,area])}
  let c=[0,0,0];for(const v of p.vs)c=add(c,v);c=mul(c,1/p.vs.length);
  let fi=-1;st.faces.forEach((f,j)=>{if(fi<0&&(f.isCut?p.tag===f.cutFi:(p.tag<0||f.mi!==undefined))&&dot(n,f.n)>1-1e-6&&Math.abs(p.plane.w-dot(f.n,f.o))<1e-3){const a=dot(sub(c,f.o),f.u),b=dot(sub(c,f.o),f.v);if(a>-1e-3&&a<f.su+1e-3&&b>-1e-3&&b<f.sv+1e-3)fi=j}});
  let ci=-1;
  if(fi<0&&p.tag<0)(st.cyls||[]).forEach((cy,k)=>{if(ci>=0)return;const b=cylBasis(cy);if(Math.abs(dot(n,b.ax))>1e-4)return;const d=sub(c,b.p0),t=dot(d,b.ax);if(t<-.05||t>cy.L+.05)return;const rv=madd(d,b.ax,-t),rd=len(rv);if(rd<1e-9||Math.abs(rd-cy.r)>Math.max(.05,cy.r*.03))return;if(dot(n,rv)/rd*cy.conc<.8)return;if(!inSweep(cy,Math.atan2(dot(rv,b.ur),dot(rv,b.vr))))return;ci=k});
  return{n,fi,ci};
 });
 const pos=[],nor=[],tri=[],src=[],cyl=[],COS=Math.cos(32*Math.PI/180);
 const sn=(v,n)=>{let s=[0,0,0];for(const [m,a] of buck.get(key(v)))if(dot(m,n)>COS)s=add(s,mul(m,a));return len(s)>1e-12?norm(s):n};
 ps.forEach((p,j)=>{
  const {n,fi,ci}=pinfo[j],vs=p.vs;
  for(let i=1;i<vs.length-1;i++){for(const v of [vs[0],vs[i],vs[i+1]]){pos.push(...v);nor.push(...sn(v,n))}tri.push(fi);src.push(p.tag);cyl.push(ci)}
 });
 return{pos:new Float32Array(pos),nor:new Float32Array(nor),tri,src,cyl,lines:featureLines(ps)};
}
/* 角度のついた境目だけを線にする（なめらかな曲面の分割線や同一平面の継ぎ目は出さない） */
function featureLines(ps){
 const COS=Math.cos(30*Math.PI/180),groups=new Map(),pk=new Map(),plist=[];
 const pid=pl=>{const k=[...pl.n.map(x=>Math.round(x*1e4)),Math.round(pl.w*1e3)].join(',');let i=pk.get(k);if(i===undefined){i=plist.length;pk.set(k,i);plist.push(pl.n)}return i};
 for(const p of ps){
  const id=pid(p.plane),n=p.vs.length;
  for(let i=0;i<n;i++){
   const a=p.vs[i],b=p.vs[(i+1)%n],d=sub(b,a),l=len(d);if(l<1e-6)continue;
   let dir=mul(d,1/l),s=1;const ax=Math.abs(dir[0])>1e-6?0:Math.abs(dir[1])>1e-6?1:2;if(dir[ax]<0){dir=mul(dir,-1);s=-1}
   const c=sub(a,mul(dir,dot(a,dir))),k=[...dir.map(x=>Math.round(x*1e4)),...c.map(x=>Math.round(x*1e3))].join(',');
   let g=groups.get(k);if(!g)groups.set(k,g={dir,c,segs:[]});
   let t0=dot(a,g.dir),t1=dot(b,g.dir);if(t0>t1){const t=t0;t0=t1;t1=t}
   g.segs.push([t0,t1,s,id]);
  }
 }
 const out=[];
 for(const g of groups.values()){
  const ts=[...new Set(g.segs.flatMap(s=>[s[0],s[1]]))].sort((a,b)=>a-b),T=[];
  for(const t of ts)if(!T.length||t-T[T.length-1]>1e-5)T.push(t);
  let run=null;
  for(let i=0;i<T.length-1;i++){
   const a=T[i],b=T[i+1],m=(a+b)/2,net=new Map();
   for(const s of g.segs)if(s[0]<m&&s[1]>m)net.set(s[3],(net.get(s[3])||0)+s[2]);
   const live=[...net].filter(([,v])=>v!==0).map(([k])=>k);
   const draw=live.length>0&&!(live.length===2&&dot(plist[live[0]],plist[live[1]])>COS);
   if(draw){if(run&&Math.abs(run[1]-a)<1e-5)run[1]=b;else{if(run)out.push(run);run=[a,b]}}
  }
  if(run)out.push(run);
  for(let i=out.length-1;i>=0&&!out[i].g;i--)out[i].g=g;
 }
 const L=[];for(const r of out){const g=r.g;L.push(...madd(g.c,g.dir,r[0]),...madd(g.c,g.dir,r[1]))}
 return new Float32Array(L);
}
return{cornerGeo,threadM,BOLT,boltM,miterAx,STOCKS,TYPES,inSweep,featFrame,cylBasis,isCylId,onCyl,CYL_T,buildStock,build,stockParams,stockError,featError,tapInfo,casterDims,thickness,v:{add,sub,mul,dot,cross,len,norm,madd}};
})();
if(typeof module!=='undefined')module.exports=CORE;

