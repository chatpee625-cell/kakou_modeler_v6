/* ---------- パネル ---------- */
let kpField=-1,kpText='',kpFresh=true,fieldKeys=[];
const panel=$('panel'),kp=$('kp');
panel.classList.toggle('solid',solid);
function getVal(k){
 if(sel.kind==='jdup')return dupV[k];
 if(sel.kind==='place')return pT(sel.p)['xyz'.indexOf(k[1])];
 if(sel.kind==='cyl')return k==='x'?cyCur.x:k==='ang'?cyCur.ang:vals[sel.type][k];
 if(sel.kind==='join'){const J=model.parts[sel.p].join;if(k==='mx')return myCx(parts[sel.p].res.st,J);if(k==='ma')return myCa(J);return k==='rot'?+J.rot||0:J[k]}
 if(sel.kind==='feat')return feats(sel.p)[sel.i][k];if(k==='x')return cursor.a;if(k==='y')return cursor.b;return vals[curType()][k]}
function setVal(k,v){
 if(sel.kind==='jdup'){dupV[k]=v;fillFields();dirty();return}
 if(sel.kind==='place'){const P=model.parts[sel.p],t=pT(sel.p);t['xyz'.indexOf(k[1])]=v;P.place={...(P.place||{}),t};later(true);fillFields();return}
 if(sel.kind==='cyl'){if(k==='x'||k==='ang')setCyl(k==='x'?v:cyCur.x,k==='ang'?v:cyCur.ang);else{vals[sel.type][k]=v;store.set('kk-vals',vals)}fillFields();dirty();return}
 if(!(fd&&fd.on)){if(k==='x')lock.x=1;else if(k==='y')lock.y=1}
 if(sel.kind==='join'){const J=model.parts[sel.p].join;if(k==='ma'||k==='ang'){const cy=parts[k==='ma'?sel.p:pidx(J.to)].res.st.cyls.find(q=>q.id===(k==='ma'?J.my:J.face));if(cy)v=clampAng(cy,v)}if(k==='mx')v=Math.max(0,Math.min(parts[sel.p].res.st.s.L||0,v));if(k==='rot')v=((v%360)+360)%360;model.parts[sel.p].join[k]=v;later(true);renderLocks();return}
 if(k==='x')cursor.a=v;else if(k==='y')cursor.b=v;
 if(sel.kind==='feat'){feats(sel.p)[sel.i][k]=v;later()}
 else if(k!=='x'&&k!=='y'){vals[curType()][k]=v;store.set('kk-vals',vals)}
 renderLocks();dirty();
}
function title(){
 const P=model.parts[sel.p],pn=model.parts.length>1?`部品${P.id}の`:'';
 if(sel.kind==='jface')return[`部品${P.id}の結合：面を変える`,''];
 if(sel.kind==='jlist')return[`部品${P.id}の結合`,''];
 if(sel.kind==='place')return[`部品${P.id}の配置`,''];
 if(sel.kind==='jdup')return[`部品${P.id}を複製`,''];
 if(sel.kind==='face'){const f=wface(sel.p,sel.face);return[pn+f.name,`${fmt(f.su)}×${fmt(f.sv)}　左下が原点${P.join?`　部品${P.join.to}に結合済み`:''}`]}
 if(sel.kind==='edge'){const e=wedge(sel.p,sel.edge);return[pn+'辺',`${e.name}（長さ${fmt(e.len)}）`]}
 if(sel.kind==='cyl'){const cy=cylOf();return[pn+(cy?cy.name:'曲面'),'']}
 if(sel.kind==='joinstart')return[`部品${P.id}をくっつけます`,''];
 if(sel.kind==='joinpick'){const f=wface(sel.p,sel.my);return[`部品${P.id}の${f?f.name:cylName(sel.p,sel.my)}をくっつけます`,'']}
 if(sel.kind==='join'){const J=P.join,j=pidx(J.to),fa=wface(j,J.face),fb=wface(sel.p,J.my);return[`部品${P.id}のくっつけ位置`,`部品${J.to}の${fa?fa.name:cylName(j,J.face)}へ（${fb?fb.name:cylName(sel.p,J.my)}が接する）`]}
 const f=feats(sel.p)[sel.i],T0=T[f.type];
 if(T0.on==='face'){const fc=wface(sel.p,f.face);return[pn+T0.t,`${fc?fc.name:cylName(sel.p,f.face)}　（${sel.i+1}番目の加工）`]}
 const e=wedge(sel.p,f.edge);return[pn+T0.t,`${e?e.name:f.edge}の辺`];
}
/* 加工の種類シルエットSVGアイコン（全13種） */
const FICO={
 hole:'<rect x="4" y="4" width="28" height="18" rx="2" fill="currentColor" opacity=".12" stroke="currentColor" stroke-width="1.3"/><circle cx="18" cy="13" r="5.5" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="2"/><path d="M18 5.5v15M10.5 13h15" stroke="currentColor" stroke-width=".9" stroke-dasharray="2 1.5" opacity=".6"/>',
 cbore:'<rect x="4" y="4" width="28" height="18" rx="2" fill="currentColor" opacity=".1" stroke="currentColor" stroke-width="1.2"/><circle cx="18" cy="13" r="7" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.7"/><circle cx="18" cy="13" r="3.6" fill="currentColor" opacity=".45" stroke="currentColor" stroke-width="1.8"/>',
 csink:'<path d="M4 6h7l4 6v10h6V12l4-6h7v16H4z" fill="currentColor" opacity=".18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M11 6l4 6h6l4-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 tap:'<circle cx="18" cy="13" r="4.5" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.8"/><path d="M18 5.2a7.8 7.8 0 1 1-7.8 7.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
 rect:'<rect x="4" y="4" width="28" height="18" rx="2" fill="currentColor" opacity=".1" stroke="currentColor" stroke-width="1.2"/><rect x="10" y="8" width="16" height="10" rx="1.5" fill="currentColor" opacity=".34" stroke="currentColor" stroke-width="2"/>',
 slot:'<rect x="4" y="4" width="28" height="18" rx="2" fill="currentColor" opacity=".1" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="8.5" width="20" height="9" rx="4.5" fill="currentColor" opacity=".34" stroke="currentColor" stroke-width="2"/><path d="M6.5 13h23" stroke="currentColor" stroke-width=".9" stroke-dasharray="2 1.5" opacity=".55"/>',
 miter:'<path d="M5 7h15l10 12H5z" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M20 7h10v12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>',
 cope:'<path d="M5 6h22a7 7 0 0 0 0 14H5z" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="27" cy="13" r="5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 1.8" opacity=".55"/>',
 ccut:'<path d="M6 21V6h15l9 9v6z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M21 6h9v9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>',
 rcut:'<path d="M6 21V6h15a9 9 0 0 1 9 9v6z" fill="currentColor" opacity=".24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M21 6h9v9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>',
 round:'<path d="M6 21V13a8 8 0 0 1 8-8h16v16z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 13V5h8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>',
 chamfer:'<path d="M6 21v-8l8-8h16v16z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 13V5h8" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>',
 notch:'<path d="M6 21v-8h9V5h15v16z" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6 13V5h9" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2.5 2" opacity=".55"/>'
};
const fIcon=t=>`<svg viewBox="0 0 36 26" aria-hidden="true">${FICO[t]||FICO.hole}</svg>`;
let featPickOpen=false;
const featTypeBtn=ft=>`<button class="ftype-btn${featPickOpen?' open':''}" id="pTypeBtn" type="button" aria-expanded="${featPickOpen}" aria-label="加工の種類を変更"><span class="ico">${fIcon(ft)}</span><b>${T[ft].t}</b><span class="arr">${featPickOpen?'▲':'▼'}</span></button>`;
const featPickerGrid=(ft,list)=>featPickOpen?`<div class="fpick"><div class="fgrid" style="grid-template-columns:repeat(${Math.min(5,Math.max(3,list.length))},minmax(0,1fr))">${list.map(k=>`<button class="ftcard${k===ft?' on':''}" data-ft="${k}" type="button">${fIcon(k)}<span>${T[k].t.replace('（魚口）','')}</span></button>`).join('')}</div></div>`:'';
function bindFeatPicker(){
 if($('pTypeBtn'))$('pTypeBtn').onclick=()=>{commitField();featPickOpen=!featPickOpen;if(featPickOpen){kpField=-1;kp.hidden=true}renderPanel()};
 panel.querySelectorAll('[data-ft]').forEach(b=>b.onclick=()=>{featPickOpen=false;changeType(b.dataset.ft)});
}
function renderPanel(){
 if(!sel){panel.hidden=true;kp.hidden=true;document.body.appendChild(kp);return}
 panel.hidden=false;const [tt,sub]=title(),edit=sel.kind==='feat';
 const multi=model.parts.length>1,P=model.parts[sel.p];
 const solidBtn=`<button class="x" id="pSolid" aria-pressed="${solid}" aria-label="パネルを不透明にする" title="パネルを不透明／透かす">◐</button>`;
 if(sel.kind==='jlist'){
  const cs=conns(sel.p);if(!cs.length){sel=null;renderPanel();return}fieldKeys=[];
  panel.innerHTML=`<div class="ph"><b>部品${P.id}の結合（${cs.length}か所）</b><span class="sp"></span>${solidBtn}<button class="x" id="pClose" aria-label="閉じる">✕</button></div>
  <div class="plist">${cs.map(c=>`<div class="prow" data-jc="${c}"><div class="nm"><b style="font-size:13px">${esc(connName(c))}</b></div><button class="btn" data-jm="${c}">ずらす</button><button class="btn del" data-jo="${c}">外す</button></div>`).join('')}</div>
  <div class="acts"><span class="sub note">どの結合かは、行に指を乗せると枠で表示します</span><span class="sp"></span><button class="btn pri" id="pDone">完了</button></div>`;
  panel.querySelectorAll('[data-jc]').forEach(r=>{r.onpointerenter=r.onpointerdown=()=>{jHi=+r.dataset.jc;dirty()};r.onpointerleave=()=>{jHi=null;dirty()}});
  panel.querySelectorAll('[data-jm]').forEach(b=>b.onclick=()=>{jHi=null;flush();select({kind:'join',p:+b.dataset.jm})});
  panel.querySelectorAll('[data-jo]').forEach(b=>b.onclick=()=>{jHi=null;const c=+b.dataset.jo,nm=connName(c);flush();freeze(c);rebuild();commit();toast(`外しました：${nm}（元に戻すで戻せます）`);if(conns(sel.p).length)renderPanel();else select(null)});
  bindCommon();$('pDone').onclick=()=>{flush();select(null)};return;
 }
 if(sel.kind==='jface'){
  const J=P.join;if(!J){sel=null;renderPanel();return}const j=pidx(J.to),cf=contactFaces(sel.p);if(!cf.some(c=>c.id===J.my))cf.unshift({id:J.my,name:(wface(sel.p,J.my)||{name:cylName(sel.p,J.my)}).name,with:'いまの面'});
  const tg=`部品${J.to}の${(wface(j,J.face)||{name:cylName(j,J.face)}).name}`;fieldKeys=[];
  panel.innerHTML=`${jtabs('face')}<div class="ph"><b>${tt}</b><span class="sp"></span>${solidBtn}<button class="x" id="pClose" aria-label="閉じる">✕</button></div>
  <div class="acts" style="flex-wrap:wrap"><span class="sub note">自分の当てる面（オレンジ）：</span>${cf.map((c,i)=>`<button class="chip" data-cf="${i}" aria-pressed="${c.id===J.my}">${esc(c.name)}（${esc(c.with)}）</button>`).join('')}</div>
  <div class="acts"><span class="sub note">相手の面（青）：<b style="color:var(--fg)">${esc(tg)}</b></span></div>
  <div class="acts"><span class="sub note">自分の部品の面をタップ→当てる面を変更／ほかの部品の面をタップ→そこへ付け替え</span><span class="sp"></span><button class="btn pri" id="pDone" style="white-space:nowrap">完了</button></div>`;
  panel.querySelectorAll('[data-cf]').forEach(b=>{const c=cf[+b.dataset.cf];b.onpointerenter=b.onpointerdown=()=>{cfHi={p:sel.p,id:c.id};dirty()};b.onpointerleave=()=>{cfHi=null;dirty()};b.onclick=()=>{cfHi=null;changeMy(c.id)}});
  bindCommon();$('pDone').onclick=()=>{flush();select(null)};return;
 }
 if(sel.kind==='joinpick'||sel.kind==='joinstart'){
  const one=sel.kind==='joinstart',buy=isBuy(sel.p);
  const fName=(p,id)=>id?(wface(p,id)||{name:cylName(p,id)}).name:'未選択';
  const cf=buy?[]:contactFaces(sel.p);
  const targets=one?[]:validJoinTargets(sel.p);
  const myNm=sel.my?fName(sel.p,sel.my):'未選択';
  const toNm=sel.to&&parts[sel.to.p]?`部品${model.parts[sel.to.p].id}の${fName(sel.to.p,sel.to.id)}`:'未選択';
  const msg=one
   ?'自分の部品の面をタップ、または「面切替」で選んでから「この面で次へ」'
   :'相手の面をタップ、または「面切替」で選んでから「この面に結合」';
  fieldKeys=[];
  panel.innerHTML=`${steps(one?1:2)}
  <div class="ph"><b>${tt}</b><span class="sp"></span>${solidBtn}<button class="x" id="pClose" aria-label="やめる">✕</button></div>
  <div class="acts" style="gap:5px;flex-wrap:wrap">
   ${one
    ?`<span class="sub note" style="flex:none">自分の面（オレンジ）：<b style="color:var(--acc)">${esc(myNm)}</b></span>`
    :`<span class="sub note" style="flex:none">相手の面（青）：<b style="color:#3d72c0">${esc(toNm)}</b></span>`}
   <span class="sp"></span>
   ${!one&&targets.length>1?'<button class="chip sm" id="pTgSw" title="相手の部品を切替">部品切替</button>':''}
   <button class="chip sm" id="pFacePrev" aria-label="前の面">◀</button>
   <button class="chip sm" id="pFaceNext">面切替 ▶</button>
  </div>
  ${cf.length?`<div class="acts" style="flex-wrap:wrap;gap:4px"><span class="sub note">${one?'接している面：':'自分の面を変える：'}</span>${cf.map((c,i)=>`<button class="chip sm" data-cf="${i}" aria-pressed="${c.id===sel.my}">${esc(c.name)}（${esc(c.with)}）</button>`).join('')}</div>`:''}
  <div class="acts">
   <span class="sub note" style="flex:1;min-width:120px">${msg}</span>
   ${!one&&buy?'<button class="btn del" id="pDelPart" style="white-space:nowrap">削除</button>':''}
   <button class="btn" id="pCancel" style="white-space:nowrap">${!one&&!buy?'戻る':'やめる'}</button>
   <button class="btn pri" id="pJoinOk" style="white-space:nowrap"${(one?!sel.my:!sel.to)?' disabled':''}>${one?'この面で次へ':'この面に結合'}</button>
  </div>`;
  panel.querySelectorAll('[data-cf]').forEach(b=>{const c=cf[+b.dataset.cf];
   b.onpointerenter=b.onpointerdown=()=>{cfHi={p:sel.p,id:c.id};dirty()};b.onpointerleave=()=>{cfHi=null;dirty()};
   b.onclick=()=>{cfHi=null;const J=model.parts[sel.p].join,st=parts[sel.p].res.st;
    const nx=C.isCylId(c.id)?{mx:J&&J.my===c.id?myCx(st,J):(st.s.L||0)/2,ma:J&&J.my===c.id?myCa(J):180}:{};
    if(one)select({kind:'joinstart',p:sel.p,my:c.id,...nx});
    else select({kind:'joinpick',p:sel.p,my:c.id,to:sel.to,...nx});
   }});
  if(!one&&!buy){const s1=panel.querySelector('.steps .st');if(s1){s1.style.cursor='pointer';s1.title='自分の面を選び直す';s1.onclick=()=>select({kind:'joinstart',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma})}}
  const doStepFace=delta=>{
   if(one){
    const nxt=stepFace(sel.p,sel.my,delta);if(!nxt)return;
    select({kind:'joinstart',p:sel.p,my:nxt.id,...(nxt.cyl?{mx:nxt.mx,ma:nxt.ma}:{})});
   }else{
    const tp=sel.to&&parts[sel.to.p]?sel.to.p:bestTargetPart(sel.p);if(tp<0){toast('くっつけられる相手の部品がありません');return}
    const nxt=sel.to?stepFace(tp,sel.to.id,delta):defaultFaceOf(tp);if(!nxt)return;
    select({kind:'joinpick',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma,to:makeTarget(tp,nxt.id,null,null)});
   }
  };
  $('pFacePrev').onclick=()=>doStepFace(-1);
  $('pFaceNext').onclick=()=>doStepFace(1);
  if($('pTgSw'))$('pTgSw').onclick=()=>{
   if(!targets.length)return;
   const cur=sel.to?targets.indexOf(sel.to.p):-1,tp=targets[(cur+1)%targets.length],f0=defaultFaceOf(tp);
   if(f0)select({kind:'joinpick',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma,to:makeTarget(tp,f0.id,null,null)});
  };
  $('pJoinOk').onclick=()=>{
   if(one){
    if(!sel.my){toast('自分の面を選んでください');return}
    select({kind:'joinpick',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma,to:null});
   }else{
    if(!sel.to){toast('相手の面を選んでください');return}
    commitJoinPick(sel);
   }
  };
  bindCommon();if($('pDelPart'))$('pDelPart').onclick=()=>{flush();delPart(sel.p)};
  $('pCancel').onclick=()=>{
   if(!one&&!buy)select({kind:'joinstart',p:sel.p,my:sel.my,mx:sel.mx,ma:sel.ma});
   else if(one||C.isCylId(sel.my))select(null);
   else select({kind:'face',p:sel.p,face:sel.my,type:lastFace});
  };
  return;
 }
 if(sel.kind==='place'||sel.kind==='jdup'){
  const dup=sel.kind==='jdup',J=P.join,fb=(l,i)=>`<button class="fld" data-i="${i}"><span class="l">${l}</span><span class="v"></span></button>`;
  fieldKeys=dup?['dn','dp']:['px','py','pz'];
  const yLab=J?(C.isCylId(J.face)?'角度':'Y'):'Z';
  panel.innerHTML=`${jtabs(dup?'dup':'move')}<div class="ph"><div class="tt"><b>${tt}</b><span class="sub">${dup?'矢印の色＝並べる向き・ホバーでプレビュー':'結合なし・ドラッグで移動'}</span></div>${solidBtn}<button class="x" id="pClose" aria-label="閉じる">✕</button></div>`+(dup?
  `<div class="acts"><button class="btn" data-du="copy">そのまま複製</button>${J?'<button class="btn" data-du="mx" style="color:var(--ax)">鏡像 X</button><button class="btn" data-du="my" style="color:var(--ay)">鏡像 Y</button>':''}</div>
  <div class="row vals">${fb('並べる数（追加）',0)}${fb('間隔（−で逆向き）',1)}<button class="btn" id="pFlip" style="flex:0 0 auto;height:40px;padding:0 10px" title="向きを反転">±反転</button></div>
  <div class="acts"><button class="btn" data-du="ax" style="color:var(--ax);border-color:var(--ax)">X方向に並べる</button><button class="btn" data-du="ay" style="color:var(--ay);border-color:var(--ay)">${yLab}方向に並べる</button>${!J?'<button class="btn" data-du="az" style="color:#3d72c0;border-color:#3d72c0">Y(高さ)に並べる</button>':''}</div>`:
  `<div class="row vals">${fb('X（左右）',0)}${fb('Y（高さ）',1)}${fb('Z（前後）',2)}</div>
  <div class="acts"><button class="mini" data-sp="y">横に90°回す</button><button class="mini" data-sp="x">縦に90°倒す</button><button class="chip sm" id="pSnapReal" aria-pressed="${snapReal}" title="ドラッグ時に加工後の現物にも吸着">現物吸着</button>${conns(sel.p).length?'<button class="mini" id="pJl">付いている結合</button>':''}<span class="sp"></span><button class="btn pri" id="pDone">完了</button></div>`);
  panel.appendChild(kp);bindCommon();panel.querySelectorAll('.fld').forEach(b=>b.onclick=()=>activate(+b.dataset.i));
  panel.querySelectorAll('[data-du]').forEach(b=>{
   b.onpointerenter=b.onfocus=()=>{dupHi=b.dataset.du;dirty()};
   b.onpointerleave=b.onblur=()=>{if(dupHi===b.dataset.du){dupHi=null;dirty()}};
   b.onclick=()=>{commitField();doDup(sel.p,b.dataset.du)};
  });
  if($('pFlip'))$('pFlip').onclick=()=>{commitField();dupV.dp=-(+dupV.dp||0);fillFields();dirty()};
  if($('pSnapReal'))$('pSnapReal').onclick=()=>{snapReal=!snapReal;$('pSnapReal').setAttribute('aria-pressed',snapReal);toast(snapReal?'ドラッグ吸着：大外＋現物':'ドラッグ吸着：大外のみ')};
  panel.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{commitField();spin(sel.p,b.dataset.sp)});
  if($('pJl'))$('pJl').onclick=()=>{flush();select({kind:'jlist',p:sel.p})};
  if($('pDone'))$('pDone').onclick=()=>{flush();select(null)};
  $('kpOk').textContent='完了';kp.hidden=kpField<0;fillFields();return;
 }
 if(sel.kind==='cyl'){
  const cy=cylOf(),pn=multi?`部品${P.id}の`:'',[e0,e1]=cylEnds(cy),ft=sel.type,ex=T[ft].f.filter(([k])=>k!=='x'&&k!=='y');fieldKeys=['x','ang',...ex.map(q=>q[0])];
  const fb=(l,i,cls)=>`<button class="fld${cls||''}" data-i="${i}"><span class="l">${l}</span><span class="v"></span></button>`;
  const cylList=[...C.CYL_T,'miter'];
  panel.innerHTML=`<div class="ph">${featTypeBtn(ft)}<div class="tt"><b>${pn}${cy.name}</b><span class="sub">${cy.full?'φ'+fmt(cy.r*2):'R'+fmt(cy.r)}・長さ${fmt(cy.L)}　${cy.full?'上=0° 正面=90°':`角度 ${fmt(e0)}°〜${fmt(e1)}°`}</span></div>${solidBtn}<button class="x" id="pClose" aria-label="選択をやめる">✕</button></div>
  ${featPickerGrid(ft,cylList)}
  <div class="row vals">${fb('X（長さ）',0,' fx')}${fb('角度（°）',1,' fy')}${ex.map(([,l],i)=>fb(l,i+2)).join('')}</div>
  <div class="perr" id="pErr"></div>
  <div class="acts">${joinBtns(P,sel.p,multi,1)}<span class="sp"></span><button class="btn del" id="pDelHere">削除</button><button class="btn pri" id="pAdd">${T[ft].t}を加工</button></div>`;
  panel.appendChild(kp);bindCommon();bindFeatPicker();panel.querySelectorAll('.fld').forEach(b=>b.onclick=()=>activate(+b.dataset.i));
  $('pAdd').onclick=addFeature;$('pDelHere').onclick=delHere;if($('pDelPart'))$('pDelPart').onclick=()=>{flush();delPart(sel.p)};
  if($('pJoin'))$('pJoin').onclick=()=>{flush();select({kind:'joinpick',p:sel.p,my:cy.id,mx:cyCur.x,ma:cyCur.ang})};
  if($('pJoinEdit'))$('pJoinEdit').onclick=()=>{flush();openJoinEdit(sel.p)};
  $('kpOk').textContent='加工';kp.hidden=kpField<0;fillFields();renderErr();return;
 }
 let fl,typeList=null,typeSel='',dirSel='';
 if(sel.kind==='join'&&isCJ(P.join)){fl=C.isCylId(P.join.face)?[['x','X（長さ方向）'],['ang','角度（°）']]:[['x','X（接点）'],['y','Y（接点）']];fl.push(['rot','回転（°）']);if(C.isCylId(P.join.my))fl.push(['mx','自分のX'],['ma','自分の当たる角度（°）'])}
 else if(sel.kind==='join'){fl=P.join.c?[['x','X（中心）'],['y','Y（中心）'],['rot','回転（°）']]:[['x','X'],['y','Y'],['rot','回転（°）']]}
 else{const ft=curType(),TT=T[ft];fl=TT.f;
  if(ft==='notch'){const e=selEdge();if(e){const nm=id=>(wface(sel.p,id)||{name:id}).name;fl=[['w',`${nm(e.f[1])}から`],['h',`${nm(e.f[0])}から`]]}}
  if(ft==='miter')fl=[['ang','角度（°）']];
  if(edit&&C.isCylId(feats(sel.p)[sel.i].face))fl=fl.map(([k,l])=>k==='y'?['ang','角度（°）']:[k,l]);
  typeList=edit&&C.isCylId(feats(sel.p)[sel.i].face)?C.CYL_T:edit&&TT.corner?['ccut','rcut']:TT.on==='face'?FACE_T:EDGE_T;
  typeSel=featTypeBtn(ft);
  if(ft==='miter'){const fc=selFace(),cur=+getVal('dir')||0,ds=[0,90,180,270].map(dg=>{const d=fc?V.madd([0,0,0],fc.u,Math.cos(dg*Math.PI/180),fc.v,Math.sin(dg*Math.PI/180)):[0,0,0],nb=fc&&parts[sel.p].faces.find(q=>V.dot(q.n,d)>.99);const ax=d.map(Math.abs),k=ax.indexOf(Math.max(...ax)),wd=k===1?(d[1]>0?'上':'下'):k===2?(d[2]>0?'正面':'背面'):'';return[dg,nb?`${nb.name}側を短く`:wd?`${wd}側を短く`:`${dg}°方向を短く`]});dirSel=`<label class="selw">向き<select id="pDir">${ds.map(([dg,t])=>`<option value="${dg}"${dg===cur?' selected':''}>${t}</option>`).join('')}</select></label>`}}
 fieldKeys=fl.map(f=>f[0]);
 const isPos=fieldKeys[0]==='x',onCylF=(edit&&C.isCylId(feats(sel.p)[sel.i].face))||(sel.kind==='join'&&C.isCylId(P.join.face));
 const fld=([k,l],i)=>`<button class="fld${k==='x'?' fx':k==='y'?' fy':''}" data-i="${i}"><span class="l">${l}</span><span class="v"></span>${k==='x'||k==='y'?'<span class="lk"><i>固定</i></span>':''}</button>`;
 const F=fl.map(fld),first=isPos?F.slice(0,2):F.slice(0,1),rest=isPos?F.slice(2):F.slice(1);
 let extra='';
 if(sel.kind==='face'||sel.kind==='edge'||sel.kind==='feat')extra=joinBtns(P,sel.p,multi,sel.kind==='face');
 if(isCorner())extra='<button class="mini acc" id="pCAll">全部の角</button>'+extra;
 const sf0=sel.kind==='face'?(parts[sel.p].res.st.faces.find(q=>q.id===sel.face)||{}):{};
 const smi=sf0.mi!==undefined?sf0.mi:sf0.cutFi;if(smi!==undefined)extra+=`<button class="mini" id="pMiter">${sf0.mi!==undefined?'斜め切りを変更':'元の加工を変更'}</button>`;
 let btns;
 if(sel.kind==='join')btns='<button class="btn" id="pR90">＋90°</button><button class="btn pri" id="pDone">完了</button>';
 else if(edit)btns='<button class="btn del" id="pDel">削除</button><button class="btn pri" id="pDone">完了</button>';
 else btns=(sel.kind==='face'?'<button class="btn del" id="pDelHere">削除</button>':'')+`<button class="btn pri" id="pAdd">${T[curType()].t}を加工</button>`;
 panel.innerHTML=`${sel.kind==='join'?jtabs('move'):''}<div class="ph">${typeSel}<div class="tt"><b>${tt}</b><span class="sub">${sub}</span></div>${solidBtn}<button class="x" id="pClose" aria-label="選択をやめる">✕</button></div>
 ${typeList?featPickerGrid(curType(),typeList):''}
 <div class="row vals">${dirSel}${F.join('')}</div>
 <div class="perr" id="pErr"></div>
 ${joinChips()}${faceQuickChips()}
 <div class="acts">${extra}<span class="sp"></span>${btns}</div>`;
 panel.appendChild(kp);bindCommon();bindFeatPicker();
 if($('pDir'))$('pDir').onchange=e=>{setVal('dir',+e.target.value);uploadSel();if(sel.kind==='feat')later()};
 if($('pR90'))$('pR90').onclick=()=>{commitField();const P=model.parts[sel.p],J=P&&P.join;if(J&&!isCJ(J)){const i0=joinOuterInfo(sel.p),cx=i0?(i0.mb.u0+i0.mb.u1)/2+(+J.x||0):0,cy=i0?(i0.mb.v0+i0.mb.v1)/2+(+J.y||0):0;J.rot=((+J.rot||0)+90)%360;const i1=joinOuterInfo(sel.p),r2=v=>Math.round(v*100)/100;if(i0&&i1){if(!lock.x)J.x=r2(cx-(i1.mb.u0+i1.mb.u1)/2);if(!lock.y)J.y=r2(cy-(i1.mb.v0+i1.mb.v1)/2)}later(true);renderLocks();dirty()}else setVal('rot',(+J.rot||0)+90)};
 panel.querySelectorAll('[data-al]').forEach(b=>b.onclick=()=>{commitField();alignJoin(sel.p,b.dataset.al)});
 panel.querySelectorAll('[data-fq]').forEach(b=>b.onclick=()=>{commitField();runFaceQuick(b.dataset.fq)});
 if($('pTrHole'))$('pTrHole').onclick=()=>{commitField();transferHole(sel.p,sel.i,'hole')};
 if($('pTrTap'))$('pTrTap').onclick=()=>{commitField();transferHole(sel.p,sel.i,'tap')};
 if($('pAddBolt'))$('pAddBolt').onclick=()=>{commitField();placeBoltOnFeat(sel.p,sel.i)};
 if($('pSnapReal'))$('pSnapReal').onclick=()=>{snapReal=!snapReal;$('pSnapReal').setAttribute('aria-pressed',snapReal);dirty();toast(snapReal?'ドラッグ吸着：大外＋現物':'ドラッグ吸着：大外のみ')};
 panel.querySelectorAll('[data-ma]').forEach(b=>b.onclick=()=>{commitField();setVal('ma',+b.dataset.ma)});
 panel.querySelectorAll('.fld').forEach(b=>b.onclick=e=>{const k=fieldKeys[+b.dataset.i];if(e.target.closest('.lk')){lock[k]^=1;renderLocks();dirty();return}activate(+b.dataset.i)});
 if($('pAdd'))$('pAdd').onclick=addFeature;
 if($('pDelHere'))$('pDelHere').onclick=delHere;
 if($('pCAll'))$('pCAll').onclick=()=>{const n=faceCorners(sel.p,sel.face).length;sel.cs=(sel.cs||[]).length===n?[]:[...Array(n).keys()];renderErr();dirty()};
 if($('pDelPart'))$('pDelPart').onclick=()=>{flush();delPart(sel.p)};
 if($('pDel'))$('pDel').onclick=()=>{feats(sel.p).splice(sel.i,1);const p=sel.p;sel=null;rebuild();commit();select(null);curPart=p;toast('削除しました（元に戻せます）')};
 if($('pDone'))$('pDone').onclick=()=>{const j=sel.kind==='join';flush();select(null);if(j)toast('結合しました')};
 if($('pUnjoin'))$('pUnjoin').onclick=()=>{flush();freeze(sel.p);rebuild();commit();select(null);toast('くっつけを外しました（その場に残ります）')};
 if($('pJoin'))$('pJoin').onclick=()=>{flush();select({kind:'joinpick',p:sel.p,my:sel.face})};
 if($('pMiter'))$('pMiter').onclick=()=>{flush();select({kind:'feat',p:sel.p,i:smi})};
 if($('pJoinEdit'))$('pJoinEdit').onclick=()=>{flush();openJoinEdit(sel.p)};
 $('kpOk').textContent=edit||sel.kind==='join'?'完了':'加工';
 kp.hidden=kpField<0;fillFields();renderLocks();renderErr();
}
/* 穴加工のワンタッチ補助：中央揃え・4隅一括・裏部品への共穴／タップ転写・ボルト自動配置 */
const HOLE_KIND=['hole','cbore','csink','tap'];
function faceQuickChips(){
 if(!sel)return'';
 if(sel.kind==='face'){
  const ft=curType(),fc=wface(sel.p,sel.face);if(!fc||!['hole','cbore','csink','tap','rect','slot'].includes(ft))return'';
  const r2=v=>Math.round(v*100)/100,cx=Math.abs(cursor.a-fc.su/2)<.5,cy=Math.abs(cursor.b-fc.sv/2)<.5;
  const pat=HOLE_KIND.includes(ft)?`<button class="chip sm" data-fq="pat" style="border-color:var(--acc);color:var(--acc)">${cx^cy?'対称2か所':'4隅一括'}</button>`:'';
  return`<div class="acts" style="gap:4px;flex-wrap:wrap"><button class="chip sm" data-fq="c">ど真ん中</button><button class="chip sm cx" data-fq="cx">X中央</button><button class="chip sm cy" data-fq="cy">Y中央</button>${pat}</div>`;
 }
 if(sel.kind==='feat'){
  const f=feats(sel.p)[sel.i];if(!f||!HOLE_KIND.includes(f.type)||C.isCylId(f.face))return'';
  const bk=findBackPart(sel.p,f);
  const tr=bk?`<button class="chip sm" id="pTrHole" style="border-color:var(--acc);color:var(--acc)">裏(${esc(model.parts[bk.p].id)})に共穴</button><button class="chip sm" id="pTrTap" style="border-color:var(--ay);color:var(--ay)">裏(${esc(model.parts[bk.p].id)})にタップ</button>`:'';
  return`<div class="acts" style="gap:4px;flex-wrap:wrap">${tr}<button class="chip sm" id="pAddBolt">ボルト配置</button></div>`;
 }
 return'';
}
function runFaceQuick(q){
 const fc=wface(sel.p,sel.face);if(!fc)return;
 const r2=v=>Math.round(v*100)/100;
 if(q==='c'){cursor.a=r2(fc.su/2);cursor.b=r2(fc.sv/2);fillFields();dirty();return}
 if(q==='cx'){cursor.a=r2(fc.su/2);fillFields();dirty();return}
 if(q==='cy'){cursor.b=r2(fc.sv/2);fillFields();dirty();return}
 if(q==='pat'){
  const base=draftFeature(),er=C.featError(base);if(er){$('pErr').textContent=er;return}
  let ax=cursor.a,ay=cursor.b;
  if(Math.abs(ax-fc.su/2)<.5&&Math.abs(ay-fc.sv/2)<.5){ax=r2(Math.min(20,fc.su/4));ay=r2(Math.min(20,fc.sv/4))}
  const cand=[[ax,ay],[fc.su-ax,ay],[ax,fc.sv-ay],[fc.su-ax,fc.sv-ay]].map(([a,b])=>[r2(a),r2(b)]);
  const uniq=[];for(const pt of cand)if(!uniq.some(u=>Math.hypot(u[0]-pt[0],u[1]-pt[1])<.5))uniq.push(pt);
  const fs=feats(sel.p);let added=0;
  for(const [a,b] of uniq){
   if(a<=.5||a>=fc.su-.5||b<=.5||b>=fc.sv-.5)continue;
   fs.push({...base,x:a,y:b});added++;
  }
  if(!added){toast('面の内側に位置を合わせてください');return}
  rebuild();commit();renderPanel();dirty();toast(`${added}か所に${T[base.type].t}を一括加工しました`);
 }
}
/* 穴の真裏（-n方向）に接している他部品と対応面・座標を探す */
function findBackPart(pi,f){
 const w=featW(pi,f);if(!w||w.cy)return null;
 const r2=v=>Math.round(v*100)/100;let best=null;
 parts.forEach((Q,qi)=>{
  if(qi===pi||isBuy(qi))return;
  for(const fb of Q.faces){
   if(V.dot(fb.n,w.n)<.99)continue;
   const t=V.dot(V.sub(w.P,fb.o),fb.n);
   if(t<.05||t>60)continue;
   const pt=V.madd(w.P,w.n,-t),d=V.sub(pt,fb.o),u=V.dot(d,fb.u),v=V.dot(d,fb.v);
   if(u<-.1||u>fb.su+.1||v<-.1||v>fb.sv+.1)continue;
   const lp=toLocal(Q.xf,pt),ln=ad({R:[Q.xf.R[0],Q.xf.R[3],Q.xf.R[6],Q.xf.R[1],Q.xf.R[4],Q.xf.R[7],Q.xf.R[2],Q.xf.R[5],Q.xf.R[8]]},fb.n);
   const th=C.thickness(Q.res.st.polys,V.madd(lp,ln,-1e-2),V.mul(ln,-1));
   if(!(th>0))continue;
   if(!best||t<best.t)best={p:qi,face:fb.id,u:r2(u),v:r2(v),t,th};
  }
 });
 return best;
}
function transferHole(pi,fi,kind){
 const f=feats(pi)[fi],bk=f&&findBackPart(pi,f);if(!bk){toast('裏側に接している部品がありません');return}
 const m=f.type==='tap'?+f.m:(C.boltM(+f.d)||8);
 const nf=kind==='tap'?{type:'tap',face:bk.face,x:bk.u,y:bk.v,m,depth:0}:{type:'hole',face:bk.face,x:bk.u,y:bk.v,d:f.type==='tap'?Math.round((+f.m+1)*10)/10:+f.d,depth:0};
 const dup=feats(bk.p).some(q=>q.face===nf.face&&Math.hypot((+q.x||0)-nf.x,(+q.y||0)-nf.y)<.5);
 if(dup){toast(`部品${model.parts[bk.p].id}の同じ位置にすでに穴があります`);return}
 feats(bk.p).push(nf);rebuild();commit();dirty();
 toast(`部品${model.parts[bk.p].id}に${kind==='tap'?'M'+fmt(m)+'タップ':'φ'+fmt(nf.d)+'共穴'}を転写しました`);
}
function placeBoltOnFeat(pi,fi){
 const f=feats(pi)[fi];if(!f||C.isCylId(f.face))return;
 const bType=f.type==='cbore'?'capbolt':f.type==='csink'?'csbolt':'bolt';
 const rawM=f.type==='tap'?+f.m:(C.boltM(+f.d)||8);
 const ms=Object.keys(C.BOLT).map(Number).filter(m=>bType!=='capbolt'||m<=24);
 let M=ms[0],md=1e9;for(const m of ms){const d=Math.abs(m-rawM);if(d<md){md=d;M=m}}
 const fr=C.featFrame(parts[pi].res.st,f);
 const th1=fr?C.thickness(parts[pi].res.st.polys,V.madd(fr.P,fr.n,-1e-2),V.mul(fr.n,-1)):10;
 const bk=findBackPart(pi,f);
 const needL=(th1||10)+(bk?Math.min(bk.th||10,20):Math.max(8,M*1.2));
 const stdL=[10,12,15,16,20,25,30,40,50,60,80,100];
 const L=stdL.find(l=>l>=needL)||stdL[stdL.length-1];
 const used=new Set(model.parts.map(p=>p.id));
 let id=[...LET].find(l=>!used.has(l))||'P'+(used.size+1);while(used.has(id))id+='2';
 const stock=C.stockParams(bType==='csbolt'?{type:bType,M,L}:{type:bType,M,L,w:'なし'});
 model.parts.push({id,stock,features:[],join:{to:model.parts[pi].id,face:f.face,my:'top',x:+f.x||0,y:+f.y||0,rot:0,c:1}});
 rebuild();commit();dirty();
 toast(`${ST[bType].t} M${M}×${L}（部品${id}）を配置しました`);
}
/* 結合時のワンタッチ補助：平面結合は大外ツライチ（2回目で現物）／現物吸着切替、曲面結合は角度切替 */
function joinChips(){
 if(!sel||sel.kind!=='join')return'';const J=model.parts[sel.p].join;if(!J)return'';
 if(!isCJ(J)){
  return`<div class="acts" style="gap:4px;flex-wrap:wrap"><span class="sub note" style="flex:none">X:</span><button class="chip sm cx" data-al="xl">左</button><button class="chip sm cx" data-al="xc">中央</button><button class="chip sm cx" data-al="xr">右</button><span class="sub note" style="flex:none;margin-left:2px">Y:</span><button class="chip sm cy" data-al="yb">下</button><button class="chip sm cy" data-al="yc">中央</button><button class="chip sm cy" data-al="yt">上</button><span class="sp"></span><button class="chip sm" id="pSnapReal" aria-pressed="${snapReal}" title="ドラッグ時に加工後の現物にも吸着">現物吸着</button></div>`;
 }
 if(!C.isCylId(J.my))return'';
 const cy=parts[sel.p].res.st.cyls.find(q=>q.id===J.my);if(!cy)return'';const ma=myCa(J),n=a=>((a%360)+360)%360,out=[];
 const add=(t,a)=>{a=Math.round(n(a)*100)/100;if(!cy.full&&!C.inSweep(cy,ang2ph(a)))return;if(!out.some(o=>o[1]===a&&o[0]===t))out.push([t,a])};
 feats(sel.p).forEach(f=>{if(f.face===J.my&&f.ang!==undefined&&out.length<6){const t=callout(f).replace(/\s.*$/,'');add(`${t}の反対側`,+f.ang+180);add(`${t}側`,+f.ang)}});
 add('裏返す（+180°）',ma+180);add('+90°',ma+90);add('−90°',ma-90);
 return`<div class="acts" style="flex-wrap:wrap">${out.map(([t,a])=>`<button class="chip" data-ma="${a}">${esc(t)}</button>`).join('')}</div>`;
}
/* ---------- 接している面（触れなくてもボタンで選べるように） ----------
 自分の平面と、ほかの部品の平面が向かい合い、同じ高さ（0.05mm以内）で重なっているもの。今くっつけている面と、ほかの部品がくっついている自分の面も入れる */
