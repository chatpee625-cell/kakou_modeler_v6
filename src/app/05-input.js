/* ---------- 数字の欄を上下にドラッグして増減 ----------
 ゆっくり動かすと約6pxで1目盛り、速く動かすほど大きく進む（最大5倍）。角度は1°で15°の倍数で少し止まる、ねじは規格の並び */
let fd=null,fdJust=false;
const ANGK=['ang','ma','a','rot'],MLIST=[3,4,5,6,8,10,12,14,16,18,20,22,24,27,30];
function fdNext(k,v,s){
 if(k==='m'){let j;if(s>0){j=MLIST.findIndex(m=>m>v+1e-9);if(j<0)j=MLIST.length-1}else{j=-1;MLIST.forEach((m,i)=>{if(m<v-1e-9)j=i});if(j<0)j=0}return MLIST[j]}
 if(ANGK.includes(k))return(((Math.round(v)+s)%360)+360)%360;
 return (k[0]==='p'&&k.length===2)||k==='dp'?Math.round(v)+s:Math.max(0,Math.round(v)+s);
}
panel.addEventListener('pointerdown',e=>{const b=e.target.closest('.fld');if(!b)return;const i=+b.dataset.i;if(!(i>=0)||fieldKeys[i]===undefined)return;fd={b,i,k:fieldKeys[i],y:e.clientY,x:e.clientX,acc:0,tot:0,id:e.pointerId,on:false}});
addEventListener('pointermove',e=>{
 if(!fd||e.pointerId!==fd.id)return;const dy=fd.y-e.clientY;fd.y=e.clientY;fd.x=e.clientX;
 if(!fd.on){fd.tot+=Math.abs(dy);fd.acc+=dy;if(fd.tot<8)return;fd.on=true;commitField();kpField=-1;kp.hidden=true;fillFields();try{fd.b.setPointerCapture(e.pointerId)}catch(_){}}else fd.acc+=dy*(1+Math.min(4,Math.abs(dy)/6));
 e.preventDefault();let v=+getVal(fd.k)||0;const v0=v,isA=ANGK.includes(fd.k);
 for(let n=0;n<300;n++){
  const rv=Math.round(v),at45=isA&&rv%45===0,need=isA?(at45?40:rv%15===0?12:6):6;
  const pv=v;
  if(fd.acc>=need){v=fdNext(fd.k,v,1);fd.acc-=need}else if(fd.acc<=-need){v=fdNext(fd.k,v,-1);fd.acc+=need}else break;
  if(isA&&Math.round(v)%45===0&&v!==pv){fd.acc=0;if(navigator.vibrate)try{navigator.vibrate(10)}catch(_){}break}
 }
 if(v!==v0){setVal(fd.k,v);renderErr()}
 const cv=getVal(fd.k),on45=isA&&Math.round(+cv)%45===0,t=$('dtip');
 t.hidden=false;t.classList.toggle('snap',on45);t.textContent=(on45?'◆ ':'')+fmt(cv)+(isA?'°':'');t.style.left=fd.x+'px';t.style.top=(fd.y-28)+'px';
},{passive:false});
function fdEnd(e){if(!fd||(e&&e.pointerId!==fd.id))return;const was=fd.on;fd=null;const t=$('dtip');t.hidden=true;t.classList.remove('snap');if(was){fdJust=true;setTimeout(()=>fdJust=false,400);if(rbT){clearTimeout(rbT);rbT=0;rebuild()}fillFields();clearTimeout(cmT);commit()}}
addEventListener('pointerup',fdEnd);addEventListener('pointercancel',fdEnd);
panel.addEventListener('click',e=>{if(fdJust&&e.target.closest('.fld')){fdJust=false;e.stopPropagation();e.preventDefault()}},true);

