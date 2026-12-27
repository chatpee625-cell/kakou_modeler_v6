const C=CORE,V=C.v,T=C.TYPES,ST=C.STOCKS;
const $=id=>document.getElementById(id);
const FACE_T=Object.keys(T).filter(k=>T[k].on==='face'),EDGE_T=Object.keys(T).filter(k=>T[k].on==='edge');
const fmt=v=>v===undefined||v===null||v===''||isNaN(v)?'':String(Math.round(v*100)/100);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const LET='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DEFCOL='#b8c4d3';
const COLORS=[['鋼材',DEFCOL],['黒皮','#6f7780'],['ステンレス','#d5dade'],['アルミ','#e8eaec'],['亜鉛メッキ','#a7b2ab'],['錆止め','#a5503c'],['黒','#3b3e44'],['白','#f0f1f2'],['黄','#e3be3a'],['オレンジ','#e07a2e'],['青','#3d72c0'],['緑','#4c8a58']];
const MATS={SS400:{name:'SS400（鉄）',d:7.85},SUS304:{name:'SUS304（ステンレス）',d:7.93},A6063:{name:'A6063（アルミ）',d:2.70}};
const curMat=()=>MATS[model.mat]?model.mat:'SS400';
const partWeightKg=i=>{const P=parts[i];if(!P||!P.res)return 0;const sp=C.stockParams(model.parts[i].stock),d=sp.type==='caster'?4.2:ST[sp.type].buy?7.85:MATS[curMat()].d;return(P.res.vol||0)*d/1000};
const totalWeightKg=()=>parts.reduce((a,_,i)=>a+partWeightKg(i),0);
const fmtKg=kg=>kg>=10?(Math.round(kg*10)/10).toFixed(1)+' kg':kg>=1?(Math.round(kg*100)/100).toFixed(2)+' kg':Math.round(kg*1000)+' g';
function stockSummary(){
 const grp=new Map();
 model.parts.forEach(P=>{
  const sp=C.stockParams(P.stock),S=ST[sp.type];if(S.buy||sp.type==='plate'||sp.type==='bendbox'||sp.type==='gusset'||sp.type==='disc')return;
  let k='',lb='',len=0;
  if(sp.L>0){
   const sec=S.p.filter(([q])=>q!=='L').map(([q])=>(q==='T'||q==='t'?'t':q==='D'?'φ':'')+fmt(sp[q])).join('×');
   k=sp.type+'|'+sec;lb=`${S.t} ${sec}`;len=sp.L;
  }else if(sp.type==='bendpipe'||sp.type==='bendpipeu'||sp.type==='bendround'||sp.type==='bendroundu'){
   const isP=sp.type.startsWith('bendpipe'),base=isP?'パイプ':'丸鋼',sec=isP?`φ${fmt(sp.D)}×t${fmt(sp.t)}`:`φ${fmt(sp.D)}`;
   k=(isP?'pipe':'round')+'|'+sec;lb=`${base} ${sec}`;
   if(sp.type==='bendpipe'||sp.type==='bendround')len=sp.L1+sp.R*sp.ang*Math.PI/180+sp.L2;
   else{const h2=sp.H2>0?sp.H2:sp.H;len=(sp.H-sp.D/2-sp.R)+(h2-sp.D/2-sp.R)+(sp.W-sp.D-2*sp.R)+Math.PI*sp.R}
  }else return;
  let g=grp.get(k);if(!g)grp.set(k,g={lb,len:0,n:0});g.len+=len;g.n++;
 });
 return[...grp.values()].sort((a,b)=>b.len-a.len);
}

