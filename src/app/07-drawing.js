/* ---------- 図面（A3横・第三角法） ---------- */
const DVIEWS={front:{r:[1,0,0],u:[0,1,0],f:[0,0,-1],t:'正面図'},top:{r:[1,0,0],u:[0,0,-1],f:[0,-1,0],t:'平面図'},right:{r:[0,0,-1],u:[0,1,0],f:[-1,0,0],t:'右側面図'}};
function isoV(){const q=1/Math.sqrt(3),f=[-q,-q,-q],r=V.norm(V.cross(f,[0,1,0]));return{r,u:V.cross(r,f),f,t:'アイソメ図'}}
const pv=(v,p)=>[V.dot(p,v.r),V.dot(p,v.u),V.dot(p,v.f)];
function vbox(v,b){b=b||asmBox();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const a of [b.lo[0],b.hi[0]])for(const c of [b.lo[1],b.hi[1]])for(const d of [b.lo[2],b.hi[2]]){const q=pv(v,[a,c,d]);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}return{x0,y0,x1,y1,w:x1-x0,h:y1-y0}}
function sharpSegs(){const out=[];parts.forEach(P=>{const L=P.res.lines;for(let i=0;i<L.length;i+=6)out.push([ap(P.xf,[L[i],L[i+1],L[i+2]]),ap(P.xf,[L[i+3],L[i+4],L[i+5]])])});return out}
/* 曲面の輪郭（頂点法線の向きが視線で反転するところ） */
function silh(f){
 const out=[],P=POS,N=NORW;
 for(let t=0;t<nTri;t++){
  const i=t*9,n=[0,1,2].map(k=>[N[i+k*3],N[i+k*3+1],N[i+k*3+2]]);
  if(V.dot(n[0],n[1])>.9999&&V.dot(n[0],n[2])>.9999)continue;
  const s=n.map(m=>V.dot(m,f));if(Math.max(...s.map(Math.abs))<.03)continue;
  const p=[0,1,2].map(k=>[P[i+k*3],P[i+k*3+1],P[i+k*3+2]]),q=[];
  for(let k=0;k<3;k++){const a=k,b=(k+1)%3;if((s[a]>0)!==(s[b]>0)){const tt=s[a]/(s[a]-s[b]);q.push(V.add(p[a],V.mul(V.sub(p[b],p[a]),tt)))}}
  if(q.length===2)out.push(q);
 }
 return out;
}
/* 簡易Zバッファで見える線・隠れ線を分ける */
function hiddenLines(v,box,withHidden){
 const RES=1500,ps=Math.max(box.w,box.h,1)/RES,GW=Math.ceil(box.w/ps)+4,GH=Math.ceil(box.h/ps)+4,Z=new Float32Array(GW*GH).fill(Infinity),P=POS;
 const X=p=>(V.dot(p,v.r)-box.x0)/ps+2,Y=p=>(V.dot(p,v.u)-box.y0)/ps+2;
 for(let t=0;t<nTri;t++){
  const i=t*9,a=[P[i],P[i+1],P[i+2]],b=[P[i+3],P[i+4],P[i+5]],c=[P[i+6],P[i+7],P[i+8]];
  const ax=X(a),ay=Y(a),az=V.dot(a,v.f),bx=X(b),by=Y(b),bz=V.dot(b,v.f),cx=X(c),cy=Y(c),cz=V.dot(c,v.f);
  const ar=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(Math.abs(ar)<1e-9)continue;
  const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(GW-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(GH-1,Math.ceil(Math.max(ay,by,cy)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,w0=((bx-px)*(cy-py)-(by-py)*(cx-px))/ar,w1=((cx-px)*(ay-py)-(cy-py)*(ax-px))/ar,w2=1-w0-w1;
   if(w0<-1e-6||w1<-1e-6||w2<-1e-6)continue;const z=w0*az+w1*bz+w2*cz,k=y*GW+x;if(z<Z[k])Z[k]=z}
 }
 const eps=.3+2*ps,seen=(x,y,z)=>{const ix=Math.floor(x),iy=Math.floor(y);let m=-Infinity;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=ix+dx,yy=iy+dy;if(xx<0||yy<0||xx>=GW||yy>=GH)return true;m=Math.max(m,Z[yy*GW+xx])}return z<=m+eps};
 const segs=sharpSegs().concat(silh(v.f)),vis=[],hid=[];
 for(const [a,b] of segs){
  const A=[X(a),Y(a),V.dot(a,v.f)],B=[X(b),Y(b),V.dot(b,v.f)],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.6)continue;
  const n=Math.ceil(L/.7)+1;let run=null,st=null;
  const flush=(t1)=>{if(run===null)return;const p0=lerp3(A,B,st),p1=lerp3(A,B,t1);(run?vis:hid).push([p0,p1]);};
  for(let k=0;k<=n;k++){const t=k/n,p=lerp3(A,B,t),f=seen(p[0],p[1],p[2]);if(f!==run){if(run!==null)flush(t);run=f;st=t}}
  flush(1);
 }
 /* 見える線と重なる隠れ線は消す */
 const M=new Uint8Array(GW*GH);
 for(const [p,q] of vis){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(L/.5)+1;for(let k=0;k<=n;k++){const x=Math.floor(p[0]+(q[0]-p[0])*k/n),y=Math.floor(p[1]+(q[1]-p[1])*k/n);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<GW&&yy<GH)M[yy*GW+xx]=1}}}
 const hid2=[];
 if(withHidden)for(const [p,q] of hid){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(L/.7)+1;let st=null;
  for(let k=0;k<=n;k++){const t=k/n,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,on=M[Math.floor(y)*GW+Math.floor(x)]===1;
   if(!on&&st===null)st=t;if((on||k===n)&&st!==null){const t1=on?(k-1)/n:1;if((t1-st)*L>2.5)hid2.push([lerp3(p,q,st),lerp3(p,q,t1)]);st=null}}}
 const back=s=>s.map(([p,q])=>[[(p[0]-2)*ps+box.x0,(p[1]-2)*ps+box.y0],[(q[0]-2)*ps+box.x0,(q[1]-2)*ps+box.y0]]);
 return{vis:back(vis.filter(([p,q])=>Math.hypot(q[0]-p[0],q[1]-p[1])>.8)),hid:back(hid2)};
}
/* 端点がつながる線分を1本の折れ線にまとめる（破線の模様が途切れないように） */
function chain(segs){
 const k=p=>Math.round(p[0]*50)+','+Math.round(p[1]*50),m=new Map(),used=new Array(segs.length).fill(false),out=[];
 segs.forEach(([p,q],i)=>{for(const [a,e] of [[p,0],[q,1]]){const kk=k(a);let l=m.get(kk);if(!l)m.set(kk,l=[]);l.push([i,e])}});
 const ext=(pl)=>{for(;;){const last=pl[pl.length-1],c=(m.get(k(last))||[]).find(([i])=>!used[i]);if(!c)return;used[c[0]]=true;const [p,q]=segs[c[0]];pl.push(c[1]===0?q:p)}};
 segs.forEach(([p,q],i)=>{if(used[i])return;used[i]=true;const pl=[p,q];ext(pl);pl.reverse();ext(pl);out.push(pl)});
 return out;
}
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(a[2]||0)+((b[2]||0)-(a[2]||0))*t];
function worldAxes(){const out=[];parts.forEach(P=>{for(const x of P.res.axes||[])out.push({a:ap(P.xf,x.a),d:ad(P.xf,x.d),l0:x.l0,l1:x.l1,r:x.r,face:x.face?ad(P.xf,x.face):null})});return out}