let cfHi=null;
function contactFaces(p){
 const out=[],add=(id,w)=>{const o=out.find(c=>c.id===id);if(o){if(!o.with.includes(w))o.with+='・'+w;return}out.push({id,name:(wface(p,id)||{name:cylName(p,id)}).name,with:w})};
 const P=model.parts[p];if(P.join)add(P.join.my,`部品${P.join.to}に接触`);
 model.parts.forEach((q,i)=>{if(i!==p&&q.join&&q.join.to===P.id)add(q.join.face,`部品${q.id}に接触`)});
 for(const fa of parts[p].faces)parts.forEach((Q,qi)=>{if(qi===p)return;for(const fb of Q.faces){
  if(V.dot(fa.n,fb.n)>-.999||Math.abs(V.dot(fa.n,V.sub(fb.o,fa.o)))>.05)continue;
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const [x,y] of [[0,0],[fb.su,0],[0,fb.sv],[fb.su,fb.sv]]){const d=V.sub(facePt(fb,x,y),fa.o),a=V.dot(d,fa.u),b=V.dot(d,fa.v);a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  if(Math.min(a1,fa.su)-Math.max(a0,0)>.05&&Math.min(b1,fa.sv)-Math.max(b0,0)>.05)add(fa.id,`部品${model.parts[qi].id}に接触`);
 }});
 return out;
}
/* 結合モードで面切替できる面の一覧（中空の内壁・閉じた穴の内壁・小さな角R/内Rは直接タップ時のみ選べるよう除外） */
function selectableFaces(p){
 const P=parts[p];if(!P)return[];
 const st=P.res.st,ring=!!(ST[st.s.type]&&ST[st.s.type].ring),list=[];
 for(const f of P.faces){if(ring&&!f.isCut&&/\d$/.test(f.id))continue;if(f.isCut&&!f.isOpen)continue;list.push({id:f.id,name:f.name,n:f.n,cyl:false})}
 for(const cy of st.cyls||[]){if(cy.conc<0||(!cy.full&&cy.r<=12))continue;list.push({id:cy.id,name:cy.name,n:null,cyl:true,cy})}
 return list;
}
function validJoinTargets(p){
 const ds=descendants(p),out=[];
 parts.forEach((_,i)=>{if(!ds.has(i)&&!isBuy(i))out.push(i)});
 return out;
}
function bestTargetPart(p){const t=validJoinTargets(p);return t.length?t[0]:-1}
function defaultFaceOf(p){
 const list=selectableFaces(p);if(!list.length)return null;
 const {dir}=basis();let best=list[0],bd=-2;
 for(const f of list)if(f.n){const d=V.dot(f.n,dir);if(d>bd){bd=d;best=f}}
 return best;
}
function initialMyFace(p){
 const P=model.parts[p],st=parts[p].res.st,lp=lastPartFace[P.id];
 if(lp){
  if(C.isCylId(lp.id)){if((st.cyls||[]).some(c=>c.id===lp.id))return{id:lp.id,mx:lp.mx!==undefined?lp.mx:(st.s.L||0)/2,ma:lp.ma!==undefined?lp.ma:180}}
  else if(st.faces.some(f=>f.id===lp.id))return{id:lp.id};
 }
 const cf=contactFaces(p);
 if(cf.length){
  const id=cf[0].id;
  if(C.isCylId(id))return{id,mx:(st.s.L||0)/2,ma:180};
  return{id};
 }
 const f0=defaultFaceOf(p);
 if(f0)return f0.cyl?{id:f0.id,mx:(st.s.L||0)/2,ma:180}:{id:f0.id};
 return null;
}
function startJoin(p){
 if(isBuy(p)){select({kind:'joinpick',p,my:'top',to:null});return}
 const init=initialMyFace(p);
 select({kind:'joinstart',p,my:init?init.id:null,...(init&&init.mx!==undefined?{mx:init.mx,ma:init.ma}:{})});
}
function stepFace(p,curId,delta){
 const list=selectableFaces(p);if(!list.length)return null;
 let i=list.findIndex(f=>f.id===curId);
 i=i<0?(delta>0?0:list.length-1):(i+delta+list.length)%list.length;
 const f=list[i],st=parts[p].res.st;
 if(f.cyl){const lp=lastPartFace[model.parts[p].id];return{...f,mx:lp&&lp.id===f.id&&lp.mx!==undefined?lp.mx:(st.s.L||0)/2,ma:lp&&lp.id===f.id&&lp.ma!==undefined?lp.ma:180}}
 return f;
}
function makeTarget(p,id,pt,ab){
 if(C.isCylId(id)){
  const cy=parts[p].res.st.cyls.find(c=>c.id===id);
  const r=pt&&cy?cylFromLocal(cy,toLocal(parts[p].xf,pt)):{x:cy?(cy.L||0)/2:0,ang:90};
  const wpt=pt||(cy?ap(parts[p].xf,cylPt(cy,r.x,r.ang)):null);
  return{p,id,pt:wpt,ab:null,cyl:true,r};
 }
 const fa=wface(p,id),cAb=ab||(fa?[fa.su/2,fa.sv/2]:[0,0]),wpt=pt||(fa?facePt(fa,cAb[0],cAb[1]):null);
 return{p,id,pt:wpt,ab:cAb,cyl:false};
}
function commitJoinPick(s){
 const p=s.p,to=s.to;if(!to||!parts[to.p])return;
 const tp=to.p,P=model.parts[p],buy=isBuy(p);
 if(to.cyl||C.isCylId(s.my)){
  const J={to:model.parts[tp].id,face:to.id,my:s.my,x:0,rot:0};
  if(C.isCylId(s.my)){const st=parts[p].res.st;J.mx=Math.round(s.mx!==undefined?s.mx:(st.s.L||0)/2);J.ma=s.ma!==undefined?s.ma:180}
  if(to.cyl){const cy=parts[tp].res.st.cyls.find(c=>c.id===to.id);const r=to.r||{x:cy?(cy.L||0)/2:0,ang:90};J.x=r.x;J.ang=cy?clampAng(cy,r.ang):r.ang}
  else{const fa=wface(tp,to.id),ab=to.ab||[fa.su/2,fa.sv/2];[J.x,J.y]=snapTo(fa,ab[0],ab[1],0,0,1,tp)}
  if(buy)J.c=1;delete P.place;P.join=J;rebuild();commit();select({kind:'join',p});toast(`部品${P.id}を部品${J.to}にくっつけました`);return;
 }
 const fa=wface(tp,to.id),fb=parts[p].res.st.faces.find(f=>f.id===s.my);if(!fa||!fb)return;
 const fp=footprint(null,fb,0),ab=to.ab||[fa.su/2,fa.sv/2];
 delete P.place;P.join={to:model.parts[tp].id,face:fa.id,my:s.my,x:Math.round(ab[0]-(buy?0:fp.w/2)),y:Math.round(ab[1]-(buy?0:fp.h/2)),rot:0};if(buy)P.join.c=1;
 sel={kind:'join',p};let msg=`部品${P.id}を部品${P.join.to}にくっつけました`;
 /* アジャスター・ボルト・ナットは近くの穴に合わせる（ねじ径もそろえる。通し穴なら裏の面からでも） */
 const sp=C.stockParams(P.stock),ty=HOLE_T[sp.type],th=ty?nearHole(tp,fa,ab[0],ab[1],Math.max(15,24*mmPerPx()),ty):null;
 if(th){P.join.x=th.a;P.join.y=th.b;if(th.m&&+sp.M!==th.m&&!C.stockError({...sp,M:th.m})){P.stock={...sp,M:th.m};msg=`M${fmt(th.m)}の穴に合わせて取り付けました`}else msg='穴の位置に取り付けました'}
 else{const info=joinOuterInfo(p);const tx=info?ab[0]-(info.mb.u0+info.mb.u1)/2:P.join.x,ty2=info?ab[1]-(info.mb.v0+info.mb.v1)/2:P.join.y;const [a,b]=snapJoin(p,tx,ty2);P.join.x=a;P.join.y=b}
 rebuild();commit();select({kind:'join',p});toast(msg);
}
/* この部品がかかわる結合（自分が付けている結合＋自分に付いている結合）。c＝付けている側の部品番号 */
function conns(i){const P=model.parts[i],out=[];if(!P)return out;if(P.join&&pidx(P.join.to)>=0)out.push(i);model.parts.forEach((q,k)=>{if(k!==i&&q.join&&q.join.to===P.id)out.push(k)});return out}
function connName(c){const J=model.parts[c].join,j=pidx(J.to),fm=(wface(c,J.my)||{name:cylName(c,J.my)}).name,ft=(wface(j,J.face)||{name:cylName(j,J.face)}).name;return`部品${model.parts[c].id}の${fm} → 部品${J.to}の${ft}`}
function openJoinEdit(i){select(model.parts[i].join?{kind:'join',p:i}:{kind:'place',p:i})}
function joinBtns(P,i,multi,face){
 const isIso=multi&&hiddenParts.size===model.parts.length-1&&!hiddenParts.has(P.id);
 return'<button class="mini acc" id="pJoinEdit">配置</button>'+(multi?`<button class="mini${isIso?' acc':''}" id="pIso">${isIso?'全表示':'単独'}</button>`:'')+(face&&multi?'<button class="mini" id="pJoin">この面でくっつける</button>':'')+(face?'<button class="mini" id="pDelPart" style="color:var(--err)">部品を削除</button>':'');
}
/* 部品を消す。この部品にくっついていた部品は、その場に残す */
function delPart(i){const id=model.parts[i].id;hiddenParts.delete(id);model.parts.forEach((q,k)=>{if(q.join&&q.join.to===id)freeze(k)});model.parts.splice(i,1);delete cache[id];delete lastPartFace[id];curPart=0;sel=null;rebuild();commit();select(null);toast(`部品${id}を削除しました（元に戻せます）`)}
let jHi=null;
/* 結合済みの部品の編集：ずらす／面を変える／外す */
function jtabs(on){const J=model.parts[sel.p].join,b=(k,t,s)=>`<button class="st${on===k?' on':''}" data-jt="${k}"${s||''}>${t}</button>`;return`<div class="steps"><span class="md">配置</span>${b('move','位置')}${J?b('face','面変更'):''}${b('dup','複製')}${J?b('off','外す'):model.parts.length>1?b('join','くっつける'):''}${b('del','削除',' style="color:var(--err)"')}</div>`}
function bindTabs(){panel.querySelectorAll('[data-jt]').forEach(b=>b.onclick=()=>{const p=sel.p,t=b.dataset.jt;flush();
 if(t==='move')openJoinEdit(p);else if(t==='face')select({kind:'jface',p});else if(t==='dup')select({kind:'jdup',p});else if(t==='join')startJoin(p);else if(t==='del')delPart(p);
 else{freeze(p);rebuild();commit();select(null);curPart=p;head();toast('結合を外しました（その場に残ります。元に戻すで戻せます）')}})}