/* ---------- キーパッド ---------- */
function activate(i){commitField();if(featPickOpen){featPickOpen=false;renderPanel()}const was=kp.hidden;kpField=i;kpText=fmt(getVal(fieldKeys[i]));kpFresh=true;kp.hidden=false;fillFields();if(was)keepVisible()}
function commitField(){if(kpField<0||kpFresh)return;const v=parseFloat(kpText);if(isFinite(v))setVal(fieldKeys[kpField],v);kpFresh=true}
function key(k){
 if(sheetKey(k))return;
 if(!sel||kpField<0)return;
 if(k==='hide'){commitField();kpField=-1;kp.hidden=true;fillFields();return}
 if(k==='next'||k==='prev'){commitField();activate((kpField+(k==='next'?1:fieldKeys.length-1))%fieldKeys.length);return}
 if(k==='ok'){commitField();if(!['face','edge','cyl'].includes(sel.kind)){flush();kpField=-1;kp.hidden=true;fillFields()}else addFeature();return}
 if(k==='bs'){kpText=kpFresh?'':kpText.slice(0,-1);kpFresh=false}
 else if(k==='.'){if(kpFresh){kpText='0.';kpFresh=false}else if(!kpText.includes('.'))kpText+='.'}
 else if(k==='-'){if(kpFresh){kpText='-';kpFresh=false}else kpText=kpText.startsWith('-')?kpText.slice(1):'-'+kpText}
 else{if(kpFresh){kpText=k;kpFresh=false}else if(kpText.length<9)kpText+=k}
 const v=parseFloat(kpText);if(isFinite(v))setVal(fieldKeys[kpField],v);
 fillFields();renderErr();
}
kp.addEventListener('pointerdown',e=>e.preventDefault());
kp.addEventListener('click',e=>{const b=e.target.closest('button');if(b)key(b.dataset.k||b.textContent)});
addEventListener('keydown',e=>{
 if(e.target.tagName==='TEXTAREA'||e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
 const k=e.key;let m=null;
 if(/^[0-9]$/.test(k)||k==='.'||k==='-')m=k;else if(k==='Backspace')m='bs';else if(k==='Tab')m=e.shiftKey?'prev':'next';else if(k==='Enter')m='ok';
 else if(k==='Escape'){if(!$('sheet').hidden)closeSheet();else if(kpField>=0)key('hide');else if(sel){flush();select(null)}return}
 else if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('redo'):$('undo')).click();return}
 else if($('sheet').hidden&&sel&&/^Arrow(Left|Right|Up|Down)$/.test(k)){
  const step=e.shiftKey?10:1,dx=k==='ArrowRight'?step:k==='ArrowLeft'?-step:0,dy=k==='ArrowUp'?step:k==='ArrowDown'?-step:0;
  const r2=v=>Math.round(v*100)/100;
  if(sel.kind==='join'){
   e.preventDefault();commitField();const J=model.parts[sel.p].join;
   if(dx&&!lock.x)J.x=r2((+J.x||0)+dx);
   if(dy&&!lock.y){if(C.isCylId(J.face))J.ang=r2(((+J.ang||0)+dy+360)%360);else J.y=r2((+J.y||0)+dy)}
   later(true);fillFields();renderErr();dirty();return;
  }
  if(sel.kind==='place'){
   e.preventDefault();commitField();const P=model.parts[sel.p],t=pT(sel.p);
   if(dx)t[0]=r2(t[0]+dx);if(dy)t[2]=r2(t[2]-dy);
   P.place={...(P.place||{}),t};later(true);fillFields();dirty();return;
  }
  if((sel.kind==='face'||sel.kind==='feat')&&selFace()&&!(T[curType()]&&T[curType()].nopos)){
   e.preventDefault();commitField();const fc=selFace();
   if(dx&&!lock.x)cursor.a=Math.min(fc.su,Math.max(0,r2(cursor.a+dx)));
   if(dy&&!lock.y)cursor.b=Math.min(fc.sv,Math.max(0,r2(cursor.b+dy)));
   if(sel.kind==='feat'){const f=feats(sel.p)[sel.i];f.x=cursor.a;f.y=cursor.b;later()}
   fillFields();dirty();return;
  }
 }
 if(!m)return;
 if(!$('sheet').hidden){if(sheetF>=0||m==='ok'){e.preventDefault();key(m)}return}
 if(!sel||!fieldKeys.length)return;e.preventDefault();
 if(kpField<0){if(m==='ok'){if(sel.kind==='face'||sel.kind==='edge'||sel.kind==='cyl')addFeature();else{flush();select(null)}return}if(m==='next'||m==='prev'){activate(0);return}if(m==='bs')return;activate(0)}
 key(m);
});