function makeDrawing(){
 const b=asmBox(),F=DVIEWS.front,Tv=DVIEWS.top,R=DVIEWS.right,I=isoV(),bF=vbox(F),bT=vbox(Tv),bR=vbox(R),bI=vbox(I);
 /* 先に寸法の段数と注記の数を数えて、配置を決める */
 const VK=['front','top','right'],r2=x=>Math.round(x*100)/100,cnt={},fd=[],calls={front:[],top:[],right:[]};
 for(const k of VK)cnt[k]={h:0,v:0,sx:new Set(),sy:new Set()};
 parts.forEach((Pp,pi)=>{
  const fs=model.parts[pi].features;
  for(const k of VK){const v=DVIEWS[k];
   for(const fc of Pp.faces){
    const facing=V.dot(fc.n,v.f)<-.99,away=V.dot(fc.n,v.f)>.99;if(!facing&&!away)continue;
    const all=fs.filter((f,i)=>f.face===fc.id&&T[f.type]&&T[f.type].on==='face'&&!Pp.res.errs[i]);if(!all.length)continue;
    for(const f of all.filter(f=>T[f.type].nopos&&!T[f.type].corner))calls[k].push({t:callout(f)+(away?'（裏）':''),P:[facePt(fc,fc.su/2,fc.sv/2)],r:0});
    const list=all.filter(f=>!T[f.type].nopos);if(!list.length)continue;
    const cs=[facePt(fc,0,0),facePt(fc,fc.su,0),facePt(fc,0,fc.sv),facePt(fc,fc.su,fc.sv)].map(q=>pv(v,q));
    const x0=Math.min(...cs.map(q=>q[0])),y0=Math.min(...cs.map(q=>q[1])),y1=Math.max(...cs.map(q=>q[1]));
    const pts=list.map(f=>pv(v,facePt(fc,+f.x,+f.y)));
    const hx=[...new Set(pts.map(q=>r2(q[0]-x0)))].filter(d=>d>.05).sort((a,b)=>a-b).slice(0,5).filter(d=>{const key=r2(x0)+'/'+d;if(cnt[k].sx.has(key))return false;cnt[k].sx.add(key);return true});
    const hy=[...new Set(pts.map(q=>r2(q[1]-y0)))].filter(d=>d>.05).sort((a,b)=>a-b).slice(0,5).filter(d=>{const key=r2(y0)+'/'+d;if(cnt[k].sy.has(key))return false;cnt[k].sy.add(key);return true});
    fd.push({k,x0,y0,y1,pts,hx,hy});cnt[k].h+=hx.length;cnt[k].v+=hy.length;
    const groups=new Map();
    for(const f of list){const key=callout(f);let g=groups.get(key);if(!g)groups.set(key,g={f,ps:[]});g.ps.push(facePt(fc,+f.x,+f.y))}
    for(const [key,g] of groups)calls[k].push({t:(g.ps.length>1?g.ps.length+'-':'')+key+(away?'（裏）':''),P:g.ps,r:(g.f.type==='rect'?Math.min(+g.f.w,+g.f.h):Math.max(+g.f.d||0,+g.f.D||0,+g.f.w||0,+g.f.m||0))/2});
   }}
  /* 曲面の穴は、穴の向きにいちばん近い図に注記する */
  {const g=new Map();fs.forEach((f,i)=>{if(Pp.res.errs[i]||!T[f.type]||T[f.type].nopos||!(C.isCylId(f.face)||/^slant-/.test(f.face)))return;const w=featW(pi,f);if(!w)return;let bk=null,bv=.3;for(const k of VK){const d=-V.dot(w.n,DVIEWS[k].f);if(d>bv){bv=d;bk=k}}if(!bk)return;
   const key=bk+'|'+callout(f);let a=g.get(key);if(!a)g.set(key,a={k:bk,f,ps:[]});a.ps.push(w.P)});
   for(const a of g.values())calls[a.k].push({t:(a.ps.length>1?a.ps.length+'-':'')+callout(a.f),P:a.ps,r:Math.max(+a.f.d||0,+a.f.m||0)/2})}
  fs.forEach((f,i)=>{if(Pp.res.errs[i]||!T[f.type]||T[f.type].on!=='edge'||f.type==='notch')return;const e=Pp.edges.find(x=>x.id===f.edge);if(!e)return;const d=V.norm(V.sub(e.b,e.a));
   for(const k of VK)if(Math.abs(V.dot(d,DVIEWS[k].f))>.99){calls[k].push({t:callout(f),P:[e.a],r:0,out:1});break}});
 });
 {const g=new Map();parts.forEach((Pp,pi)=>{if(!isBuy(pi))return;const sp=C.stockParams(model.parts[pi].stock),t=ST[sp.type].t+' '+ST[sp.type].info(sp);let a=g.get(t);if(!a)g.set(t,a=[]);a.push(V.mul(V.add(Pp.lo,Pp.hi),.5))});
  for(const [t,ps] of g)calls.front.push({t:(ps.length>1?ps.length+'-':'')+t,P:ps,r:0})}
 /* 縮尺：3面と寸法が左側の枠に入る最大のもの */
 const SC=[[5,'5:1'],[2,'2:1'],[1,'1:1'],[1/2,'1:2'],[1/2.5,'1:2.5'],[1/3,'1:3'],[1/4,'1:4'],[1/5,'1:5'],[1/10,'1:10'],[1/20,'1:20'],[1/50,'1:50'],[1/100,'1:100']];
 const AW=230,AH=268,GH=Math.min(80,Math.max(28,...calls.front.map(c=>c.t.length*2.75+12))),GS=groups(),leftM=10+7*Math.max(cnt.front.v+GS.length,cnt.top.v+GS.length),topM=4+(cnt.top.h?6+7*cnt.top.h:0),botM=10+7*Math.max(cnt.front.h+GS.length,cnt.right.h+GS.length);let GV=10+5*Math.min(calls.front.length,5);
 let s=SC[SC.length-1][0],sl=SC[SC.length-1][1];
 for(const [k,l] of SC)if((bF.w+bR.w)*k+GH+leftM+8<=AW&&(bT.h+bF.h)*k+GV+topM+botM<=AH){s=k;sl=l;break}
 /* 尺度はそのまま、紙の上下に余白があるときだけ正面図と平面図の間を広げる（最大+15mm） */
 GV+=Math.max(0,Math.min(15,AH-((bT.h+bF.h)*s+GV+topM+botM)));
 const BW=leftM+bF.w*s+GH+bR.w*s+8,BH=topM+bT.h*s+GV+bF.h*s+botM,bx=12+(AW-BW)/2,by=13+(AH-BH)/2;
 const LL={top:[bx+leftM,by+topM+bT.h*s]};LL.front=[LL.top[0],LL.top[1]+GV+bF.h*s];LL.right=[LL.front[0]+bF.w*s+GH,LL.front[1]];
 const BX={front:bF,top:bT,right:bR};
 const map=(k,p)=>[LL[k][0]+(p[0]-BX[k].x0)*s,LL[k][1]-(p[1]-BX[k].y0)*s];
 const P2=(k,p3)=>{const v=DVIEWS[k];return map(k,[V.dot(p3,v.r),V.dot(p3,v.u)])};
 const out=[],f2=x=>Math.round(x*100)/100;
 const path=(segs,cls)=>segs.length?`<path class="${cls}" d="${chain(segs).map(pl=>'M'+pl.map(q=>f2(q[0])+' '+f2(q[1])).join('L')).join('')}"/>`:'';
 const txt=(x,y,t,o={})=>`<text x="${f2(x)}" y="${f2(y)}"${o.a?` text-anchor="${o.a}"`:''}${o.s?` font-size="${o.s}"`:''}${o.rot?` transform="rotate(${o.rot} ${f2(x)} ${f2(y)})"`:''}${o.w?` font-weight="${o.w}"`:''}>${esc(t)}</text>`;
 /* 3面 */
 const boxesTxt=[];
 for(const k of ['front','top','right']){
  const v=DVIEWS[k],hl=hiddenLines(v,BX[k],true);
  out.push(path(hl.vis.map(([p,q])=>[map(k,p),map(k,q)]),'vis'),path(hl.hid.map(([p,q])=>[map(k,p),map(k,q)]),'hid'));
  /* 中心線 */
  const cl=[];
  for(const x of worldAxes()){
   const c=Math.abs(V.dot(x.d,v.f));
   if(x.face){if(Math.abs(V.dot(x.face,v.f))>.99)cl.push([P2(k,V.madd(x.a,x.d,x.l0)),P2(k,V.madd(x.a,x.d,x.l1))]);continue}
   if(c>.99){if(x.r>0){const p=P2(k,x.a),e=x.r*s+2.5;cl.push([[p[0]-e,p[1]],[p[0]+e,p[1]]],[[p[0],p[1]-e],[p[0],p[1]+e]])}}
   else if(c<.02)cl.push([P2(k,V.madd(x.a,x.d,x.l0)),P2(k,V.madd(x.a,x.d,x.l1))]);
  }
  out.push(path(cl,'ctr'));
 }
 /* アイソメ図（隠れ線なし）・部品表は最大24行を1枚目に入れ、超えた分は2枚目に続ける */
 const rowsB=bomRows(),nBom=rowsB.length,p1Max=Math.min(nBom,24);
 const bHdr=7,bRH=p1Max<=16?6:p1Max<=20?5.5:5,bFS=bRH>=5.8?2.8:bRH>=5.4?2.6:2.35;
 const bomH=bHdr+bRH*Math.max(1,p1Max),isoTop=14,isoBot=297-10-34-bomH-6,isoL=250,isoR=406;
 const si=Math.min((isoR-isoL-10)/Math.max(bI.w,1),(isoBot-isoTop-16)/Math.max(bI.h,1)),ix=isoL+(isoR-isoL-bI.w*si)/2,iy=isoTop+8+(isoBot-isoTop-8-bI.h*si)/2+bI.h*si;
 const mapI=p=>[ix+(p[0]-bI.x0)*si,iy-(p[1]-bI.y0)*si];
 {const hl=hiddenLines(I,bI,false);out.push(path(hl.vis.map(([p,q])=>[mapI(p),mapI(q)]),'vis iso'));}
 boxesTxt.push(txt((isoL+isoR)/2,isoTop+4,'アイソメ図（参考・尺度なし）',{a:'middle',s:3.2}));
 /* 寸法 */
 const dm=[],tb=[];const A=2.5,AWd=.6;
 const arrow=(x,y,dx,dy)=>`M${f2(x)} ${f2(y)}L${f2(x+dx*A-dy*AWd)} ${f2(y+dy*A+dx*AWd)}L${f2(x+dx*A+dy*AWd)} ${f2(y+dy*A-dx*AWd)}Z`;
 const arrows=[];
 const dimH=(x1,x2,yb1,yb2,yl,t)=>{if(Math.abs(x2-x1)<.5)return;const lo=Math.min(x1,x2),hi=Math.max(x1,x2),out2=hi-lo<8;
  dm.push([[x1,yb1+(yl>yb1?1:-1)],[x1,yl+(yl>yb1?1.5:-1.5)]],[[x2,yb2+(yl>yb2?1:-1)],[x2,yl+(yl>yb2?1.5:-1.5)]],[[lo-(out2?6:0),yl],[hi+(out2?6:0),yl]]);
  arrows.push(out2?arrow(lo,yl,-1,0):arrow(lo,yl,1,0),out2?arrow(hi,yl,1,0):arrow(hi,yl,-1,0));tb.push(txt((lo+hi)/2,yl-1,t,{a:'middle',s:3}))};
 const dimV=(y1,y2,xb1,xb2,xl,t)=>{if(Math.abs(y2-y1)<.5)return;const lo=Math.min(y1,y2),hi=Math.max(y1,y2),out2=hi-lo<8;
  dm.push([[xb1+(xl>xb1?1:-1),y1],[xl+(xl>xb1?1.5:-1.5),y1]],[[xb2+(xl>xb2?1:-1),y2],[xl+(xl>xb2?1.5:-1.5),y2]],[[xl,lo-(out2?6:0)],[xl,hi+(out2?6:0)]]);
  arrows.push(out2?arrow(xl,lo,0,-1):arrow(xl,lo,0,1),out2?arrow(xl,hi,0,1):arrow(xl,hi,0,-1));tb.push(txt(xl-1,(lo+hi)/2,t,{a:'middle',s:3,rot:-90}))};
 const rows={};for(const k of ['front','top','right'])rows[k]={b:0,l:0,sx:new Set(),sy:new Set()};
 /* 穴の位置の並列寸法（平面図は上側、ほかは下側。縦は左側） */
 const row={};for(const k of VK)row[k]={h:0,v:0};
 const vb=k=>{const ll=map(k,[BX[k].x0,BX[k].y0]),ur=map(k,[BX[k].x1,BX[k].y1]);return{l:ll[0],b:ll[1],r:ur[0],t:ur[1]}};
 for(const e of fd){
  const k=e.k,B=vb(k),pp=e.pts.map(q=>map(k,q)),X0=map(k,[e.x0,0])[0],Yb=map(k,[0,e.y0])[1],Yt=map(k,[0,e.y1])[1];
  for(const d of e.hx){const i=e.pts.findIndex(q=>r2(q[0]-e.x0)===d),x=X0+d*s;
   if(k==='top'){const yl=B.t-8-row[k].h*7;dimH(X0,x,Yt,pp[i][1],yl,fmt(d))}else{const yl=B.b+8+row[k].h*7;dimH(X0,x,Yb,pp[i][1],yl,fmt(d))}row[k].h++}
  for(const d of e.hy){const i=e.pts.findIndex(q=>r2(q[1]-e.y0)===d),y=Yb-d*s,xl=B.l-8-row[k].v*7;dimV(Yb,y,X0,pp[i][0],xl,fmt(d));row[k].v++}
 }
 /* 全体寸法（いちばん外側）。結合でつながった塊ごとに、外へ1段ずつ */
 GS.forEach((gp,gi)=>{const gb=asmBox(gp),o=gi*7,G=k=>{const q=vbox(DVIEWS[k],gb),a=map(k,[q.x0,q.y0]),e=map(k,[q.x1,q.y1]);return{l:a[0],b:a[1],r:e[0],t:e[1],w:q.w,h:q.h}};
  {const B=vb('front'),g=G('front');dimH(g.l,g.r,g.b,g.b,B.b+8+row.front.h*7+o,fmt(g.w));dimV(g.b,g.t,g.l,g.l,B.l-8-row.front.v*7-o,fmt(g.h))}
  {const B=vb('right'),g=G('right');dimH(g.l,g.r,g.b,g.b,B.b+8+row.right.h*7+o,fmt(g.w))}
  {const B=vb('top'),g=G('top');dimV(g.b,g.t,g.l,g.l,B.l-8-row.top.v*7-o,fmt(g.h))}});
 /* 角カット・Rカット・切り欠き：小さいもの（45°で10以下のC、R10以下）は注記、それ以外は寸法線・半径寸法 */
 {const pd=(k,w)=>{const v=DVIEWS[k],x=V.dot(w,v.r),y=-V.dot(w,v.u),l=Math.hypot(x,y)||1;return[x/l,y/l]};
  const dimA=(p,q,o,t)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<.5)return;const u=[(q[0]-p[0])/L,(q[1]-p[1])/L],P=[p[0]+o[0]*6,p[1]+o[1]*6],Q=[q[0]+o[0]*6,q[1]+o[1]*6];
   dm.push([[p[0]+o[0],p[1]+o[1]],[P[0]+o[0]*1.5,P[1]+o[1]*1.5]],[[q[0]+o[0],q[1]+o[1]],[Q[0]+o[0]*1.5,Q[1]+o[1]*1.5]],[P,Q]);arrows.push(arrow(P[0],P[1],u[0],u[1]),arrow(Q[0],Q[1],-u[0],-u[1]));
   let an=Math.atan2(u[1],u[0])*180/Math.PI;if(an>90)an-=180;if(an<-90)an+=180;const ra=an*Math.PI/180,m=[(P[0]+Q[0])/2+Math.sin(ra),(P[1]+Q[1])/2-Math.cos(ra)];tb.push(txt(m[0],m[1],t,{a:'middle',s:3,rot:an}))};
  parts.forEach((Pp,pi)=>model.parts[pi].features.forEach((f,i)=>{if(Pp.res.errs[i]||!T[f.type])return;const W=q=>ap(Pp.xf,q);
   if(T[f.type].corner){const G=C.cornerGeo(Pp.res.st,f);if(!G||!G.length)return;const n=ad(Pp.xf,G[0].n),k=VK.find(k=>Math.abs(V.dot(n,DVIEWS[k].f))>.99);if(!k)return;const pre=G.length>1?G.length+'-':'',g=G[0];
    if(f.type==='rcut'){if(+f.r<=10){calls[k].push({t:pre+callout(f),P:G.map(q=>W(q.M)),r:0});return}
     const c2=P2(k,W(g.C)),m2=P2(k,W(g.M)),l=Math.hypot(m2[0]-c2[0],m2[1]-c2[1])||1,d=[(m2[0]-c2[0])/l,(m2[1]-c2[1])/l];dm.push([c2,[m2[0]+d[0]*8,m2[1]+d[1]*8]]);arrows.push(arrow(m2[0],m2[1],-d[0],-d[1]));tb.push(txt(m2[0]+d[0]*9,m2[1]+d[1]*9+1,pre+'R'+fmt(f.r),{a:d[0]<0?'end':null,s:3}));return}
    if(+f.a===+f.b&&+f.a<=10){calls[k].push({t:pre+callout(f),P:G.map(q=>W(q.P)),r:0});return}
    const p0=P2(k,W(g.P));dimA(p0,P2(k,W(g.A)),pd(k,ad(Pp.xf,V.mul(g.e2,-1))),fmt(g.l1));dimA(p0,P2(k,W(g.B)),pd(k,ad(Pp.xf,V.mul(g.e1,-1))),fmt(g.l2));if(G.length>1)calls[k].push({t:`角カット ${G.length}か所（同寸法）`,P:[W(g.P)],r:0});return}
   if(f.type==='notch'){const e=Pp.edges.find(x=>x.id===f.edge);if(!e)return;const d=V.norm(V.sub(e.b,e.a)),k=VK.find(k=>Math.abs(V.dot(d,DVIEWS[k].f))>.99);if(!k)return;
    const a=P2(k,e.a);dimA(a,P2(k,V.madd(e.a,e.n2,-f.w)),pd(k,e.n1),fmt(f.w));dimA(a,P2(k,V.madd(e.a,e.n1,-f.h)),pd(k,e.n2),fmt(f.h))}}))}
 /* 注記：図の右に並べ、入らなければ図の上に。引出線でつなぐ */
 const placed=[],lead=[];
 for(const k of VK){
  const B=vb(k),lim=k==='front'?vb('right').l-3:244,cx=(B.l+B.r)/2,cy=(B.t+B.b)/2;let upY=B.t-(k==='top'?8+7*row.top.h+2:4);
  for(const c of calls[k].map(c=>({...c,p:c.P.map(q=>P2(k,q)).reduce((a,q)=>q[0]-q[1]>a[0]-a[1]?q:a)})).sort((a,b)=>a.p[1]-b.p[1])){
   const tw=c.t.length*2.75+2;let d=c.out?[c.p[0]-cx,c.p[1]-cy]:[.707,-.707];const l=Math.hypot(...d)||1;d=[d[0]/l,d[1]/l];
   const st=[c.p[0]+d[0]*c.r*s,c.p[1]+d[1]*c.r*s];let ex,ey;
   if(B.r+5+tw<=lim){ex=B.r+5;ey=Math.max(B.t+4,Math.min(B.b-1,st[1]-3));while(placed.some(q=>Math.abs(q[1]-ey)<4.5&&ex<q[0]+q[2]+1&&ex+tw>q[0]-1))ey+=5}
   else{ex=Math.max(14,Math.min(lim-tw,st[0]+3));ey=upY;upY-=5}
   lead.push([st,[ex,ey]],[[ex,ey],[ex+tw,ey]]);
   arrows.push(`M${f2(st[0])} ${f2(st[1])}m-.5 0a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`);
   tb.push(txt(ex+1,ey-1,c.t,{s:3}));placed.push([ex,ey,tw]);
  }
 }
 /* 部品表・品番の風船（アイソメ図に） */
 const bomY=297-10-34-bomH,BL=248,BRx=410;
 const bom=[`<rect class="frm" x="${BL}" y="${bomY}" width="${BRx-BL}" height="${bomH}"/>`];
 const cols=[[BL,12,'品番'],[BL+12,38,'名称'],[BL+50,52,'寸法'],[BL+102,12,'数量'],[BL+114,48,'備考']];
 cols.forEach(([x,w,t])=>{bom.push(txt(x+w/2,bomY+5,t,{a:'middle',s:3,w:700}));if(x>BL)bom.push(`<path class="thin" d="M${x} ${bomY}V${bomY+bomH}"/>`)});
 bom.push(`<path class="thin" d="M${BL} ${bomY+bHdr}H${BRx}"/>`);
 rowsB.slice(0,p1Max).forEach((r,i)=>{const y=bomY+bHdr+bRH*i+bRH*.72;[[r.no,1],[r.name,0],[r.dim,0],[r.qty,1],[r.note,0]].forEach(([t,c],j)=>{const [x,w]=cols[j];bom.push(txt(c?x+w/2:x+1.5,y,clip(String(t),w),{a:c?'middle':null,s:bFS}))});if(i)bom.push(`<path class="thin" d="M${BL} ${bomY+bHdr+bRH*i}H${BRx}"/>`)});
 /* 25種類以上は2枚目以降の部品表（続き）を下に並べる */
 let svgH=297;const extraBom=[];
 if(nBom>p1Max){
  const perP=36,rest=rowsB.slice(p1Max);
  for(let pg=0;pg*perP<rest.length;pg++){
   const chunk=rest.slice(pg*perP,(pg+1)*perP),py=svgH+8,pH=24+7+6.5*chunk.length,PL=16,PR=404;
   extraBom.push(`<rect width="420" height="${pH+16}" y="${py-8}" fill="#fff"/>`);
   extraBom.push(`<rect class="frm" x="${PL-6}" y="${py}" width="400" height="${pH+6}" style="stroke-width:.7"/>`);
   extraBom.push(txt(PL,py+8,`部品表（続き ${pg+2}枚目：${p1Max+pg*perP+1}〜${p1Max+pg*perP+chunk.length} / 全${nBom}種類）`,{s:4.2,w:700}));
   const ty=py+12,tH=7+6.5*chunk.length;
   const c2=[[PL,16,'品番'],[PL+16,58,'名称'],[PL+74,142,'寸法'],[PL+216,18,'数量'],[PL+234,154,'備考']];
   extraBom.push(`<rect class="frm" x="${PL}" y="${ty}" width="${PR-PL}" height="${tH}"/>`);
   c2.forEach(([x,w,t])=>{extraBom.push(txt(x+w/2,ty+4.8,t,{a:'middle',s:3.2,w:700}));if(x>PL)extraBom.push(`<path class="thin" d="M${x} ${ty}V${ty+tH}"/>`)});
   extraBom.push(`<path class="thin" d="M${PL} ${ty+7}H${PR}"/>`);
   chunk.forEach((r,i)=>{const y=ty+7+6.5*i+4.6;[[r.no,1],[r.name,0],[r.dim,0],[r.qty,1],[r.note,0]].forEach(([t,c],j)=>{const [x,w]=c2[j];extraBom.push(txt(c?x+w/2:x+2,y,clip(String(t),w),{a:c?'middle':null,s:3}))});if(i)extraBom.push(`<path class="thin" d="M${PL} ${ty+7+6.5*i}H${PR}"/>`)});
   svgH=py+pH+10;
  }
 }
 const cI=mapI(pv(I,V.mul(V.add(b.lo,b.hi),.5)));
 if(rowsB.length>1||model.parts.length>1)rowsB.forEach(r=>{let best=null;model.parts.forEach((q,i)=>{if(rowKey(i)!==r.key)return;const Pq=parts[i],pp=mapI(pv(I,V.mul(V.add(Pq.lo,Pq.hi),.5)));if(!best||pp[0]+pp[1]>best[0]+best[1])best=pp});const p=best;if(!p)return;let d=[p[0]-cI[0],p[1]-cI[1]];const l=Math.hypot(...d)||1;d=[d[0]/l,d[1]/l];if(l<1)d=[.7,-.7];
  const q=[Math.min(isoR-5,Math.max(isoL+5,p[0]+d[0]*16)),Math.min(isoBot-4,Math.max(isoTop+10,p[1]+d[1]*16))];
  lead.push([p,[q[0]-d[0]*3.5,q[1]-d[1]*3.5]]);bom.push(`<circle class="thin" cx="${f2(q[0])}" cy="${f2(q[1])}" r="3.5"/>`,txt(q[0],q[1]+1.1,String(r.no),{a:'middle',s:3}));arrows.push(`M${f2(p[0])} ${f2(p[1])}m-.5 0a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0`)});
 /* 表題欄 */
 const tbY=297-10-34,d=new Date(),ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const title=[`<rect class="frm" x="${BL}" y="${tbY}" width="${BRx-BL}" height="34"/>`,`<path class="thin" d="M${BL} ${tbY+14}H${BRx}M${BL} ${tbY+24}H${BRx}M${BL+40} ${tbY+14}V${tbY+34}M${BL+82} ${tbY+14}V${tbY+34}M${BL+124} ${tbY+14}V${tbY+34}"/>`,
  txt(BL+2,tbY+4.5,'図名',{s:2.5}),txt((BL+BRx)/2,tbY+11,clip(model.name||'無題',150),{a:'middle',s:5,w:700}),
  txt(BL+2,tbY+18,'尺度',{s:2.5}),txt(BL+20,tbY+22,sl,{a:'middle',s:3.6}),txt(BL+42,tbY+18,'投影法',{s:2.5}),txt(BL+58,tbY+22,'第三角法',{a:'middle',s:3}),
  `<g class="thin"><path d="M${BL+70} ${tbY+17}L${BL+76} ${tbY+18.5}V${tbY+21.5}L${BL+70} ${tbY+23}Z"/><circle cx="${BL+79}" cy="${tbY+20}" r="1.6"/><circle cx="${BL+79}" cy="${tbY+20}" r="3"/></g>`,
  txt(BL+84,tbY+18,'単位',{s:2.5}),txt(BL+103,tbY+22,'mm',{a:'middle',s:3.6}),txt(BL+126,tbY+18,'日付',{s:2.5}),txt(BL+143,tbY+22,ds,{a:'middle',s:3}),
  txt(BL+2,tbY+28,'部品',{s:2.5}),txt(BL+20,tbY+31.5,`${model.parts.length}点`,{a:'middle',s:3.2}),txt(BL+42,tbY+28,'材質',{s:2.5}),txt(BL+61,tbY+31.5,curMat(),{a:'middle',s:3.2}),txt(BL+84,tbY+28,'概算質量',{s:2.5}),txt(BL+103,tbY+31.5,'約'+fmtKg(totalWeightKg()),{a:'middle',s:3.2}),txt(BL+126,tbY+28,'作成',{s:2.5}),txt(BL+143,tbY+31.5,'加工モデラー',{a:'middle',s:2.7})];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="${svgH}mm" viewBox="0 0 420 ${svgH}" font-family="'Noto Sans JP','Hiragino Sans','Yu Gothic','Meiryo',sans-serif">