/* ---------- データ（部品の集まり） ---------- */
const defModel=()=>({parts:[{id:'A',stock:{type:'plate',L:150,W:100,T:12},features:[]}]});
function norm(m){
 if(!m||typeof m!=='object')return defModel();
 if(m.stock&&!m.parts)m={parts:[{id:'A',stock:m.stock,features:m.features||[]}]};
 if(!Array.isArray(m.parts))return defModel();
 const ids=new Set(),out=[];
 m.parts.forEach((p,i)=>{
  if(!p||typeof p!=='object')return;let id=String(p.id||LET[i]||'P'+i);while(ids.has(id))id+='2';ids.add(id);
  const o={id,stock:C.stockParams(p.stock||{}),features:Array.isArray(p.features)?p.features.filter(f=>f&&T[f.type]):[]};
  if(typeof p.color==='string'&&/^#[0-9a-f]{6}$/i.test(p.color))o.color=p.color.toLowerCase();
  if(p.join&&typeof p.join==='object'&&p.join.to){o.join={to:String(p.join.to),face:String(p.join.face),my:String(p.join.my),x:+p.join.x||0,y:+p.join.y||0,rot:+p.join.rot||0};if(p.join.c)o.join.c=1;for(const k of ['ang','mx','ma'])if(p.join[k]!==undefined&&isFinite(+p.join[k]))o.join[k]=+p.join[k]}
  if(p.place&&Array.isArray(p.place.t))o.place={t:p.place.t.map(Number),...(Array.isArray(p.place.R)&&p.place.R.length===9?{R:p.place.R.map(Number)}:{})};
  out.push(o);
 });
 const r={parts:out};if(typeof m.name==='string'&&m.name.trim())r.name=m.name.trim().slice(0,60);if(typeof m.mat==='string'&&MATS[m.mat])r.mat=m.mat;return r;
}
let model=norm(store.get('kk-model'));
const vals={};for(const k in T){vals[k]={};T[k].f.forEach(([q,,d])=>vals[k][q]=d)}
const sv=store.get('kk-vals');if(sv)for(const k in sv)if(vals[k])Object.assign(vals[k],sv[k]);
let lastFace=store.get('kk-lastface')||'hole',lastEdge=store.get('kk-lastedge')||'round',lastPartFace={};
let parts=[],sel=null,cursor={a:0,b:0},lock={x:0,y:0},snaps=[],showDims=true,showNotes=!!store.get('kk-notes'),showThread=!!store.get('kk-thread'),solid=!!store.get('kk-solid'),curPart=0;
let showGrid=store.get('kk-grid')!==false,xray=false,hiddenParts=new Set(),measureMode=false,mPts=[];
const isHid=i=>!!(model.parts[i]&&hiddenParts.has(model.parts[i].id));
let hist=[],fut=[],lastSnap=JSON.stringify(model);

/* ---------- 部品の位置（回転＋移動） ---------- */
const I3=[1,0,0,0,1,0,0,0,1];
const ap=(x,p)=>[x.R[0]*p[0]+x.R[1]*p[1]+x.R[2]*p[2]+x.t[0],x.R[3]*p[0]+x.R[4]*p[1]+x.R[5]*p[2]+x.t[1],x.R[6]*p[0]+x.R[7]*p[1]+x.R[8]*p[2]+x.t[2]];
const ad=(x,p)=>[x.R[0]*p[0]+x.R[1]*p[1]+x.R[2]*p[2],x.R[3]*p[0]+x.R[4]*p[1]+x.R[5]*p[2],x.R[6]*p[0]+x.R[7]*p[1]+x.R[8]*p[2]];
const wf=(x,f)=>({...f,o:ap(x,f.o),u:ad(x,f.u),v:ad(x,f.v),n:ad(x,f.n)});
const pidx=id=>model.parts.findIndex(p=>p.id===id);
const isBuy=i=>!!(model.parts[i]&&ST[C.stockParams(model.parts[i].stock).type].buy);
/* 部品Bの面 fb を、相手の面 fa（世界座標）に向かい合わせて置く。x,y は相手の面の左下から、Bの接地面の左下角まで */
function joinXf(fa,fb,J){
 const th=(+J.rot||0)*Math.PI/180,c=Math.cos(th),s=Math.sin(th);
 const tg=[V.madd([0,0,0],fa.u,c,fa.v,s),V.mul(V.madd([0,0,0],fa.u,-s,fa.v,c),-1),V.mul(fa.n,-1)],B=[fb.u,fb.v,fb.n],R=[];
 for(let r=0;r<3;r++)for(let q=0;q<3;q++)R.push(tg[0][r]*B[0][q]+tg[1][r]*B[1][q]+tg[2][r]*B[2][q]);
 const fp=footprint(fa,fb,J.rot),Ro=ad({R,t:[0,0,0]},fb.o),ox=J.c?fp.w/2:0,oy=J.c?fp.h/2:0;
 return{R,t:V.madd(V.sub(fa.o,Ro),fa.u,(+J.x||0)-ox-fp.mu,fa.v,(+J.y||0)-oy-fp.mv)};
}
/* 向き合わせた後の接地面の大きさ（相手の面の X・Y 方向） */
/* ---------- 曲面がからむくっつけ ----------
 面ごとに「接点 O・外向き N・基準方向 T」を出し、自分の N を相手の N と向かい合わせ、T を rot だけ回して合わせる。
 曲面：O=X と角度の点、N=半径方向、T=中心軸。自分が平面なら面の中心、相手が平面なら x,y の点が接点。 */
const isCJ=J=>!!J&&(C.isCylId(J.face)||C.isCylId(J.my));
function contactL(st,id,x,b,mine){
 if(C.isCylId(id)){const cy=st.cyls.find(c=>c.id===id);if(!cy)return null;const cb=C.cylBasis(cy),ph=ang2ph(b),rad=V.madd([0,0,0],cb.ur,Math.sin(ph),cb.vr,Math.cos(ph));return{O:V.madd(cb.p0,cb.ax,x,rad,cy.r),N:V.mul(rad,cy.conc),T:cb.ax}}
 const fc=st.faces.find(f=>f.id===id);if(!fc)return null;return{O:mine?facePt(fc,fc.su/2,fc.sv/2):facePt(fc,x,b),N:fc.n,T:fc.u};
}
const myCx=(st,J)=>J.mx!==undefined?+J.mx:(st.s.L||0)/2,myCa=J=>J.ma!==undefined?+J.ma:180;
function joinXfC(px,stT,stM,J){
 const mc=contactL(stM,J.my,myCx(stM,J),myCa(J),true),tc=contactL(stT,J.face,+J.x||0,C.isCylId(J.face)?(+J.ang||0):(+J.y||0),false);if(!mc||!tc)return null;
 const Ot=ap(px,tc.O),Nt=ad(px,tc.N),Tt=ad(px,tc.T),th=(+J.rot||0)*Math.PI/180,T1=V.madd([0,0,0],Tt,Math.cos(th),V.cross(Nt,Tt),Math.sin(th)),N1=V.mul(Nt,-1),B1=V.cross(N1,T1),Wc=[T1,B1,N1],Lc=[mc.T,V.cross(mc.N,mc.T),mc.N],R=[];
 for(let r=0;r<3;r++)for(let c=0;c<3;c++)R.push(Wc[0][r]*Lc[0][c]+Wc[1][r]*Lc[1][c]+Wc[2][r]*Lc[2][c]);
 return{R,t:V.sub(Ot,ad({R},mc.O))};
}
/* ボルト類がザグリ穴の真上に付いているときの沈み量（ザグリ深さ） */
function sinkOf(j,P){const t=C.stockParams(P.stock).type,J=P.join;if(!(t==='bolt'||t==='capbolt')||!J)return 0;const f=model.parts[j].features.find(f=>f.type==='cbore'&&f.face===J.face&&Math.hypot(+f.x-J.x,+f.y-J.y)<.5);return f?+f.cd:0}
function footprint(fa,fb,rot){
 const th=(+rot||0)*Math.PI/180,c=Math.cos(th),s=Math.sin(th);let mu=1e9,mv=1e9,Mu=-1e9,Mv=-1e9;
 for(const a of [0,fb.su])for(const b of [0,fb.sv]){const u=c*a+s*b,v=s*a-c*b;mu=Math.min(mu,u);mv=Math.min(mv,v);Mu=Math.max(Mu,u);Mv=Math.max(Mv,v)}
 return{mu,mv,w:Mu-mu,h:Mv-mv};
}
let snapReal=false;
/* 公称の大外枠（オブジェクト枠：st.lo..st.hi）を、面 fa の (u,v) 座標に射影した範囲 */
function partBoxOnFace(pi,fa,xfOverride){
 const P=parts[pi],xf=xfOverride||P.xf,lo=P.res.st.lo,hi=P.res.st.hi;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
 for(const a of [lo[0],hi[0]])for(const b of [lo[1],hi[1]])for(const c of [lo[2],hi[2]]){
  const q=V.sub(ap(xf,[a,b,c]),fa.o),u=V.dot(q,fa.u),v=V.dot(q,fa.v);
  if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
 }
 return{u0,u1,v0,v1};
}
/* 加工後の現物シェイプ（実メッシュ頂点）を、面 fa の (u,v) 座標に射影した範囲 */
function partBoundsOnFace(pi,fa,xfOverride){
 const P=parts[pi],xf=xfOverride||P.xf,pos=P.res.pos;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
 if(pos&&pos.length>=9){
  const R=xf.R,t=xf.t,o=fa.o,fu=fa.u,fv=fa.v;
  for(let i=0;i<pos.length;i+=3){
   const px=R[0]*pos[i]+R[1]*pos[i+1]+R[2]*pos[i+2]+t[0]-o[0];
   const py=R[3]*pos[i]+R[4]*pos[i+1]+R[5]*pos[i+2]+t[1]-o[1];
   const pz=R[6]*pos[i]+R[7]*pos[i+1]+R[8]*pos[i+2]+t[2]-o[2];
   const u=px*fu[0]+py*fu[1]+pz*fu[2],v=px*fv[0]+py*fv[1]+pz*fv[2];
   if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
  }
  return{u0,u1,v0,v1};
 }
 return partBoxOnFace(pi,fa,xfOverride);
}
/* 相手面 fa に実際に残っている三角形（加工後の現物面）の (u,v) 範囲 */
function faceMeshBounds(pi,fa){
 const P=parts[pi],st=P.res.st,fi=st.faces.findIndex(f=>f.id===fa.id);
 if(fi<0)return partBoundsOnFace(pi,fa);
 const pos=P.res.pos,tri=P.res.tri,xf=P.xf,R=xf.R,t=xf.t,o=fa.o,fu=fa.u,fv=fa.v;
 let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9,hit=0;
 for(let ti=0;ti<tri.length;ti++){
  if(tri[ti]!==fi)continue;hit=1;
  for(let k=0;k<3;k++){
   const i=ti*9+k*3;
   const px=R[0]*pos[i]+R[1]*pos[i+1]+R[2]*pos[i+2]+t[0]-o[0];
   const py=R[3]*pos[i]+R[4]*pos[i+1]+R[5]*pos[i+2]+t[1]-o[1];
   const pz=R[6]*pos[i]+R[7]*pos[i+1]+R[8]*pos[i+2]+t[2]-o[2];
   const u=px*fu[0]+py*fu[1]+pz*fu[2],v=px*fv[0]+py*fv[1]+pz*fv[2];
   if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;
  }
 }
 return hit?{u0,u1,v0,v1}:partBoundsOnFace(pi,fa);
}
function joinOuterInfo(p){
 const P=model.parts[p],J=P&&P.join;if(!J||isCJ(J))return null;
 const j=pidx(J.to);if(j<0)return null;
 const fa=wface(j,J.face),fb=parts[p].res.st.faces.find(f=>f.id===J.my);if(!fa||!fb)return null;
 const xf0=joinXf(fa,fb,{...J,x:0,y:0});
 const tb=partBoxOnFace(j,fa),mb=partBoxOnFace(p,fa,xf0);
 const tr=faceMeshBounds(j,fa),mr=partBoundsOnFace(p,fa,xf0);
 return{fa,fb,tb,mb,tr,mr,j};
}
const AL_LAB={xl:'左揃え',xc:'X中央',xr:'右揃え',yb:'下揃え',yc:'Y中央',yt:'上揃え'};
function alignJoin(p,mode){
 const info=joinOuterInfo(p);if(!info)return;
 const {tb,mb,tr,mr}=info,J=model.parts[p].join,r2=v=>Math.round(v*100)/100,isX=mode[0]==='x';
 const calc=(tB,mB)=>mode==='xl'?tB.u0-mB.u0:mode==='xc'?(tB.u0+tB.u1-mB.u0-mB.u1)/2:mode==='xr'?tB.u1-mB.u1:mode==='yb'?tB.v0-mB.v0:mode==='yc'?(tB.v0+tB.v1-mB.v0-mB.v1)/2:tB.v1-mB.v1;
 const vBox=r2(calc(tb,mb)),vReal=r2(calc(tr,mr)),cur=isX?(+J.x||0):(+J.y||0),diff=Math.abs(vReal-vBox)>.05;
 const useReal=diff&&Math.abs(cur-vBox)<.02;
 if(isX)J.x=useReal?vReal:vBox;else J.y=useReal?vReal:vBox;
 later(true);fillFields();renderErr();dirty();
 if(diff)toast(useReal?`${AL_LAB[mode]}（現物）`:`${AL_LAB[mode]}（大外）— もう1回で現物`);
}
const cache={},resByKey=new Map();
function buildAll(){
 const alive=new Set();
 parts=model.parts.map(p=>{
  alive.add(p.id);
  const key=JSON.stringify([p.stock,p.features]);
  let c=cache[p.id];
  if(!c||c.key!==key){
   let res=resByKey.get(key);
   if(!res){res=C.build({stock:p.stock,features:p.features});if(resByKey.size>180)resByKey.clear();resByKey.set(key,res)}
   c={key,res};cache[p.id]=c;
  }
  return{id:p.id,res:c.res,jerr:0};
 });
 for(const id in cache)if(!alive.has(id))delete cache[id];
 placeAll();
}
function placeAll(){
 const done=[],busy=[];
 const xfOf=i=>{
  if(done[i])return done[i];const P=model.parts[i];let x=null;
  if(P.join&&!busy[i]){busy[i]=1;const j=pidx(P.join.to);
   if(j>=0&&j!==i){const px=xfOf(j),fa=parts[j].res.st.faces.find(f=>f.id===P.join.face),fb=parts[i].res.st.faces.find(f=>f.id===P.join.my);
    if(isCJ(P.join))x=joinXfC(px,parts[j].res.st,parts[i].res.st,P.join);
    else if(fa&&fb){const W0=wf(px,fa),fbl=fb;const R0=joinXf(W0,fbl,P.join);x=R0;const sk=sinkOf(j,P);if(sk)x.t=V.madd(x.t,W0.n,-sk)}}
   busy[i]=0;if(!x)parts[i].jerr=1}
  if(!x){const pl=P.place;x={R:pl&&pl.R?pl.R.slice():I3.slice(),t:pl&&pl.t?pl.t.slice():[0,0,0]}}
  return done[i]=x;
 };
 parts.forEach((p,i)=>{p.xf=xfOf(i)});
 parts.forEach(p=>{
  p.faces=p.res.st.faces.map(f=>wf(p.xf,f));
  p.edges=p.res.st.edges.map(e=>({...e,a:ap(p.xf,e.a),b:ap(p.xf,e.b),n1:ad(p.xf,e.n1),n2:ad(p.xf,e.n2)}));
  const lo=p.res.st.lo,hi=p.res.st.hi;let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9];
  for(const a of [lo[0],hi[0]])for(const b of [lo[1],hi[1]])for(const c of [lo[2],hi[2]]){const q=ap(p.xf,[a,b,c]);for(let k=0;k<3;k++){L[k]=Math.min(L[k],q[k]);H[k]=Math.max(H[k],q[k])}}
  p.lo=L;p.hi=H;
 });
 hitDirty=true;if(!placing())hitLater();
}
/* ---------- 当たり判定 ----------
 1) 部品・塊の外枠（箱）が重ならなければ調べない
 2) 重なった箱の中に点を並べ、両方の塊の中（0.05mm 内側）にあり、どちらの加工の削り跡にも入っていない点があれば「重なり」
 接しているだけ（面と面がぴったり）は重なりにしない */