/* ---------- 画面の操作 ---------- */
const TWIST=1;/* ひねる向きと回る向きを合わせる係数 */
const ptrs=new Map();let g=null;const gst=()=>g;
const loc=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
/* 光線が部品の外枠に当たるか（当たらない部品の三角形は調べない） */
function rayBox(o,d,lo,hi){let t0=-1e18,t1=1e18;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-12){if(o[k]<lo[k]-1||o[k]>hi[k]+1)return false;continue}let a=(lo[k]-1-o[k])/d[k],b=(hi[k]+1-o[k])/d[k];if(a>b){const q=a;a=b;b=q}t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false}return t1>0}
function hitMesh(x,y,skip){
 const {o,d}=ray(x,y),P=POS,ox=o[0],oy=o[1],oz=o[2],dx=d[0],dy=d[1],dz=d[2];let best=Infinity,bi=-1,vh=null;
 for(let pi=0;pi<parts.length;pi++){if(skip&&skip.has(pi))continue;const rg=pRange[pi];if(!rg||!parts[pi].lo||!rayBox(o,d,parts[pi].lo,parts[pi].hi))continue;
 for(let t=rg[0];t<rg[1];t++){
  const i=t*9,ax=P[i],ay=P[i+1],az=P[i+2],e1x=P[i+3]-ax,e1y=P[i+4]-ay,e1z=P[i+5]-az,e2x=P[i+6]-ax,e2y=P[i+7]-ay,e2z=P[i+8]-az;
  const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(det>-1e-12&&det<1e-12)continue;
  const f=1/det,sx=ox-ax,sy=oy-ay,sz=oz-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
  const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dx*qx+dy*qy+dz*qz);if(v<0||u+v>1)continue;
  const tt=f*(e2x*qx+e2y*qy+e2z*qz);if(tt>0&&tt<best){best=tt;bi=t;vh=null}
 }
 /* 中空部材（角パイプ・パイプ）の端面は、中空の開口部をクリックしても内壁に抜けず端面として拾う */
 const st=parts[pi].res.st;
 if(ST[st.s.type]&&ST[st.s.type].ring){
  const fcs=parts[pi].faces;
  for(let fi=0;fi<fcs.length;fi++){
   const fc=fcs[fi];if(!isHollowEnd(pi,fc))continue;
   const dn=V.dot(fc.n,d);if(dn>-.12)continue;
   const tt=(V.dot(fc.n,fc.o)-V.dot(fc.n,o))/dn;if(!(tt>0&&tt<best-1e-4))continue;
   const pt=V.madd(o,d,tt),r=V.sub(pt,fc.o),pu=V.dot(r,fc.u),pv=V.dot(r,fc.v);
   if(pu<-1e-3||pu>fc.su+1e-3||pv<-1e-3||pv>fc.sv+1e-3)continue;
   const lfc=st.faces[fi],pts2=fc.pts.map(q=>{const rq=V.sub(q,lfc.o);return[V.dot(rq,lfc.u),V.dot(rq,lfc.v)]});
   if(!pointInPoly2D(pts2,pu,pv)||cutAway(pi,pt))continue;
   best=tt;bi=-1;vh={t:tt,tri:-1,p:pi,f:fi,s:-1,c:-1,pt,hollow:true};
  }
 }
 }
 if(vh)return vh;
 return bi<0?null:{t:best,tri:bi,p:triP[bi],f:triF[bi],s:triS[bi],c:triC[bi],pt:V.madd(o,d,best)};
}
function onFace(fc,x,y){const {o,d}=ray(x,y),dn=V.dot(fc.n,d);if(Math.abs(dn)<1e-6)return null;const t=(V.dot(fc.n,fc.o)-V.dot(fc.n,o))/dn,r=V.sub(V.madd(o,d,t),fc.o);return[V.dot(r,fc.u),V.dot(r,fc.v)]}
function snapTo(fc,a,b,w,h,ctr,tp){
 snaps=[];w=w||0;h=h||0;const tol=10*mmPerPx(),cand=ctr?{a:[w/2,fc.su-w/2,fc.su/2],b:[h/2,fc.sv-h/2,fc.sv/2]}:{a:[0,fc.su-w,(fc.su-w)/2],b:[0,fc.sv-h,(fc.sv-h)/2]};
 if(ctr&&tp>=0)feats(tp).forEach(f=>{if(f.face===fc.id&&T[f.type]&&T[f.type].on==='face'){cand.a.push(+f.x);cand.b.push(+f.y)}});
 if(!w&&sel.kind!=='join')feats(sel.p).forEach((f,i)=>{if(f.face===fc.id&&!(sel.kind==='feat'&&sel.i===i)&&T[f.type]&&T[f.type].on==='face'&&!T[f.type].nopos){cand.a.push(+f.x);cand.b.push(+f.y)}});
 const one=(v,cs,k,lim)=>{let best=null;for(const c of cs)if(Math.abs(v-c)<tol&&(best===null||Math.abs(v-c)<Math.abs(v-best)))best=c;if(best!==null){if(best>0&&best<lim)snaps.push({k,v:best});return best}return Math.round(v)};
 const ca=sel.kind==='join'?+model.parts[sel.p].join.x:cursor.a,cb=sel.kind==='join'?+model.parts[sel.p].join.y:cursor.b;
 a=lock.x?ca:one(a,cand.a,'a',fc.su);b=lock.y?cb:one(b,cand.b,'b',fc.sv);
 if(w||h)return[a,b];
 return[Math.min(fc.su,Math.max(0,a)),Math.min(fc.sv,Math.max(0,b))];
}
/* 平面結合用の高精度スナップ：デフォルトは大外（オブジェクト枠）基準、現物吸着ON時は加工後の現物にも吸着 */
function snapJoin(p,tx,ty){
 snaps=[];
 const P=model.parts[p],J=P&&P.join,info=joinOuterInfo(p);
 if(!info)return[Math.round(tx),Math.round(ty)];
 const {fa,tb,mb,tr,mr,j}=info,tol=10*mmPerPx(),r2=v=>Math.round(v*100)/100;
 const ca=[],cb=[];
 const addA=(v,line,tag)=>ca.push({v,line,tag});
 const addB=(v,line,tag)=>cb.push({v,line,tag});
 const pushPair=(tB,mB,sfx)=>{
  addA(tB.u0-mB.u0,tB.u0,'左ツライチ'+sfx);
  addA(tB.u1-mB.u1,tB.u1,'右ツライチ'+sfx);
  addA((tB.u0+tB.u1-mB.u0-mB.u1)/2,(tB.u0+tB.u1)/2,'X中央'+sfx);
  addA(tB.u0-mB.u1,tB.u0,'左に突き当て'+sfx);
  addA(tB.u1-mB.u0,tB.u1,'右に突き当て'+sfx);
  addB(tB.v0-mB.v0,tB.v0,'下ツライチ'+sfx);
  addB(tB.v1-mB.v1,tB.v1,'上ツライチ'+sfx);
  addB((tB.v0+tB.v1-mB.v0-mB.v1)/2,(tB.v0+tB.v1)/2,'Y中央'+sfx);
  addB(tB.v0-mB.v1,tB.v0,'下に突き当て'+sfx);
  addB(tB.v1-mB.v0,tB.v1,'上に突き当て'+sfx);
 };
 /* 相手部品の大外（オブジェクト枠）基準 */
 pushPair(tb,mb,'');
 /* 現物吸着ON時は加工後の現物シェイプにも吸着 */
 if(snapReal)pushPair(tr,mr,'(現物)');
 /* 購入品（中心基準）は相手面の穴中心にも吸着 */
 if(J.c){
  feats(j).forEach(f=>{if(f.face===fa.id&&T[f.type]&&T[f.type].on==='face'&&!T[f.type].nopos){addA(+f.x,+f.x,'穴中心');addB(+f.y,+f.y,'穴中心')}});
 }
 /* 他の部品（自分と子孫、相手部品以外）の大外（＋現物吸着ON時は現物）にも吸着 */
 const ds=descendants(p);
 for(let k=0;k<parts.length;k++){
  if(k===j||ds.has(k))continue;
  const nm=`部品${model.parts[k].id}`;
  const addOther=(kb,mB,sfx)=>{
   addA(kb.u0-mB.u0,kb.u0,nm+'左'+sfx);
   addA(kb.u1-mB.u1,kb.u1,nm+'右'+sfx);
   addA(kb.u0-mB.u1,kb.u0,nm+'に接触'+sfx);
   addA(kb.u1-mB.u0,kb.u1,nm+'に接触'+sfx);
   addA((kb.u0+kb.u1-mB.u0-mB.u1)/2,(kb.u0+kb.u1)/2,nm+'中央'+sfx);
   addB(kb.v0-mB.v0,kb.v0,nm+'下'+sfx);
   addB(kb.v1-mB.v1,kb.v1,nm+'上'+sfx);
   addB(kb.v0-mB.v1,kb.v0,nm+'に接触'+sfx);
   addB(kb.v1-mB.v0,kb.v1,nm+'に接触'+sfx);
   addB((kb.v0+kb.v1-mB.v0-mB.v1)/2,(kb.v0+kb.v1)/2,nm+'中央'+sfx);
  };
  addOther(partBoxOnFace(k,fa),mb,'');
  if(snapReal)addOther(partBoundsOnFace(k,fa),mr,'(現物)');
 }
 const pick=(v,cs,k)=>{
  let best=null,bd=tol;
  for(const c of cs){const d=Math.abs(v-c.v);if(d<bd){bd=d;best=c}}
  if(best){snaps.push({k,v:best.line,tag:best.tag});return r2(best.v)}
  return Math.round(v);
 };
 const ax=lock.x?(+J.x||0):pick(tx,ca,'a');
 const ay=lock.y?(+J.y||0):pick(ty,cb,'b');
 return[ax,ay];
}
function joinHit(h){if(!h||!sel||sel.kind!=='join')return false;const J=model.parts[sel.p].join,j=pidx(J.to);if(h.p!==j)return false;const st=parts[j].res.st;return C.isCylId(J.face)?h.c>=0&&st.cyls[h.c].id===J.face:h.f>=0&&st.faces[h.f].id===J.face}
/* 相手の面の上の位置（曲面なら X と角度、平面なら X・Y。吸着なしの生の値） */
function joinParam(h){const J=model.parts[sel.p].join,j=pidx(J.to),st=parts[j].res.st;
 if(C.isCylId(J.face)){const cy=st.cyls[h.c],lp=toLocal(parts[j].xf,h.pt),b=C.cylBasis(cy),dv=V.sub(lp,b.p0);return[V.dot(dv,b.ax),ph2ang(Math.atan2(V.dot(dv,b.ur),V.dot(dv,b.vr)))]}
 const fa=parts[j].faces[h.f],q=V.sub(h.pt,fa.o);return[V.dot(q,fa.u),V.dot(q,fa.v)]}