/* 自分の当てる面を変える（位置はそのまま、向きが変わる） */
function changeMy(id,r){
 const J=model.parts[sel.p].join;if(!J||id===J.my)return;J.my=id;
 if(C.isCylId(id)){const st=parts[sel.p].res.st;J.mx=r?r.x:(st.s.L||0)/2;J.ma=r?r.ang:180}else{delete J.mx;delete J.ma}
 rebuild();commit();renderPanel();uploadSel();dirty();toast(`当てる面を「${(wface(sel.p,id)||{name:cylName(sel.p,id)}).name}」に変えました`);
}
function steps(n){const L=['この面を','どの面に？','どこで固定？'];return`<div class="steps"><span class="md">結合</span>${L.map((t,i)=>`<span class="st${i+1===n?' on':i+1<n?' done':''}">${'①②③'[i]} ${t}${i+1<n?' ✓':''}</span>`).join('')}</div>`}
function bindCommon(){
 bindTabs();
 $('pClose').onclick=()=>{flush();select(null)};
 $('pSolid').onclick=()=>{solid=!solid;store.set('kk-solid',solid);panel.classList.toggle('solid',solid);$('pSolid').setAttribute('aria-pressed',solid)};
 if($('pIso'))$('pIso').onclick=()=>toggleIsolate(sel.p);
}
function fillFields(){panel.querySelectorAll('.fld').forEach(b=>{const i=+b.dataset.i,k=fieldKeys[i];b.classList.toggle('on',i===kpField);b.querySelector('.v').textContent=i===kpField&&!kpFresh?kpText:fmt(getVal(k))})}
function renderLocks(){
 panel.querySelectorAll('.fld').forEach(b=>{const k=fieldKeys[+b.dataset.i],l=b.querySelector('.lk');if(l)l.classList.toggle('on',!!(k==='x'?lock.x:k==='y'?lock.y:0))});
 fillFields();
}
function draftFeature(){const ft=curType(),f={type:ft};if(T[ft].on==='face'){f.face=sel.face;if(!T[ft].nopos){f.x=cursor.a;f.y=cursor.b}if(T[ft].corner){const cs=faceCorners(sel.p,sel.face),r4=v=>Math.round(v*1e4)/1e4;f.pts=(sel.cs||[]).filter(i=>cs[i]).map(i=>{const q=cs[i];return[r4(q.x),r4(q.y),r4(q.a1),r4(q.a2)]})}}else f.edge=sel.edge;T[ft].f.forEach(([k])=>{if(k!=='x'&&k!=='y')f[k]=vals[ft][k]});return f}
function renderErr(){const e=$('pErr');if(!e||!sel)return;let m='';if(sel.kind==='cyl'){e.textContent=C.featError(cylDraft());return}if(sel.kind==='feat')m=parts[sel.p].res.errs[sel.i]||'';else if(sel.kind==='face'||sel.kind==='edge'){m=C.featError(draftFeature());if(!m&&(curType()==='miter'||curType()==='cope')&&!/^(left|right)$/.test(sel.face))m=`${T[curType()].t}は端面（左端面・右端面）を選んでください`;if(!m&&isCorner()){const cs=faceCorners(sel.p,sel.face),G=C.cornerGeo(parts[sel.p].res.st,draftFeature())||[];if(G.some((g,k)=>{const q=cs[sel.cs[k]];return g.arc?g.t>Math.min(q.l1,q.l2)+1e-6:g.l1>q.l1+1e-6||g.l2>q.l2+1e-6}))m='寸法が辺の長さを超えています';if(!cs.length)m='この面には切れる角がありません'}}else if(sel.kind==='join'){if(parts[sel.p].jerr)m='くっつけ先の面が見つかりません';else{const P=model.parts[sel.p],sp=C.stockParams(P.stock);if(sp.type==='adjuster'){const j=pidx(P.join.to),fa=wface(j,P.join.face),t=fa&&nearTap(j,fa,+P.join.x,+P.join.y,.05);m=!t?'⚠ タップ穴の位置ではありません（そのままでも置けます）':+t.m!==+sp.M?`⚠ タップは M${fmt(t.m)}、アジャスターは M${fmt(sp.M)} です`:''}}}e.textContent=m}
function changeType(nt){
 if(sel.kind==='feat'){
  const old=feats(sel.p)[sel.i],f={type:nt};if(T[nt].on==='face'){f.face=old.face;if(old.pts)f.pts=old.pts;else{f.x=old.x;if(old.ang!==undefined)f.ang=old.ang;else f.y=old.y}}else f.edge=old.edge;
  T[nt].f.forEach(([k])=>{if(k!=='x'&&k!=='y')f[k]=old[k]!==undefined?old[k]:vals[nt][k]});
  feats(sel.p)[sel.i]=f;rebuild();commit();
 }else{if(nt==='miter'&&(sel.kind==='face'||sel.kind==='cyl')){const cy=cylOf(),m=cy?miterTarget(sel.p,cy.id,ap(parts[sel.p].xf,cylPt(cy,cyCur.x,cyCur.ang))):miterTarget(sel.p,sel.face,facePt(wface(sel.p,sel.face),cursor.a,cursor.b));if(m){miterGo(sel.p,m);return}if(cy){toast('この曲面からは斜め切りにできません');renderPanel();return}}sel.type=nt;if(T[nt].on==='face'){lastFace=nt;store.set('kk-lastface',nt)}else{lastEdge=nt;store.set('kk-lastedge',nt)}}
 kpField=-1;renderPanel();uploadSel();dirty();
}
/* 面を選んでいるとき：印の位置にある加工を消す（斜め切りを選んでいるときは、その端面の斜め切り） */
function delHere(){
 commitField();const cy=sel.kind==='cyl'?cylOf():null,face=cy?cy.id:sel.face,fs=feats(sel.p);let best=-1,bd=1e9;
 fs.forEach((f,i)=>{if(f.face!==face||!T[f.type])return;let d;
  if(T[f.type].nopos){if(f.type!==curType())return;d=-i}
  else d=cy?Math.hypot(+f.x-cyCur.x,((+f.ang-cyCur.ang+540)%360-180)*Math.PI/180*cy.r):Math.hypot(+f.x-cursor.a,+f.y-cursor.b);
  if(d<=Math.max(3,Math.max(+f.d||0,+f.D||0,+f.w||0,+f.l||0,+f.m||0,+f.h||0)/2)&&d<bd){bd=d;best=i}});
 if(best<0){toast('この位置に加工がありません（印を穴の上に合わせてください）');return}
 const t=T[fs[best].type].t;fs.splice(best,1);rebuild();commit();
 if(!cy&&!wface(sel.p,sel.face)){select(null)}else{kpField=-1;renderPanel();uploadSel();dirty()}
 toast(`${t}を削除しました（元に戻せます）`);
}
function addFeature(){
 commitField();
 if(sel.kind==='cyl'){
  fillFields();const f=cylDraft(),er=C.featError(f);if(er){$('pErr').textContent=er;return}
  const fs=feats(sel.p);fs.push(f);rebuild();commit();const n=parts[sel.p].res.errs[fs.length-1];
  kpField=-1;renderPanel();uploadSel();toast(n?'⚠ '+n:`${T[f.type].t}を追加（続けて置けます）`);dirty();return;
 }
 if(sel.kind!=='face'&&sel.kind!=='edge')return;
 const f=draftFeature(),er=C.featError(f)||((f.type==='miter'||f.type==='cope')&&!/^(left|right)$/.test(f.face)?`${T[f.type].t}は端面（左端面・右端面）を選んでください`:'');if(er){$('pErr').textContent=er;return}
 const fs=feats(sel.p);
 if(sel.kind==='edge'){const j=fs.findIndex(x=>x.edge===sel.edge&&T[x.type]&&T[x.type].on==='edge');if(j>=0)fs.splice(j,1)}
 fs.push(f);rebuild();commit();
 const n=parts[sel.p].res.errs[fs.length-1];
 if(T[f.type].corner)sel.cs=[];
 if(sel.kind==='edge'||f.type==='miter'||f.type==='cope'){select({kind:'feat',p:sel.p,i:fs.length-1});toast(n?'⚠ '+n:T[f.type].t+'を付けました')}
 else{lock={x:0,y:0};kpField=-1;renderPanel();toast(n?'⚠ '+n:`${T[f.type].t}を追加（続けて置けます）`);dirty()}
}