<style>.vis{stroke:#000;stroke-width:.5;fill:none;stroke-linecap:round}.vis.iso{stroke-width:.35}.hid{stroke:#000;stroke-width:.25;fill:none;stroke-dasharray:2.5 1}.ctr{stroke:#000;stroke-width:.2;fill:none;stroke-dasharray:8 1.2 1 1.2}.dim,.thin{stroke:#000;stroke-width:.18;fill:none}.frm{stroke:#000;stroke-width:.5;fill:none}.arw{fill:#000;stroke:none}text{fill:#000}</style>
<rect width="420" height="297" fill="#fff"/><rect class="frm" x="10" y="10" width="400" height="277" style="stroke-width:.7"/>
${out.join('\n')}
${path(dm,'dim')}${path(lead,'dim')}<path class="arw" d="${arrows.join('')}"/>
${tb.join('')}${boxesTxt.join('')}
${bom.join('')}${title.join('')}${extraBom.join('')}
</svg>`;
 return{svg,scale:sl,rows:rowsB,w:420,h:svgH};
}
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clip=(t,w)=>{const max=Math.floor(w/2.6);return t.length>max?t.slice(0,max-1)+'…':t};
const rowKey=i=>{const P=model.parts[i];return JSON.stringify([C.stockParams(P.stock),P.features,P.color||''])};
function bomRows(){
 const rows=[],keys=new Map();
 model.parts.forEach((P,i)=>{const sp=C.stockParams(P.stock),key=rowKey(i);let r=keys.get(key);
  if(!r){const S=ST[sp.type],cnt={};P.features.forEach(f=>{if(T[f.type])cnt[T[f.type].t]=(cnt[T[f.type].t]||0)+1});
   const col=P.color&&P.color!==DEFCOL?(COLORS.find(c=>c[1]===P.color)||['色指定'])[0]:'';
   const rawDim=stockText(sp),dmM=rawDim.match(/\s*\((展開≈[^)]+)\)$/),dim=dmM?rawDim.slice(0,dmM.index):rawDim;
   const note=S.buy?'購入品':Object.entries(cnt).map(([t,n])=>`${t}${n}`).join(' ');
   r={no:rows.length+1,name:S.t,dim,qty:0,note:[dmM?dmM[1]:'',note,col].filter(Boolean).join(' '),first:i,key};keys.set(key,r);rows.push(r)}
  r.qty++;
  if(sp.w==='平座金'){const k='w'+sp.M;let w=keys.get(k);if(!w){w={no:0,name:'平座金',dim:'M'+sp.M,qty:0,note:'購入品',key:k};keys.set(k,w);rows.push(w)}w.qty++}});
 rows.forEach((r,i)=>r.no=i+1);
 return rows;
}
function openDrawing(){
 flush();if(!model.parts.length){toast('部品を追加してから図面を作成してください');return}
 sheetKind='drawing';sheet.hidden=false;veil.hidden=false;sheet.classList.add('top');
 sheet.innerHTML=`<div class="ph"><h2>図面（A3・第三角法）</h2><button class="x" id="dClose" aria-label="閉じる">✕</button></div><div class="note">作成中…</div>`;
 $('dClose').onclick=closeSheet;
 setTimeout(()=>{
  let D;const th=showThread,hidSave=hiddenParts.size?new Set(hiddenParts):null;if(th||hidSave){if(th)showThread=false;if(hidSave)hiddenParts.clear();assemble()}/* 図面は全表示・ねじ山なしの形から作る */
  try{D=makeDrawing()}catch(e){console.error(e);sheet.querySelector('.note').textContent='図面を作れませんでした：'+e.message;return}finally{if(th||hidSave){if(th)showThread=true;if(hidSave)hidSave.forEach(id=>hiddenParts.add(id));assemble()}}
  const dw=D.w||420,dh=D.h||297,w0=Math.max(240,(sheet.clientWidth||innerWidth||360)-26),h0=Math.round(w0*dh/dw);
  const wrapH=Math.max(220,Math.min(Math.round((innerHeight||640)*.62),Math.round(w0*297/420)+2));
  const svgHtml=D.svg.replace(`width="${dw}mm" height="${dh}mm"`,`width="${w0}" height="${h0}" style="display:block;max-width:none"`);
  sheet.innerHTML=`<div class="ph"><h2>図面（A3・${D.scale}${dh>297?'・複数枚':''}）</h2><button class="x" id="dClose" aria-label="閉じる">✕</button></div>
  <div class="acts" style="flex-wrap:nowrap;gap:6px"><button class="btn pri" id="dSave" style="padding:0 11px;font-size:13px">SVG保存</button><button class="btn" id="dZoom" aria-pressed="false" style="padding:0 11px;font-size:13px">拡大</button><button class="btn" id="dCopy" style="padding:0 11px;font-size:13px">コピー</button><span class="sp"></span><button class="btn" id="dBom" style="padding:0 11px;font-size:13px">CSV</button></div>
  <div id="dWrap" style="flex:none;width:100%;height:${wrapH}px;min-height:220px;overflow:auto;border:1px solid var(--line);border-radius:8px;background:#fff;-webkit-overflow-scrolling:touch"><div id="dIn" style="width:${w0}px;height:${h0}px">${svgHtml}</div></div>
  <div class="note">アプリ内プレビューで保存が効かない場合は「コピー」でSVGを取得してください。PDFはPCブラウザでSVGを開き、印刷（A3横・余白なし）→「PDFに保存」。</div>`;
  $('dClose').onclick=closeSheet;
  $('dSave').onclick=()=>saveFile(`${safeName(model.name)||'加工モデル'}_図面_${stamp()}.svg`,D.svg);
  $('dCopy').onclick=async()=>{try{await navigator.clipboard.writeText(D.svg);toast('SVGをコピーしました')}catch(_){const ta=document.createElement('textarea');ta.value=D.svg;ta.style.cssText='position:fixed;left:-9999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('SVGをコピーしました')}catch(__){toast('コピーできませんでした')}ta.remove()}};
  $('dZoom').onclick=e=>{const z=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',z);e.target.textContent=z?'全体':'拡大';const sw=z?w0*3:w0,sh=Math.round(sw*dh/dw),di=$('dIn'),sv=di&&di.querySelector('svg');if(di){di.style.width=sw+'px';di.style.height=sh+'px'}if(sv){sv.setAttribute('width',sw);sv.setAttribute('height',sh)}};
  $('dBom').onclick=()=>{const csv='﻿品番,名称,寸法,数量,備考\n'+D.rows.map(r=>[r.no,r.name,r.dim,r.qty,r.note].map(x=>`"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');saveFile(`${safeName(model.name)||'加工モデル'}_部品表_${stamp()}.csv`,csv)};
 },30);
}

$('drawBtn').onclick=openDrawing;
/* ---------- 開始 ---------- */
resize();buildAll();assemble();fit();head();select(null);hint();
if(!store.get('kk-seen')){toast('面・辺をタップすると加工できます');store.set('kk-seen',1)}
window.__app={hl:(k)=>hiddenLines(DVIEWS[k],vbox(DVIEWS[k]),true),get POS(){return POS},get nTri(){return nTri},get model(){return model},get parts(){return parts},get sel(){return sel},get cursor(){return cursor},get hits(){return hits},cam,proj,tap,select,key,view,wface,wedge,TEMPLATES,loadModel,totalWeightKg,partWeightKg,checkHits,findBackPart,buildAiPrompt};
