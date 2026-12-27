/* ---------- 選択まわり ---------- */
const wface=(p,id)=>parts[p]&&parts[p].faces.find(f=>f.id===id);
const wedge=(p,id)=>parts[p]&&parts[p].edges.find(e=>e.id===id);
const facePt=(fc,a,b)=>V.madd(fc.o,fc.u,a,fc.v,b);
const feats=p=>model.parts[p].features;
/* ---------- 曲面（円筒面）の選択 ---------- 角度は 上=0°、正面=90°、下=180°、背面=270° */
let cyCur={x:0,ang:0};
const cylOf=()=>sel&&sel.kind==='cyl'&&parts[sel.p]?parts[sel.p].res.st.cyls[sel.ci]||null:null;
const toLocal=(x,p)=>{const d=V.sub(p,x.t),R=x.R;return[R[0]*d[0]+R[3]*d[1]+R[6]*d[2],R[1]*d[0]+R[4]*d[1]+R[7]*d[2],R[2]*d[0]+R[5]*d[1]+R[8]*d[2]]};
const ang2ph=a=>(90-a)*Math.PI/180,ph2ang=ph=>((90-ph*180/Math.PI)%360+360)%360;
function cylPt(cy,x,a,off){const b=C.cylBasis(cy),ph=ang2ph(a),r=cy.r+(off||0);return V.madd(b.p0,b.ax,x,b.ur,r*Math.sin(ph),b.vr,r*Math.cos(ph))}
function cylEnds(cy){return[ph2ang(cy.s),ph2ang(cy.s+cy.sw)]}
/* 角度を面の範囲に収める（範囲の外なら近いほうの端） */
function clampAng(cy,a){a=((a%360)+360)%360;if(cy.full||C.inSweep(cy,ang2ph(a)))return a;const [e0,e1]=cylEnds(cy),d=(p,q)=>{const t=Math.abs(p-q)%360;return Math.min(t,360-t)};return d(a,e0)<=d(a,e1)?e0:e1}
function setCyl(x,a){const cy=cylOf();if(!cy)return;cyCur={x:Math.min(cy.L,Math.max(0,x)),ang:Math.round(clampAng(cy,a)*100)/100};if(model.parts[sel.p])lastPartFace[model.parts[sel.p].id]={id:cy.id,mx:cyCur.x,ma:cyCur.ang}}
/* 触った点（部品の座標）から X・角度を出し、きりのいい値に吸い付ける */
function cylFromLocal(cy,lp){
 const b=C.cylBasis(cy),dv=V.sub(lp,b.p0),x0=V.dot(dv,b.ax);
 const tolX=10*mmPerPx(),tolA=Math.max(14,Math.min(20,16*mmPerPx()/cy.r*180/Math.PI));let x=x0,a=ph2ang(Math.atan2(V.dot(dv,b.ur),V.dot(dv,b.vr)));
 for(const c of [0,cy.L/2,cy.L])if(Math.abs(x-c)<tolX){x=c;break}
 if(x===x0)x=Math.round(x);
 const cand=[0,45,90,135,180,225,270,315];if(!cy.full){const [e0,e1]=cylEnds(cy);cand.push(e0,e1,ph2ang(cy.s+cy.sw/2))}
 let best=null;for(const c of cand){const t=Math.abs(a-c)%360,d=Math.min(t,360-t);if(d<tolA&&(best===null||d<best[0]))best=[d,c]}
 return{x,ang:best?best[1]%360:Math.round(a)};
}
/* 加工の位置（世界座標）。平面でも曲面でも使える */
function featW(pi,f){const fr=C.featFrame(parts[pi].res.st,f);if(!fr)return null;const x=parts[pi].xf;return{P:ap(x,fr.P),n:ad(x,fr.n),u:ad(x,fr.u),v:ad(x,fr.v),cy:fr.cy}}
const cylName=(p,id)=>((parts[p]&&parts[p].res.st.cyls.find(c=>c.id===id))||{name:id}).name;
const cylDraft=()=>{const cy=cylOf(),ft=sel.type,f={type:ft,face:cy.id,x:cyCur.x,ang:cyCur.ang};T[ft].f.forEach(([k])=>{if(k!=='x'&&k!=='y')f[k]=vals[ft][k]});return f};
function cylHit(x,y){const h=hitMesh(x,y);return h&&sel&&sel.kind==='cyl'&&h.p===sel.p&&h.c===sel.ci?h:null}
function cylMoveTo(h){const cy=cylOf(),r=cylFromLocal(cy,toLocal(parts[sel.p].xf,h.pt));setCyl(r.x,r.ang);fillFields();dirty()}
function curType(){if(!sel)return null;if(sel.kind==='feat')return feats(sel.p)[sel.i].type;return sel.type||null}
function selFace(){
 if(!sel)return null;
 if(sel.kind==='face')return wface(sel.p,sel.face)||null;
 if(sel.kind==='feat'){const f=feats(sel.p)[sel.i];return f&&T[f.type].on==='face'?wface(sel.p,f.face)||null:null}
 if(sel.kind==='join'){const J=model.parts[sel.p].join;return J?wface(pidx(J.to),J.face)||null:null}
 return null;
}
function selEdge(){if(!sel)return null;if(sel.kind==='edge')return wedge(sel.p,sel.edge)||null;if(sel.kind==='feat'){const f=feats(sel.p)[sel.i];return f&&T[f.type].on==='edge'?wedge(sel.p,f.edge)||null:null}return null}
function joinFP(){const P=model.parts[sel.p],J=P.join,fb=parts[sel.p].res.st.faces.find(f=>f.id===J.my);return footprint(null,fb,J.rot)}
/* 重ね描き用：いまの基準面・位置・輪郭 */
function guide(){
 const fc=selFace();if(!fc)return null;
 if(sel.kind==='join'&&isCJ(model.parts[sel.p].join)){const J=model.parts[sel.p].join;return{fc,a:+J.x,b:+J.y,out:[]}}
 if(sel.kind==='join'){
  const J=model.parts[sel.p].join,a=+J.x||0,b=+J.y||0,info=joinOuterInfo(sel.p);
  if(info){const u0=info.mb.u0+a,u1=info.mb.u1+a,v0=info.mb.v0+b,v1=info.mb.v1+b;return{fc,a,b,out:[[facePt(fc,u0,v0),facePt(fc,u1,v0),facePt(fc,u1,v1),facePt(fc,u0,v1)]]}}
  const fp=joinFP(),a0=J.c?a-fp.w/2:a,b0=J.c?b-fp.h/2:b;return{fc,a,b,out:[[facePt(fc,a0,b0),facePt(fc,a0+fp.w,b0),facePt(fc,a0+fp.w,b0+fp.h),facePt(fc,a0,b0+fp.h)]]}
 }
 if(T[curType()]&&T[curType()].nopos)return null;
 return{fc,a:cursor.a,b:cursor.b,out:outline(fc,curType())};
}
function outline(fc,ft){
 const o=sel.kind==='feat'?feats(sel.p)[sel.i]:vals[ft],P=facePt(fc,cursor.a,cursor.b),circ=d=>{const a=[];for(let i=0;i<40;i++){const t=i/40*Math.PI*2;a.push(V.madd(P,fc.u,d/2*Math.cos(t),fc.v,d/2*Math.sin(t)))}return a};
 if(ft==='hole')return +o.d>0?[circ(+o.d)]:[];
 if(ft==='rect'){const w=+o.w,h=+o.h,r=Math.max(0,Math.min(+o.r||0,w/2,h/2)),pts=[];if(!(w>0&&h>0))return[];const cn=(cx,cy,a0)=>{for(let i=0;i<=6;i++){const t=a0+Math.PI/2*i/6;pts.push(V.madd(P,fc.u,cx-Math.sign(cx)*r+r*Math.cos(t),fc.v,cy-Math.sign(cy)*r+r*Math.sin(t)))}};cn(w/2,-h/2,-Math.PI/2);cn(w/2,h/2,0);cn(-w/2,h/2,Math.PI/2);cn(-w/2,-h/2,Math.PI);return[pts]}
 if(ft==='tap')return +o.m>0?[circ(C.tapInfo(+o.m).drill),circ(+o.m)]:[];
 if(ft==='cbore'||ft==='csink')return[+o.d>0&&circ(+o.d),+o.D>0&&circ(+o.D)].filter(Boolean);
 if(ft==='slot'){const w=+o.w,h=Math.max(0,(+o.l-w)/2),a=(+o.a||0)*Math.PI/180,du=V.madd([0,0,0],fc.u,Math.cos(a),fc.v,Math.sin(a)),dv=V.madd([0,0,0],fc.u,-Math.sin(a),fc.v,Math.cos(a)),pts=[];if(!(w>0))return[];
  for(let i=0;i<=16;i++){const t=-Math.PI/2+Math.PI*i/16;pts.push(V.madd(P,du,h+w/2*Math.cos(t),dv,w/2*Math.sin(t)))}
  for(let i=0;i<=16;i++){const t=Math.PI/2+Math.PI*i/16;pts.push(V.madd(P,du,-h+w/2*Math.cos(t),dv,w/2*Math.sin(t)))}return[pts]}
 return[];
}
function select(s){
 if(hitDirty&&!(s&&(s.kind==='join'||s.kind==='place')))hitLater();
 sel=s;lock={x:0,y:0};snaps=[];placeSnaps=[];dupHi=null;featPickOpen=false;
 if(s&&s.p!==undefined){curPart=s.p}
 if(s&&s.kind==='face'){if(!s.at){const fc=wface(s.p,s.face);cursor={a:Math.round(fc.su/2),b:Math.round(fc.sv/2)}}if(model.parts[s.p])lastPartFace[model.parts[s.p].id]={id:s.face};lastFace=s.type;store.set('kk-lastface',lastFace)}
 if(s&&s.kind==='edge'){lastEdge=s.type;store.set('kk-lastedge',lastEdge)}
 if(s&&s.kind==='feat'){const f=feats(s.p)[s.i];if(T[f.type].on==='face')cursor={a:+f.x,b:+f.y}}
 $('vFace').hidden=!selFace();
 kpField=-1;renderPanel();uploadSel();hint();head();dirty();keepVisible();
}
/* 選んだ場所がパネルの下に隠れたら、見える位置まで画面をずらす */
function keepVisible(){requestAnimationFrame(()=>{if(!sel||panel.hidden)return;let P=null;const gd=guide(),e=selEdge();const cy=cylOf();if(gd)P=facePt(gd.fc,gd.a,gd.b);else if(e)P=V.mul(V.add(e.a,e.b),.5);else if(cy)P=ap(parts[sel.p].xf,cylPt(cy,cyCur.x,cyCur.ang));if(!P)return;const s=proj(P),top=panel.offsetTop;if(s[1]>top-36||s[1]<40){const dy=s[1]-Math.max(80,top*.5);cam.tg=V.madd(cam.tg,basis().u,-dy*mmPerPx());dirty()}})}
/* 複製：加工と、結合で付いている部品ごと増やす。戻り値は複製した部品の番号 */
function dupPart(i){const ds=[...descendants(i)],used=new Set(model.parts.map(p=>p.id)),map={},k=model.parts.length;
 for(const d of ds){let id=[...LET].find(l=>!used.has(l))||'P'+(used.size+1);while(used.has(id))id+='2';used.add(id);map[model.parts[d].id]=id}
 for(const d of ds){const c=JSON.parse(JSON.stringify(model.parts[d]));c.id=map[c.id];if(d!==i&&c.join)c.join.to=map[c.join.to];model.parts.push(c)}
 return k}