/* 自分の部品をつかんで動かす：つかんだ点からの移動量だけずらす */
/* 指の延長線と相手の面（平面なら無限に広げた面、曲面なら円筒）の交点から位置を出す。部品がはみ出していても使える */
function joinRayParam(x,y){
 const J=model.parts[sel.p].join,j=pidx(J.to);if(j<0)return null;
 if(!C.isCylId(J.face)){const fa=wface(j,J.face);return fa?onFace(fa,x,y):null}
 const cy=parts[j].res.st.cyls.find(c=>c.id===J.face);if(!cy)return null;
 const xf=parts[j].xf,{o,d}=ray(x,y),lo=toLocal(xf,o),R=xf.R,ld=[R[0]*d[0]+R[3]*d[1]+R[6]*d[2],R[1]*d[0]+R[4]*d[1]+R[7]*d[2],R[2]*d[0]+R[5]*d[1]+R[8]*d[2]];
 const b=C.cylBasis(cy),ov=V.sub(lo,b.p0),ou=V.dot(ov,b.ur),ov2=V.dot(ov,b.vr),du=V.dot(ld,b.ur),dv=V.dot(ld,b.vr);
 const A=du*du+dv*dv,B=2*(ou*du+ov2*dv),Cc=ou*ou+ov2*ov2-cy.r*cy.r;
 let t=A>1e-12?-B/(2*A):0;const D=B*B-4*A*Cc;if(D>=0&&A>1e-12){const s1=(-B-Math.sqrt(D))/(2*A),s2=(-B+Math.sqrt(D))/(2*A);t=cy.conc>0?(s1>0?s1:s2):(s2>0?s2:s1)}
 const q=V.madd(lo,ld,t),dv2=V.sub(q,b.p0);return[V.dot(dv2,b.ax),ph2ang(Math.atan2(V.dot(dv2,b.ur),V.dot(dv2,b.vr)))];
}
function joinGrabMove(x,y){
 const G=g.grab,q=joinRayParam(x,y);if(!q)return;const J=model.parts[sel.p].join;
 if(C.isCylId(J.face)){const cy=parts[pidx(J.to)].res.st.cyls.find(c=>c.id===J.face);let da=q[1]-G.p0[1];da=((da+540)%360)-180;J.x=Math.round(Math.max(0,Math.min(cy.L,G.J0.x+q[0]-G.p0[0])));let a=((G.J0.ang+da)%360+360)%360,sn=Math.round(a/45)*45%360,df=Math.abs(a-sn);if(Math.min(df,360-df)<=12)a=sn;J.ang=clampAng(cy,Math.round(a))}
 else{if(!lock.x)J.x=Math.round(G.J0.x+q[0]-G.p0[0]);if(!lock.y)J.y=Math.round(G.J0.y+q[1]-G.p0[1])}
 needPlace=true;fillFields();
}
function joinMove(h){
 const J=model.parts[sel.p].join,j=pidx(J.to),st=parts[j].res.st;
 if(C.isCylId(J.face)){const cy=st.cyls[h.c],r=cylFromLocal(cy,toLocal(parts[j].xf,h.pt));J.x=r.x;J.ang=clampAng(cy,r.ang)}
 else{const fa=parts[j].faces[h.f],q=V.sub(h.pt,fa.o);[J.x,J.y]=snapTo(fa,V.dot(q,fa.u),V.dot(q,fa.v),0,0,1,j)}
 needPlace=true;fillFields();renderErr();
}
function moveTo(x,y,fromTap){
 if(sel&&sel.kind==='place'){placeDrag(x,y);return}
 if(sel&&sel.kind==='join'&&isCJ(model.parts[sel.p].join)){if(g&&g.grab){joinGrabMove(x,y);return}const h=hitMesh(x,y);if(joinHit(h))joinMove(h);return}
 if(sel&&sel.kind==='cyl'){const h=cylHit(x,y);if(h)cylMoveTo(h);return}
 const fc=selFace();if(!fc)return;const ab=onFace(fc,x,y);if(!ab)return;
 if(sel.kind==='join'){
  const J=model.parts[sel.p].join;
  if(!fromTap&&g&&g.grab&&g.grab.kind==='join'){
   /* 掴んだ場所からの相対移動（長い部品の端を掴んでも真ん中に飛ばない） */
   const tx=g.grab.J0.x+(ab[0]-g.grab.ab0[0]),ty=g.grab.J0.y+(ab[1]-g.grab.ab0[1]);
   [J.x,J.y]=snapJoin(sel.p,tx,ty);
  }else{
   /* 相手の面の空き場所をタップしたときは、外形中心をその位置へ移動 */
   const info=joinOuterInfo(sel.p);
   if(info){
    const tx=ab[0]-(info.mb.u0+info.mb.u1)/2,ty=ab[1]-(info.mb.v0+info.mb.v1)/2;
    [J.x,J.y]=snapJoin(sel.p,tx,ty);
   }else{
    const fp=joinFP();[J.x,J.y]=J.c?snapTo(fc,ab[0],ab[1],fp.w,fp.h,1,pidx(J.to)):snapTo(fc,ab[0]-fp.w/2,ab[1]-fp.h/2,fp.w,fp.h);
   }
  }
  needPlace=true;fillFields();renderErr();return;
 }
 [cursor.a,cursor.b]=snapTo(fc,ab[0],ab[1]);if(sel.kind==='feat'){const f=feats(sel.p)[sel.i];f.x=cursor.a;f.y=cursor.b}fillFields();dirty();
}
const HOLE_T={adjuster:['tap'],bolt:['hole','tap','cbore','csink'],capbolt:['hole','tap','cbore','csink'],csbolt:['csink','hole','tap'],nut:['hole','tap','cbore','csink']};
function nearHole(pi,fa,a,b,tol,ty){const W=facePt(fa,a,b);let best=null;feats(pi).forEach((f,i)=>{if(!ty.includes(f.type)||parts[pi].res.errs[i])return;const w=featW(pi,f);if(!w||Math.abs(V.dot(w.n,fa.n))<.99)return;
 const q=V.madd(w.P,w.n,V.dot(V.sub(fa.o,w.P),fa.n)/V.dot(w.n,fa.n)),d=V.len(V.sub(q,W)),r=V.sub(q,fa.o);if(d<tol&&(!best||d<best.d))best={a:Math.round(V.dot(r,fa.u)*100)/100,b:Math.round(V.dot(r,fa.v)*100)/100,d,m:f.type==='tap'?+f.m:C.boltM(+f.d)}});return best}