const HIT_TOL=.05;let hits=[],hitT=0,hitDirty=false;const placing=()=>!!sel&&(sel.kind==='join'||sel.kind==='place');
const wPiece=(x,pc)=>{const pl=pc.pl.map(h=>{const n=ad(x,h.n);return{n,w:h.w+V.dot(n,x.t)}}),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],W=pc.vs.map(v=>ap(x,v));let cen=[0,0,0];for(const q of W){cen=V.add(cen,q);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k])}}
 const eg=[];for(let i=0;i+1<W.length;i+=2)eg.push([W[i],W[i+1]]);return{pl,lo,hi,eg,cen:V.mul(cen,1/(W.length||1))}};
/* 薄い重なり（穴より少し太い丸棒など）も拾えるよう、塊の稜線に沿った点も調べる */
function edgePts(pc,l,h,out){
 for(const [a,b] of pc.eg){
  const d=V.sub(b,a);let t0=0,t1=1;
  for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-12){if(a[k]<l[k]||a[k]>h[k]){t0=2;break}continue}let u=(l[k]-a[k])/d[k],v=(h[k]-a[k])/d[k];if(u>v){const w=u;u=v;v=w}t0=Math.max(t0,u);t1=Math.min(t1,v)}
  if(t1<t0)continue;const L=V.len(d)*(t1-t0),N=Math.max(1,Math.min(8,Math.ceil(L/3)));
  for(let i=0;i<N;i++){const p=V.madd(a,d,t0+(t1-t0)*(i+.5)/N),to=V.sub(pc.cen,p),dl=V.len(to);out.push(dl>1e-9?V.madd(p,to,Math.min(.15,dl*.5)/dl):p)}
 }
}
const inPc=(pc,p,m)=>{for(const h of pc.pl)if(V.dot(h.n,p)>h.w-m)return false;return true};
const inBox=(b,p,m)=>p[0]>b.lo[0]-m&&p[0]<b.hi[0]+m&&p[1]>b.lo[1]-m&&p[1]<b.hi[1]+m&&p[2]>b.lo[2]-m&&p[2]<b.hi[2]+m;
function checkHits(){
 hitT=0;if(placing())return;hitDirty=false;const out=[];
 /* 実際に外枠が重なる部品だけ世界座標の当たり判定塊を遅延生成する */
 const W=new Array(parts.length);
 const getW=i=>W[i]||(W[i]={pcs:(parts[i].res.st.pieces||[]).map(pc=>wPiece(parts[i].xf,pc)),cuts:(parts[i].res.cutPieces||[]).map(pc=>wPiece(parts[i].xf,pc))});
 const cutAt=(i,p)=>getW(i).cuts.some(c=>inBox(c,p,1e-6)&&inPc(c,p,-1e-6));
 for(let i=0;i<parts.length;i++){
  const A=parts[i];if(!(A.res.st.pieces&&A.res.st.pieces.length))continue;
  for(let j=i+1;j<parts.length;j++){
   const B=parts[j];if(!(B.res.st.pieces&&B.res.st.pieces.length))continue;
   if(A.lo[0]>=B.hi[0]-HIT_TOL||B.lo[0]>=A.hi[0]-HIT_TOL||A.lo[1]>=B.hi[1]-HIT_TOL||B.lo[1]>=A.hi[1]-HIT_TOL||A.lo[2]>=B.hi[2]-HIT_TOL||B.lo[2]>=A.hi[2]-HIT_TOL)continue;
   const wi=getW(i),wj=getW(j);
   let n=0,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
   for(const a of wi.pcs)for(const b of wj.pcs){
    const l=[0,1,2].map(k=>Math.max(a.lo[k],b.lo[k])),h=[0,1,2].map(k=>Math.min(a.hi[k],b.hi[k]));
    if([0,1,2].some(k=>h[k]-l[k]<=2*HIT_TOL))continue;
    const N=[0,1,2].map(k=>Math.max(1,Math.min(8,Math.ceil((h[k]-l[k])/3)))),pts=[];
   for(let x=0;x<N[0];x++)for(let y=0;y<N[1];y++)for(let z=0;z<N[2];z++)pts.push([l[0]+(x+.5)*(h[0]-l[0])/N[0],l[1]+(y+.5)*(h[1]-l[1])/N[1],l[2]+(z+.5)*(h[2]-l[2])/N[2]]);
   edgePts(a,l,h,pts);edgePts(b,l,h,pts);
   for(const p of pts){
    if(!inPc(a,p,HIT_TOL)||!inPc(b,p,HIT_TOL)||cutAt(i,p)||cutAt(j,p))continue;
    n++;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k])}
   }
  }
   if(n)out.push({a:i,b:j,lo,hi,n});
  }
 }
 const changed=JSON.stringify(out.map(h=>[h.a,h.b]))!==JSON.stringify(hits.map(h=>[h.a,h.b]));hits=out;hint();dirty();
 if(changed&&out.length)toast(`⚠ 部品${model.parts[out[0].a].id}と部品${model.parts[out[0].b].id}が重なっています`);
}
const hitLater=()=>{clearTimeout(hitT);hitT=setTimeout(()=>{if(typeof ptrs!=='undefined'&&(ptrs.size||fd)){hitLater();return}checkHits()},250)};
/* 結合でつながった部品の塊（全体寸法は塊ごとに出す） */
function groups(){const r=model.parts.map((_,i)=>i),f=i=>r[i]===i?i:(r[i]=f(r[i])),m=new Map();model.parts.forEach((P,i)=>{const j=P.join?pidx(P.join.to):-1;if(j>=0)r[f(i)]=f(j)});model.parts.forEach((_,i)=>{const k=f(i);if(!m.has(k))m.set(k,[]);m.get(k).push(i)});return[...m.values()]}
function asmBox(ix){let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9];const list=ix?ix.map(i=>parts[i]):parts.filter((_,i)=>!isHid(i));const src=list.length?list:parts;if(!src.length)return{lo:[-75,0,-75],hi:[75,100,75]};for(const p of src)for(let k=0;k<3;k++){L[k]=Math.min(L[k],p.lo[k]);H[k]=Math.max(H[k],p.hi[k])}return{lo:L,hi:H}}