let dupV={dn:2,dp:100},dupHi=null;
const pT=p=>((model.parts[p].place||{}).t||[0,0,0]).slice();
/* 複製時の各方向ベクトルとプレビュー位置を計算 */
function dupAxes(p){
 const P=model.parts[p],J=P&&P.join;
 if(J){
  const j=pidx(J.to);if(j<0)return null;
  if(C.isCylId(J.face)){
   const cy=parts[j].res.st.cyls.find(c=>c.id===J.face);if(!cy)return null;
   const xf=parts[j].xf,ax=ad(xf,[1,0,0]),ph=ang2ph(+J.ang||0),tg=ad(xf,[0,Math.cos(ph),-Math.sin(ph)]);
   return{kind:'cyl',ux:ax,uy:tg,lx:'X',ly:'角度',cy,j};
  }
  const fa=wface(j,J.face);if(!fa)return null;
  return{kind:'face',ux:fa.u,uy:fa.v,lx:'X',ly:'Y',fa,j};
 }
 return{kind:'free',ux:[1,0,0],uy:[0,0,1],uz:[0,1,0],lx:'X',ly:'Z',lz:'Y(高さ)'};
}
function dupMirrorJoin(p,m){
 const P=model.parts[p],J=P&&P.join;if(!J)return null;
 const j=pidx(J.to),st=parts[j].res.st,cy=C.isCylId(J.face)&&st.cyls.find(c=>c.id===J.face),fa=st.faces.find(f=>f.id===J.face);
 if(!cy&&!fa)return null;
 const r3=v=>Math.round(v*1e3)/1e3,Q={...J,rot:(360-(+J.rot||0))%360};
 if(cy){
  if(m==='mx')Q.x=r3(cy.L-(+J.x||0));else Q.ang=r3((360-(+J.ang||0))%360);
  return Q;
 }
 const info=joinOuterInfo(p);
 if(info){
  const {fa:wfa,fb,tb,mb}=info,xf1=joinXf(wfa,fb,{...Q,x:0,y:0}),mb1=partBoundsOnFace(p,wfa,xf1);
  if(m==='mx')Q.x=r3((tb.u0+tb.u1)-(mb.u0+mb.u1)/2-(+J.x||0)-(mb1.u0+mb1.u1)/2);
  else Q.y=r3((tb.v0+tb.v1)-(mb.v0+mb.v1)/2-(+J.y||0)-(mb1.v0+mb1.v1)/2);
  return Q;
 }
 const fp=footprint(null,parts[p].res.st.faces.find(f=>f.id===J.my),J.rot);
 if(m==='mx')Q.x=r3(fa.su-J.x-(!J.c?fp.w:0));else Q.y=r3(fa.sv-J.y-(!J.c?fp.h:0));
 return Q;
}
/* そのまま／鏡像（相手の面の中心線で対称な位置）／等間隔に並べる */
function doDup(p,m){
 flush();dupHi=null;const P=model.parts[p],J=P.join,r3=v=>Math.round(v*1e3)/1e3,fp=J&&!isCJ(J)?footprint(null,parts[p].res.st.faces.find(f=>f.id===J.my),J.rot):null;
 const free=(k,a,d)=>{const t=pT(p);t[a]+=d;model.parts[k].place={...(model.parts[k].place||{}),t:t.map(r3)}};
 if(m==='copy'){const k=dupPart(p),Q=model.parts[k];if(Q.join)Q.join.x=+J.x+(fp?fp.w+10:50);else free(k,0,parts[p].hi[0]-parts[p].lo[0]+10);
  rebuild();commit();openJoinEdit(k);toast(`部品${Q.id}として複製しました。位置を決めてください`);return}
 if(m==='mx'||m==='my'){const Qj=dupMirrorJoin(p,m);if(!Qj)return;
  model.parts[dupPart(p)].join=Qj;
  rebuild();commit();select(null);toast('鏡像の位置に複製しました（元に戻せます）');return}
 const n=Math.max(1,Math.min(50,Math.round(+dupV.dn||1))),d=+dupV.dp||0,key=m==='ax'?'x':J&&C.isCylId(J.face)?'ang':'y';
 const axFree=m==='ax'?0:m==='az'?1:2;
 for(let i=1;i<=n;i++){const k=dupPart(p),Q=model.parts[k];if(Q.join)Q.join[key]=r3((+J[key]||0)+d*i);else free(k,axFree,d*i)}
 rebuild();commit();select(null);toast(`${n}個並べました（元に戻せます）`);
}
/* 結合していない部品を、中心を保ったまま90°回す（y＝縦軸まわり、x＝左右軸まわり） */
function spin(p,ax){const P=model.parts[p],R=(P.place&&P.place.R)||I3,t=pT(p),c=V.mul(V.add(parts[p].lo,parts[p].hi),.5),M=ax==='y'?[0,0,1,0,1,0,-1,0,0]:[1,0,0,0,0,-1,0,1,0],N=[];
 for(let r=0;r<3;r++)for(let q=0;q<3;q++)N.push(M[r*3]*R[q]+M[r*3+1]*R[3+q]+M[r*3+2]*R[6+q]);
 const d=V.sub(t,c);P.place={R:N,t:V.add(c,ad({R:M},d)).map(v=>Math.round(v*1e3)/1e3)};later(true);fillFields()}