function nearTap(pi,fc,a,b,tol){let best=null;feats(pi).forEach(f=>{if(f.face===fc.id&&f.type==='tap'){const d=Math.hypot(+f.x-a,+f.y-b);if(d<tol&&(!best||d<best.d))best={...f,d}}});return best}
function onSelFace(h){
 if(!h||!sel)return false;
 if(sel.kind==='join'){const J=model.parts[sel.p].join,j=pidx(J.to);return descendants(sel.p).has(h.p)||(h.p===j&&parts[j].res.st.faces[h.f]&&parts[j].res.st.faces[h.f].id===J.face)}
 const fc=selFace();if(!fc)return false;
 if(sel.kind==='feat'&&h.p===sel.p&&h.s===sel.i)return true;
 return h.p===sel.p&&h.f>=0&&parts[sel.p].res.st.faces[h.f].id===fc.id;
}
function pickFeature(x,y){
 const {dir}=basis();let best=null;
 parts.forEach((P,pi)=>{if(isHid(pi))return;feats(pi).forEach((f,i)=>{if(!T[f.type]||T[f.type].on!=='face'||T[f.type].nopos)return;const w=featW(pi,f);if(!w||V.dot(w.n,dir)<.08)return;
  const s=proj(w.P),r=Math.max(+f.d||0,+f.D||0,+f.w||0,+f.l||0,+f.m||0)/2/mmPerPx(),dd=Math.hypot(s[0]-x,s[1]-y);if(dd<=Math.max(16,r)&&(!best||dd<best.d))best={p:pi,i,d:dd}})});
 return best;
}
/* 面の加工（斜め切り・穴など）で削り取られた所にある点か（元の辺の、なくなった部分を選ばないように） */
function cutAway(pi,Q){const P=parts[pi],l=toLocal(P.xf,Q),fs=feats(pi);return(P.res.cutPieces||[]).some(pc=>{const f=fs[pc.fi];return f&&T[f.type]&&T[f.type].on==='face'&&pc.pl.every(h=>V.dot(h.n,l)<h.w-1e-3)})}
function pickEdge(x,y,lim){
 let best=null;const tol=Math.max(.6,3*mmPerPx());
 parts.forEach((P,pi)=>{if(isHid(pi))return;for(const e of P.edges){const a=proj(e.a),b=proj(e.b),d=[b[0]-a[0],b[1]-a[1]],L2=d[0]*d[0]+d[1]*d[1];if(L2<4)continue;
  const t=Math.max(0,Math.min(1,((x-a[0])*d[0]+(y-a[1])*d[1])/L2)),px=a[0]+d[0]*t,py=a[1]+d[1]*t,dist=Math.hypot(px-x,py-y);if(dist>lim||(best&&dist>=best.d))continue;
  const Q=V.add(e.a,V.mul(V.sub(e.b,e.a),t));if(cutAway(pi,Q))continue;const {o,d:rd}=ray(px,py),h=hitMesh(px,py),tp=V.dot(V.sub(Q,o),rd);if(h&&h.t<tp-tol)continue;best={p:pi,e,d:dist}}});
 return best;
}
function snapMeasurePt(x,y){
 const h=hitMesh(x,y);if(!h)return null;
 const P=parts[h.p],tol=16*mmPerPx();let best=null,bd=tol;
 const tryPt=(pt,lb)=>{const d=V.len(V.sub(pt,h.pt));if(d<bd){bd=d;best={pt,lb}}};
 feats(h.p).forEach((f,i)=>{if(P.res.errs[i]||!T[f.type]||T[f.type].on!=='face'||T[f.type].nopos)return;const w=featW(h.p,f);if(w)tryPt(w.P,'穴中心')});
 for(const e of P.edges){tryPt(e.a,'角');tryPt(e.b,'角');tryPt(V.mul(V.add(e.a,e.b),.5),'中点')}
 if(!best&&h.f>=0){const fc=P.faces[h.f];for(const q of fc.pts||[])tryPt(ap(P.xf,q),'角');tryPt(facePt(fc,fc.su/2,fc.sv/2),'面中心')}
 return best||{pt:h.pt,lb:'面'};
}
function tap(x,y,mouse){
 if(measureMode){
  const sp=snapMeasurePt(x,y);if(!sp){toast('部品の上をタップしてください');return}
  if(mPts.length>=2)mPts=[sp];else mPts.push(sp);
  hint();dirty();return;
 }
 {const q=cmk.find(m=>Math.hypot(m.x-x,m.y-y)<22);if(q&&isCorner()){const a=sel.cs=(sel.cs||[]).slice(),j=a.indexOf(q.i);if(j<0)a.push(q.i);else a.splice(j,1);renderErr();dirty();return}}
 {const q=mk.find(m=>Math.hypot(m.x-x,m.y-y)<18);if(q&&sel){setVal('dir',q.dg);if($('pDir'))$('pDir').value=q.dg;uploadSel();dirty();return}}
 if(sel&&sel.kind==='jface'){
  const h=hitMesh(x,y);if(!h)return;
  if(h.p===sel.p){if(h.f>=0)changeMy(parts[sel.p].faces[h.f].id);else if(h.c>=0){const cy=parts[sel.p].res.st.cyls[h.c];changeMy(cy.id,cylFromLocal(cy,toLocal(parts[sel.p].xf,h.pt)))}return}
  if(descendants(sel.p).has(h.p)){toast('この部品につながっている部品には付けられません');return}
  const J=model.parts[sel.p].join;sel={kind:'joinpick',p:sel.p,my:J.my,mx:J.mx,ma:J.ma};tap(x,y,mouse);return;
 }
 if(sel&&sel.kind==='joinstart'){
  if(isBuy(sel.p)){select({kind:'joinpick',p:sel.p,my:'top',to:null});return}
  const h=hitMesh(x,y);if(!h||h.p!==sel.p){toast(`部品${model.parts[sel.p].id}（青い部品）の面をタップしてください`);return}
  if(h.f<0&&h.c>=0){const cy=parts[sel.p].res.st.cyls[h.c],r=cylFromLocal(cy,toLocal(parts[sel.p].xf,h.pt));lastPartFace[model.parts[sel.p].id]={id:cy.id,mx:r.x,ma:r.ang};select({kind:'joinstart',p:sel.p,my:cy.id,mx:r.x,ma:r.ang});return}
  if(h.f<0){toast('平らな面か曲面をタップしてください');return}
  const id=parts[sel.p].faces[h.f].id;lastPartFace[model.parts[sel.p].id]={id};
  select({kind:'joinstart',p:sel.p,my:id});return;
 }
 if(sel&&sel.kind==='joinpick'){
  const h=hitMesh(x,y);if(!h||(h.f<0&&h.c<0)){toast('くっつける相手の面をタップしてください');return}
  if(descendants(sel.p).has(h.p)){toast(h.p===sel.p?'ほかの部品の面をタップしてください':'この部品につながっている部品には付けられません');return}
  if(isBuy(h.p)){toast('購入品にはくっつけられません。部材の面をタップしてください');return}
  if(h.f<0&&h.c>=0){
   const cy=parts[h.p].res.st.cyls[h.c];
   select({kind:'joinpick',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma,to:makeTarget(h.p,cy.id,h.pt,null)});
   return;
  }
  const fa=parts[h.p].faces[h.f],ab=onFace(fa,x,y);
  select({kind:'joinpick',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma,to:makeTarget(h.p,fa.id,h.pt,ab)});
  return;
 }
 if(sel&&sel.kind==='join'&&isCJ(model.parts[sel.p].join)){const h=hitMesh(x,y);if(joinHit(h)){joinMove(h);later(true);return}}
 else if(sel&&sel.kind==='join'){const h=hitMesh(x,y);if(onSelFace(h)&&!descendants(sel.p).has(h.p)){moveTo(x,y,true);later(true);return}}
 if(sel&&sel.kind==='cyl'){const h=cylHit(x,y);if(h){cylMoveTo(h);return}}
 const pf=pickFeature(x,y);if(pf){flush();select({kind:'feat',p:pf.p,i:pf.i});return}
 {const hb=hitMesh(x,y);if(hb&&isBuy(hb.p)&&!(sel&&sel.kind==='join'&&sel.p===hb.p)){flush();select(model.parts[hb.p].join?{kind:'join',p:hb.p}:{kind:'joinpick',p:hb.p,my:'top'});return}}
 if(sel&&(sel.kind==='face'||sel.kind==='feat')&&selFace()){const h=hitMesh(x,y);if(onSelFace(h)){moveTo(x,y);if(sel.kind==='feat')later();else if(mouse)addFeature();return}}
 const h0=hitMesh(x,y);let lim=11;
 if(h0&&h0.f>=0){const F=parts[h0.p].faces[h0.f],o=proj(F.o),pu=proj(facePt(F,F.su,0)),pv=proj(facePt(F,0,F.sv)),a=[pu[0]-o[0],pu[1]-o[1]],b=[pv[0]-o[0],pv[1]-o[1]],th=Math.abs(a[0]*b[1]-a[1]*b[0])/Math.max(Math.hypot(...a),Math.hypot(...b),1);lim=Math.min(11,th*.28)}
 const pe=pickEdge(x,y,lim);
 if(pe){flush();const j=feats(pe.p).findIndex(f=>f.edge===pe.e.id&&T[f.type]&&T[f.type].on==='edge');select(j>=0?{kind:'feat',p:pe.p,i:j}:{kind:'edge',p:pe.p,edge:pe.e.id,type:lastEdge});return}
 if(h0){
  if(h0.s>=0&&feats(h0.p)[h0.s]&&!(h0.f>=0&&(parts[h0.p].res.st.faces[h0.f].mi!==undefined||parts[h0.p].res.st.faces[h0.f].isCut))){flush();select({kind:'feat',p:h0.p,i:h0.s});return}
  if(h0.f>=0){flush();const F=parts[h0.p].faces[h0.f];if((/^slant-/.test(F.id)||F.isCut)&&lastFace==='miter'){lastFace='hole'}const mt=lastFace==='miter'&&miterTarget(h0.p,F.id,h0.pt);if(mt){miterGo(h0.p,mt);return}const r=V.sub(h0.pt,F.o);select({kind:'face',p:h0.p,face:F.id,type:lastFace,at:1});[cursor.a,cursor.b]=snapTo(F,V.dot(r,F.u),V.dot(r,F.v));fillFields();dirty();return}
  if(h0.c>=0){flush();const cy=parts[h0.p].res.st.cyls[h0.c],mt=lastFace==='miter'&&miterTarget(h0.p,cy.id,h0.pt);if(mt){miterGo(h0.p,mt);return}const r=cylFromLocal(cy,toLocal(parts[h0.p].xf,h0.pt));select({kind:'cyl',p:h0.p,ci:h0.c,type:C.CYL_T.includes(lastFace)?lastFace:'hole'});setCyl(r.x,r.ang);fillFields();dirty();keepVisible();return}
  toast('この面は選べません');return}
 if(sel){flush();select(null)}
}
cv.addEventListener('pointerdown',e=>{
 try{cv.setPointerCapture(e.pointerId)}catch(_){}const [x,y]=loc(e);ptrs.set(e.pointerId,{x,y});anim=null;
 if(ptrs.size===1){
  let mode=e.button===1||e.button===2||e.shiftKey?'pan':'rot';
  let grab=null;
  if(mode==='rot'&&sel&&(sel.kind==='join'||selFace())&&sel.kind!=='joinpick'&&sel.kind!=='edge'){
   const h=hitMesh(x,y),gd=guide();let near=false;if(gd){const s=proj(facePt(gd.fc,gd.a,gd.b));near=Math.hypot(s[0]-x,s[1]-y)<30}
   if(near||onSelFace(h)){
    mode='move';
    if(sel.kind==='join'&&!isCJ(model.parts[sel.p].join)){
     const fc=selFace(),ab0=fc&&onFace(fc,x,y),J=model.parts[sel.p].join;
     if(ab0)grab={kind:'join',ab0,J0:{x:+J.x||0,y:+J.y||0},pt:h?h.pt:facePt(fc,ab0[0],ab0[1])};
    }
   }
  }
  if(mode==='rot'&&sel&&sel.kind==='cyl'&&cylHit(x,y))mode='move';
  if(mode!=='pan'&&sel&&sel.kind==='join'&&isCJ(model.parts[sel.p].join)){mode='rot';const h=hitMesh(x,y),ds=descendants(sel.p);
   if(h&&ds.has(h.p)){const p0=joinRayParam(x,y);if(p0){const J=model.parts[sel.p].join;grab={ds,p0,J0:{x:+J.x||0,y:+J.y||0,ang:+J.ang||0}};mode='move'}}
   else if(joinHit(h))mode='move'}
  if(mode!=='pan'&&sel&&sel.kind==='place'){const h=hitMesh(x,y);if(h&&descendants(sel.p).has(h.p)){const {dir}=basis();grab={kind:'place',n:Math.abs(dir[1])>.3?[0,1,0]:Math.abs(dir[0])>Math.abs(dir[2])?[1,0,0]:[0,0,1],pt:h.pt,t0:pT(sel.p),lo0:parts[sel.p].lo.slice(),hi0:parts[sel.p].hi.slice(),ds:descendants(sel.p)};mode='move'}}
  g={mode,x0:x,y0:y,x,y,t0:performance.now(),moved:0,mouse:e.pointerType==='mouse',grab};
  if(mode==='rot'){const h=hitMesh(x,y);g.piv=h?h.pt:null}
 }else if(ptrs.size===2){const [a,b]=[...ptrs.values()],m=[(a.x+b.x)/2,(a.y+b.y)/2],h=hitMesh(m[0],m[1]);anim=null;g={mode:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y),m,moved:99,ang:Math.atan2(b.y-a.y,b.x-a.x),tw:0,twOn:false,piv:h?h.pt:null}}
});
cv.addEventListener('pointermove',e=>{
 const [x,y]=loc(e),p=ptrs.get(e.pointerId);
 if(!p){if(e.pointerType==='mouse'&&!e.buttons&&sel&&sel.kind==='face'){const h=hitMesh(x,y);if(onSelFace(h))moveTo(x,y)}return}
 p.x=x;p.y=y;if(!g)return;
 if(g.mode==='pinch'){if(ptrs.size<2)return;const [a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m=[(a.x+b.x)/2,(a.y+b.y)/2],{r,u}=basis();
  cam.tg=V.madd(cam.tg,r,-(m[0]-g.m[0])*mmPerPx(),u,(m[1]-g.m[1])*mmPerPx());
  const z0=cam.zoom,z1=Math.min(5000,Math.max(2,z0*g.d/Math.max(d,1))),nx=m[0]/W*2-1,ny=1-m[1]/H*2;cam.tg=V.madd(cam.tg,r,nx*(z0-z1)*W/H,u,ny*(z0-z1));cam.zoom=z1;g.d=d;g.m=m;
  /* 2本指をひねると、縦の軸のまわりに作業台ごと回る（8°までは遊び）。指の間にある点を中心に回す */
  const an=Math.atan2(b.y-a.y,b.x-a.x);let da=an-g.ang;da=Math.atan2(Math.sin(da),Math.cos(da));g.ang=an;
  if(!g.twOn){g.tw+=da;if(Math.abs(g.tw)>8*Math.PI/180){g.twOn=true;da=g.tw-Math.sign(g.tw)*8*Math.PI/180}else da=0}
  if(da){const pv=g.piv||cam.tg,B0=basis(),dd=V.sub(pv,cam.tg),pa=V.dot(dd,B0.r),pb=V.dot(dd,B0.u),pc=V.dot(dd,B0.f);cam.yaw+=TWIST*da*(Math.sin(cam.pitch)<0?-1:1);const B1=basis();cam.tg=V.madd(pv,B1.r,-pa,B1.u,-pb,B1.f,-pc)}
  dirty();return}
 const dx=x-g.x,dy=y-g.y;g.x=x;g.y=y;g.moved+=Math.abs(dx)+Math.abs(dy);
 if(g.moved<6&&g.mode!=='move')return;
 if(g.mode==='rot'){
  /* 拡大しているほどゆっくり回し、触った点を中心に回す */
  const k=.009*Math.min(1,Math.max(.25,Math.sqrt(cam.zoom/(zoomFit||cam.zoom)))),pv=g.piv;let a,b,cd;
  if(pv){const B0=basis(),d=V.sub(pv,cam.tg);a=V.dot(d,B0.r);b=V.dot(d,B0.u);cd=V.dot(d,B0.f)}
  cam.yaw-=dx*k;cam.pitch=Math.max(-Math.PI/2+1e-3,Math.min(Math.PI/2-1e-3,cam.pitch+dy*k));
  if(pv){const B1=basis();cam.tg=V.madd(pv,B1.r,-a,B1.u,-b,B1.f,-cd)}dirty()}
 else if(g.mode==='pan'){const {r,u}=basis();cam.tg=V.madd(cam.tg,r,-dx*mmPerPx(),u,dy*mmPerPx());dirty()}
 else if(g.mode==='move'&&g.moved>=3){if(panel.querySelector('.vals'))panel.classList.add('drag');moveTo(x,y)}
});
function up(e){
 if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);panel.classList.remove('drag');
 if(g&&ptrs.size===0){
  if(g.moved<6&&performance.now()-g.t0<600&&g.mode!=='pinch')tap(g.x0,g.y0,g.mouse);
  else if(g.mode==='move'&&sel&&(sel.kind==='feat'||sel.kind==='join'||sel.kind==='place')){later(sel.kind!=='feat');snaps=[];placeSnaps=[]}
  g=null;dirty();
 }else if(g&&g.mode==='pinch'&&ptrs.size===1)g={mode:'none',moved:99};
}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=loc(e),{r,u}=basis(),z0=cam.zoom,z1=Math.min(5000,Math.max(2,z0*Math.exp(e.deltaY*.0015))),nx=x/W*2-1,ny=1-y/H*2;cam.tg=V.madd(cam.tg,r,nx*(z0-z1)*W/H,u,ny*(z0-z1));cam.zoom=z1;dirty()},{passive:false});
document.querySelectorAll('#views [data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;
 if(v==='fit'){fit();return}
 if(v==='face'){const fc=selFace();if(fc){const n=sel.kind==='join'?fc.n:fc.n;view(Math.atan2(n[0],n[2]),Math.max(-Math.PI/2+1e-3,Math.min(Math.PI/2-1e-3,Math.asin(n[1]))))}return}
 view(...VIEWS[v])});