/* 結合していない部品のドラッグ移動：つかんだ点を通る面の上を動かし、他部品の端・面・中心にスナップ */
let placeSnaps=[];
function placeDrag(x,y){
 placeSnaps=[];const G=g&&g.grab;if(!G||!G.n)return;
 const {o,d}=ray(x,y),dn=V.dot(G.n,d);if(Math.abs(dn)<1e-6)return;
 const q=V.madd(o,d,(V.dot(G.n,G.pt)-V.dot(G.n,o))/dn),P=model.parts[sel.p];
 const dt=[q[0]-G.pt[0],q[1]-G.pt[1],q[2]-G.pt[2]],tol=10*mmPerPx(),r2=v=>Math.round(v*100)/100;
 const ds=G.ds||descendants(sel.p),lo0=G.lo0||parts[sel.p].lo,hi0=G.hi0||parts[sel.p].hi,mid0=[0,1,2].map(k=>(lo0[k]+hi0[k])/2);
 for(let a=0;a<3;a++){
  if(Math.abs(G.n[a])>.5){dt[a]=0;continue}
  let best=null,bd=tol;
  const tryC=(delta,pos,refLo,refHi,tag)=>{const dd=Math.abs(dt[a]-delta);if(dd<bd){bd=dd;best={delta,pos,refLo,refHi,tag}}};
  for(let k=0;k<parts.length;k++){
   if(ds.has(k))continue;
   const B=parts[k],bmid=(B.lo[a]+B.hi[a])/2,nm=`部品${model.parts[k].id}`;
   tryC(B.hi[a]-lo0[a],B.hi[a],B.lo,B.hi,nm+'に接触');
   tryC(B.lo[a]-hi0[a],B.lo[a],B.lo,B.hi,nm+'に接触');
   tryC(B.lo[a]-lo0[a],B.lo[a],B.lo,B.hi,nm+'ツライチ');
   tryC(B.hi[a]-hi0[a],B.hi[a],B.lo,B.hi,nm+'ツライチ');
   tryC(bmid-mid0[a],bmid,B.lo,B.hi,nm+'中央');
  }
  if(best){
   dt[a]=r2(best.delta);
   placeSnaps.push({ax:a,pos:best.pos,lo:best.refLo,hi:best.refHi,tag:best.tag});
  }else dt[a]=Math.round(dt[a]);
 }
 P.place={...(P.place||{}),t:G.t0.map((v,a)=>r2(v+dt[a]))};needPlace=true;fillFields();
}
function descendants(p){const id=model.parts[p].id,out=new Set([p]);let grew=true;while(grew){grew=false;model.parts.forEach((q,i)=>{if(!out.has(i)&&q.join&&out.has(pidx(q.join.to))){out.add(i);grew=true}})}return out}
function freeze(i){const x=parts[i].xf;model.parts[i].place={R:x.R.map(v=>Math.round(v*1e6)/1e6),t:x.t.map(v=>Math.round(v*1e3)/1e3)};delete model.parts[i].join}

/* ---------- 更新・履歴 ---------- */
function rebuild(){buildAll();assemble();hint();renderErr();head();dirty()}
let rbT=0,cmT=0;
function later(place){clearTimeout(rbT);if(place){needPlace=true;rbT=0}else rbT=setTimeout(()=>{rbT=0;rebuild()},fd&&fd.on?400:120);clearTimeout(cmT);cmT=setTimeout(()=>{if(!(fd&&fd.on))commit()},2500)}
function commit(){const s=JSON.stringify(model);if(s===lastSnap)return;hist.push(lastSnap);if(hist.length>100)hist.shift();fut=[];lastSnap=s;store.set('kk-model',model);head()}
function flush(){if(rbT){clearTimeout(rbT);rbT=0;rebuild()}clearTimeout(cmT);commit()}
function restore(s){model=norm(JSON.parse(s));lastSnap=s;store.set('kk-model',model);sel=null;rebuild();select(null)}
$('undo').onclick=()=>{flush();if(!hist.length)return;fut.push(lastSnap);restore(hist.pop())};
$('redo').onclick=()=>{flush();if(!fut.length)return;hist.push(lastSnap);restore(fut.pop())};
const stockText=s=>{s=C.stockParams(s);if(ST[s.type].info)return ST[s.type].info(s);return ST[s.type].p.map(([k])=>(k==='T'||k==='t'?'t':k==='D'?'φ':'')+fmt(s[k])).join('×')};
function head(){
 if(!model.parts.length){
  $('partName').textContent='部品なし';$('partDim').textContent='「＋部品」で追加';$('partCnt').textContent='';
  $('undo').disabled=!hist.length;$('redo').disabled=!fut.length;return;
 }
 const i=Math.min(curPart,model.parts.length-1),P=model.parts[i];
 $('partName').textContent=`部品${P.id}`;$('partDim').textContent=ST[C.stockParams(P.stock).type].t+' '+stockText(P.stock);
 $('partCnt').textContent=model.parts.length>1?`全${model.parts.length}`:'';
 $('undo').disabled=!hist.length;$('redo').disabled=!fut.length;
}
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
function focusHit(){
 if(!hits.length)return;const h=hits[0],c=V.mul(V.add(h.lo,h.hi),.5);
 const R=Math.max(40,V.len(V.sub(h.hi,h.lo))*2.2);
 cam.tg=c;cam.zoom=R;dirty();
 toast(`重なり箇所（部品${model.parts[h.a].id}×${model.parts[h.b].id}）にズームしました`);
}
function findHitMiter(){
 if(!hits.length)return null;const h=hits[0];
 for(const pi of [h.a,h.b]){
  const fi=feats(pi).findIndex(f=>f.type==='miter');
  if(fi>=0)return{p:pi,i:fi};
 }
 return null;
}
function toggleIsolate(p){
 const id=model.parts[p]&&model.parts[p].id;if(!id)return;
 const isIso=hiddenParts.size===model.parts.length-1&&!hiddenParts.has(id);
 hiddenParts.clear();
 if(!isIso)model.parts.forEach(q=>{if(q.id!==id)hiddenParts.add(q.id)});
 assemble();hint();renderPanel();dirty();
 toast(isIso?'すべての部品を表示しました':`部品${id}だけを単独表示中`);
}
function hint(){
 let n=0;parts.forEach(p=>n+=(p.res.errs||[]).filter(Boolean).length+(p.jerr?1:0));
 let w=n?`<span class="warn">⚠ ${n}件がうまく作れません（JSONで確認）</span><br>`:'';let t='';
 if(placing())w+='<span class="warn" style="color:var(--mut)">当たり判定は「完了」で確認します</span><br>';
 else if(hits.length){
  const hm=findHitMiter();
  w+=`<button class="hbtn err" id="hHitFocus" type="button">⚠ 重なり：${hits.slice(0,2).map(h=>`${model.parts[h.a].id}×${model.parts[h.b].id}`).join('・')}${hits.length>2?` ほか${hits.length-2}`:''}（拡大）</button>`;
  if(hm)w+=`<button class="hbtn" id="hFlipMiter" type="button">留め向きを反転</button>`;
  w+='<br>';
 }
 if(hiddenParts.size)w+=`<button class="hbtn" id="hShowAll" type="button">👁 ${hiddenParts.size}部品を非表示中・すべて表示</button><br>`;
 if(!model.parts.length)t='<b>「＋部品」</b>で最初の部品を追加できます<br>右上の保存ボタンから<b>サンプル</b>も開けます';
 else if(measureMode)t=`<span class="mode" style="background:#0d9488">計測モード</span>${mPts.length===0?'<b>1点目</b>をタップ（角・穴中心に自動吸着）':mPts.length===1?'<b>2点目</b>をタップして距離を表示':'次の点をタップで測り直し'} <button class="hbtn" id="hMeasEnd" type="button">計測終了</button>`;
 else if(!sel)t='<b>面・辺・穴をタップ</b>して選びます<br>1本指：回転　2本指：移動・拡大';
 else if(sel.kind==='joinstart')t=`<span class="mode">結合モード</span>① 部品${model.parts[sel.p].id}の面を選んで<b>「この面で次へ」</b>（面切替でも選べます）`;
 else if(sel.kind==='jlist')t='<span class="mode">結合</span> どの結合を<b>ずらす／外す</b>か選んでください';
 else if(sel.kind==='jface')t='<span class="mode">結合</span> 自分の部品の面をタップで<b>当てる面を変更</b>、ほかの部品の面をタップで<b>付け替え</b>';
 else if(sel.kind==='joinpick')t='<span class="mode">結合モード</span>② 相手の面を選んで<b>「この面に結合」</b>（触り直しても確定しません）';
 else if(sel.kind==='join')t=`<span class="mode">結合モード</span>③ <b>どこで固定？</b> 相手の面をなぞるか ${C.isCylId((model.parts[sel.p].join||{}).face)?'X・角度':'X・Y'} を入力`;
 else if(sel.kind==='place')t='<span class="mode">配置</span> 部品を<b>ドラッグ</b>で移動（数値でも入力できます）';
 else if(sel.kind==='jdup')t='<span class="mode">複製</span> 加工と、付いている部品ごと複製します';
 else if(selFace())t='面の上を<b>なぞる</b>と位置が動きます';
 else if(sel.kind==='cyl')t='曲面の上を<b>なぞる</b>と位置（X・角度）が動きます';
 $('hint').innerHTML=w+t;
 if($('hHitFocus'))$('hHitFocus').onclick=focusHit;
 if($('hFlipMiter'))$('hFlipMiter').onclick=()=>{const hm=findHitMiter();if(!hm)return;const f=feats(hm.p)[hm.i];f.dir=((+f.dir||0)+180)%360;rebuild();commit();checkHits();toast(`部品${model.parts[hm.p].id}の斜め切り向きを反転しました`)};
 if($('hShowAll'))$('hShowAll').onclick=()=>{hiddenParts.clear();assemble();hint();if(sel)renderPanel();dirty();toast('すべての部品を表示しました')};
 if($('hMeasEnd'))$('hMeasEnd').onclick=()=>setMeasure(false);
}