$('dimBtn').onclick=()=>{showDims=!showDims;$('dimBtn').setAttribute('aria-pressed',showDims);dirty()};
$('noteBtn').onclick=()=>{showNotes=!showNotes;store.set('kk-notes',showNotes);$('noteBtn').setAttribute('aria-pressed',showNotes);dirty()};
$('noteBtn').setAttribute('aria-pressed',showNotes);
function setThread(v){showThread=!!v;store.set('kk-thread',showThread);$('thBtn').setAttribute('aria-pressed',showThread);assemble();dirty();if(showThread)toast('ねじ山を表示します（ボルト・タップが多いと重くなります）')}
$('thBtn').onclick=()=>setThread(!showThread);$('thBtn').setAttribute('aria-pressed',showThread);
$('xrayBtn').onclick=()=>{xray=!xray;$('xrayBtn').setAttribute('aria-pressed',xray);dirty();if(xray)toast('透視表示 ON（内部の穴や結合が確認できます）')};
$('gridBtn').onclick=()=>{showGrid=!showGrid;store.set('kk-grid',showGrid);$('gridBtn').setAttribute('aria-pressed',showGrid);dirty()};
$('gridBtn').setAttribute('aria-pressed',showGrid);
function setMeasure(v){
 measureMode=!!v;mPts=[];$('measBtn').setAttribute('aria-pressed',measureMode);
 if(measureMode){flush();select(null);toast('計測モード：2点をタップして距離を測ります')}
 hint();dirty();
}
$('measBtn').onclick=()=>setMeasure(!measureMode);

