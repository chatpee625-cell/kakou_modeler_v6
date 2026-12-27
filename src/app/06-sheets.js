/* ---------- シート（部品・素材・JSON） ---------- */
const sheet=$('sheet'),veil=$('veil');let sheetCount=1,sheetF=-1,sheetFresh=true,sheetText='',sheetDraft=null,sheetKind='',sheetPart=-1,sheetColor=DEFCOL;
function openSheet(kind){flush();sheetKind=kind;sheet.hidden=false;veil.hidden=false;sheet.classList.toggle('top',kind==='json');sheetF=-1;kind==='json'?renderJson():kind==='parts'?renderParts():renderStock()}
function closeSheet(){sheet.hidden=true;veil.hidden=true;sheetF=-1;sheetKind='';if(sel){panel.appendChild(kp);$('kpOk').textContent=['face','edge','cyl'].includes(sel.kind)?'加工':'完了';kp.hidden=kpField<0}else{kp.hidden=true;document.body.appendChild(kp)}}
veil.onclick=closeSheet;
$('partBtn').onclick=()=>openSheet('parts');
/* 新しい部品：前回追加した種類から始める */
function newPart(){sheetPart=-1;sheetCount=1;sheetDraft=C.stockParams({type:store.get('kk-addtype')||'flat'});sheetColor=DEFCOL;if(sheet.hidden)openSheet('stock');else{sheetKind='stock';renderStock()}}
$('addBtn').onclick=()=>{flush();newPart()};
$('jsonBtn').onclick=()=>openSheet('json');
function renderParts(){
 const mk=curMat(),totKg=totalWeightKg(),ssum=stockSummary();
 const sumHtml=ssum.length?`<div style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--line);font-size:11px;color:var(--mut);line-height:1.5"><b style="color:var(--fg)">鋼材まとめ：</b>${ssum.map(g=>`${esc(g.lb)} <b>${(Math.round(g.len/10)/100).toFixed(2)}m</b>(${g.n}本)`).join(' ／ ')}</div>`:'';
 sheet.innerHTML=`<div class="ph"><h2>部品（${model.parts.length}）</h2>${hiddenParts.size?'<button class="mini acc" id="sShowAll">すべて表示</button>':''}<button class="x" id="sClose" aria-label="閉じる">✕</button></div>
 <div style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg)">
  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
   <label style="display:flex;align-items:center;gap:5px;font-size:12px;color:var(--mut)">材質<select id="sMat" style="width:auto;height:30px;font-size:12px;padding:0 6px">${Object.entries(MATS).map(([k,v])=>`<option value="${k}"${k===mk?' selected':''}>${v.name}</option>`).join('')}</select></label>
   <span class="sp"></span>
   <span style="font-size:12px;color:var(--mut)">概算総重量 <b style="font-size:15px;color:var(--fg)">約${fmtKg(totKg)}</b></span>
  </div>${sumHtml}
 </div>
 <div class="plist">${model.parts.length?model.parts.map((P,i)=>{const s=C.stockParams(P.stock),J=P.join,hid=hiddenParts.has(P.id);const where=J?`部品${J.to}の${(wface(pidx(J.to),J.face)||{name:cylName(pidx(J.to),J.face)}).name}にくっつけ`:i===0?'基準の部品':'くっつけていない';
  const kg=partWeightKg(i);
  return`<div class="prow${hid?' dim':''}"><button class="btn" data-vis="${i}" style="padding:0 7px;min-width:32px;font-size:14px" aria-label="${hid?'表示する':'隠す'}" title="${hid?'表示する':'一時的に隠す'}">${hid?'🙈':'👁'}</button><div class="nm"><b><i class="dot" style="background:${P.color||DEFCOL}"></i>部品${P.id}　${ST[s.type].t} <small style="font-weight:500;color:var(--mut)">${fmtKg(kg)}</small></b><span>${stockText(s)}　${where}　加工${P.features.length}件</span></div><button class="btn" data-jn="${i}">配置</button><button class="btn" data-st="${i}">${ST[s.type].buy?'仕様':'素材'}</button><button class="btn del" data-del="${i}" aria-label="部品${P.id}を削除">削除</button></div>`}).join(''):'<div class="note" style="padding:14px;text-align:center;border:1px dashed var(--line);border-radius:10px">部品がありません。「＋ 部品を追加」から好きな部材を追加できます。</div>'}</div>
 <div class="acts"><span class="note">部品を足したら、面をタップして「この面でくっつける」で結合します</span><span class="sp"></span><button class="btn pri" id="sAdd">＋ 部品を追加</button></div>`;
 $('sClose').onclick=closeSheet;
 if($('sShowAll'))$('sShowAll').onclick=()=>{hiddenParts.clear();assemble();hint();dirty();renderParts()};
 $('sMat').onchange=e=>{model.mat=e.target.value;commit();renderParts()};
 sheet.querySelectorAll('[data-vis]').forEach(b=>b.onclick=()=>{const id=model.parts[+b.dataset.vis].id;if(hiddenParts.has(id))hiddenParts.delete(id);else{hiddenParts.add(id);if(sel&&sel.p===+b.dataset.vis)select(null)}assemble();hint();dirty();renderParts()});
 sheet.querySelectorAll('[data-jn]').forEach(b=>b.onclick=()=>{hiddenParts.delete(model.parts[+b.dataset.jn].id);assemble();closeSheet();openJoinEdit(+b.dataset.jn)});
 sheet.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{sheetPart=+b.dataset.st;sheetDraft=C.stockParams(model.parts[sheetPart].stock);sheetColor=model.parts[sheetPart].color||DEFCOL;sheetKind='stock';renderStock()});
 sheet.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{delPart(+b.dataset.del);renderParts()});
 $('sAdd').onclick=newPart;
}
/* 種類選択のシルエットSVGアイコン（軽量・全25種） */
const SICO={
 plate:'<rect x="4" y="10" width="28" height="6" rx="1" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="2"/>',
 flat:'<rect x="4" y="11" width="28" height="4" rx=".8" fill="currentColor" opacity=".4" stroke="currentColor" stroke-width="1.8"/>',
 square:'<rect x="10" y="5" width="16" height="16" rx="1" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="2"/>',
 angle:'<path d="M9 4v18h18v-4H13V4z" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 channel:'<path d="M7 5v16h22V5h-4v12H11V5z" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
 sqpipe:'<rect x="9" y="4" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="13" y="8" width="10" height="10" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".5"/>',
 hbeam:'<path d="M8 4h20v4h-8v10h8v4H8v-4h8V8H8z" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
 lipch:'<path d="M7 6h5v3h-2v8h16V9h-2V6h5v14H7z" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
 tbar:'<path d="M7 5h22v4h-9v13h-4V9H7z" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
 hex:'<polygon points="18,4 27,9 27,17 18,22 9,17 9,9" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
 rgroove:'<path d="M10 4h5v4h6V4h5v5h-4v8h4v5h-5v-4h-6v4h-5v-5h4V9h-4z" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
 round:'<circle cx="18" cy="13" r="8.5" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="2"/>',
 pipe:'<circle cx="18" cy="13" r="8.5" fill="none" stroke="currentColor" stroke-width="2.8"/><circle cx="18" cy="13" r="5" fill="none" stroke="currentColor" stroke-width="1" opacity=".45"/>',
 gusset:'<path d="M9 19V5l18 17H13l-4-3z" fill="currentColor" opacity=".3" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
 disc:'<ellipse cx="18" cy="13" rx="11.5" ry="7.2" fill="currentColor" opacity=".28" stroke="currentColor" stroke-width="1.9"/><ellipse cx="18" cy="13" rx="4" ry="2.5" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".7"/>',
 bendl:'<path d="M10 4v14a4 4 0 0 0 4 4h13" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
 bendu:'<path d="M7 5v12a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4V5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
 bendz:'<path d="M6 20h9a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3h9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
 bendbox:'<path d="M6 10l6-4h12l6 4v9l-6 4H12l-6-4z" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 10l6 4h12l6-4M12 14v9M24 14v9" fill="none" stroke="currentColor" stroke-width="1.3"/>',
 bendpipe:'<path d="M8 20h10a7 7 0 0 0 7-7V5" fill="none" stroke="currentColor" stroke-width="5.2" stroke-linecap="butt"/><path d="M8 20h10a7 7 0 0 0 7-7V5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="butt"/>',
 bendpipeu:'<path d="M8 22V11a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v11" fill="none" stroke="currentColor" stroke-width="4.8" stroke-linecap="butt"/><path d="M8 22V11a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v11" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="butt"/>',
 bendround:'<path d="M8 20h10a7 7 0 0 0 7-7V5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
 bendroundu:'<path d="M8 22V11a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5v11" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>',
 caster:'<rect x="6" y="3" width="24" height="3" rx="1.2" fill="currentColor"/><rect x="11" y="6" width="14" height="2.4" rx=".8" fill="currentColor" opacity=".6"/><path d="M12.5 8.4l-2 9.5a2.5 2.5 0 0 0 5 0l1.5-9.5" fill="currentColor" opacity=".32" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="19" cy="18" r="6" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="2"/><circle cx="19" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/><circle cx="19" cy="18" r="1.4" fill="currentColor"/>',
 adjuster:'<rect x="16" y="2.5" width="4" height="11.5" fill="currentColor" opacity=".55"/><path d="M14 14h8v2.6h-8zM14 17.2h8v2.2h-8z" fill="currentColor" opacity=".82"/><path d="M7.5 22.2h21v1.3h-21z" fill="currentColor"/><path d="M9.5 22.2l4.2-2.8h8.6l4.2 2.8z" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>',
 bolt:'<rect x="10" y="3.5" width="16" height="6" rx="1" fill="currentColor" opacity=".35" stroke="currentColor" stroke-width="1.8"/><rect x="14.5" y="9.5" width="7" height="13" rx="1" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/>',
 capbolt:'<rect x="11.5" y="3" width="13" height="7" rx="1.5" fill="currentColor" opacity=".4" stroke="currentColor" stroke-width="1.8"/><rect x="15" y="10" width="6" height="12.5" rx="1" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/>',
 csbolt:'<polygon points="8,4 28,4 21,10.5 15,10.5" fill="currentColor" opacity=".38" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="15" y="10.5" width="6" height="12" rx="1" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="1.8"/>',
 nut:'<polygon points="18,4 27,9 27,17 18,22 9,17 9,9" fill="currentColor" opacity=".3" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="18" cy="13" r="3.6" fill="#fff" stroke="currentColor" stroke-width="1.6"/>'
};
const sIcon=t=>`<svg viewBox="0 0 36 26" aria-hidden="true">${SICO[t]||SICO.plate}</svg>`;
const sCat=t=>ST[t].buy?'buy':ST[t].bend?'bend':'base';
const sCatName=c=>c==='bend'?'曲げ材':c==='buy'?'購入品':'部材';
let sheetPickOpen=false,sheetPickCat='base',prevYaw=.62,prevPitch=.42,prevCache={k:'',st:null};
function drawStockPreview(){
 const cv=$('sPrev');if(!cv)return;
 const dpr=Math.min(2,devicePixelRatio||1),cw=cv.clientWidth||118,ch=cv.clientHeight||86;
 if(cv.width!==Math.round(cw*dpr)||cv.height!==Math.round(ch*dpr)){cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr)}
 const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,cw,ch);
 const sp=C.stockParams(sheetDraft),er=C.stockError(sp),key=JSON.stringify(sp);
 let st=prevCache.k===key?prevCache.st:null;
 if(!er&&!st){try{st=C.buildStock(sp);prevCache={k:key,st}}catch(_){st=prevCache.st}}
 if(!st||!st.polys.length)return;
 const lo=st.lo,hi=st.hi,cen=[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2];
 const cy=Math.cos(prevYaw),sy=Math.sin(prevYaw),cp=Math.cos(prevPitch),sp2=Math.sin(prevPitch);
 const rx=[cy,0,-sy],ry=[-sy*sp2,cp,-cy*sp2],rz=[sy*cp,sp2,cy*cp];
 const P=v=>{const dx=v[0]-cen[0],dy=v[1]-cen[1],dz=v[2]-cen[2];return[dx*rx[0]+dy*rx[1]+dz*rx[2],dx*ry[0]+dy*ry[1]+dz*ry[2],dx*rz[0]+dy*rz[1]+dz*rz[2]]};
 let mx=1e-3,my=1e-3;
 const items=[];
 for(const p of st.polys){
  const n=p.plane.n,nz=n[0]*rz[0]+n[1]*rz[1]+n[2]*rz[2];
  if(nz<-.15)continue;
  const q=p.vs.map(P);let z=0;
  for(const v of q){if(Math.abs(v[0])>mx)mx=Math.abs(v[0]);if(Math.abs(v[1])>my)my=Math.abs(v[1]);z+=v[2]}
  items.push({q,z:z/q.length,l:Math.max(0,n[0]*.45+n[1]*.72+n[2]*.53)});
 }
 items.sort((a,b)=>a.z-b.z);
 const sc=Math.min((cw-18)/(2*mx),(ch-20)/(2*my));
 const hx=sheetColor||DEFCOL,r0=parseInt(hx.slice(1,3),16)||138,g0=parseInt(hx.slice(3,5),16)||148,b0=parseInt(hx.slice(5,7),16)||160;
 for(const it of items){
  const k=.56+.44*it.l;
  x.beginPath();
  it.q.forEach((v,i)=>{const px=cw/2+v[0]*sc,py=ch/2-v[1]*sc;i?x.lineTo(px,py):x.moveTo(px,py)});
  x.closePath();
  x.fillStyle=`rgb(${Math.min(255,r0*k|0)},${Math.min(255,g0*k|0)},${Math.min(255,b0*k|0)})`;
  x.fill();x.strokeStyle='rgba(30,40,55,.22)';x.lineWidth=.45;x.stroke();
 }
 if(er){x.fillStyle='rgba(220,38,38,.88)';x.font='700 11px sans-serif';x.textAlign='right';x.fillText('⚠',cw-6,14)}
}
function renderStock(){
 const S=ST[sheetDraft.type],isNew=sheetPart<0,P=isNew?null:model.parts[sheetPart];
 const curCat=sCat(sheetDraft.type);if(!sheetPickOpen)sheetPickCat=curCat;
 const list=Object.entries(ST).filter(([k])=>sCat(k)===sheetPickCat);
 sheet.innerHTML=`<div class="ph"><h2>${isNew?'新しい部品':`部品${P.id}の${S.buy?'仕様':'素材'}`}</h2><button class="x" id="sClose" aria-label="閉じる">✕</button></div>
 <div class="sprev-row">
  <canvas id="sPrev" aria-label="部品プレビュー（ドラッグで回転）"></canvas>
  <div class="stype-col">
   <button class="stype-btn${sheetPickOpen?' open':''}" id="sTypeBtn" type="button">
    <span class="ico">${sIcon(sheetDraft.type)}</span>
    <span class="nm"><small>${sCatName(curCat)}（タップで変更）</small><b>${S.t}</b></span>
    <span class="arr">${sheetPickOpen?'▲':'▼'}</span>
   </button>
   <div class="note" id="sPrevDim" style="font-size:11px;line-height:1.25"></div>
  </div>
 </div>
 ${sheetPickOpen?`<div class="spick">
  <div class="stabs">${[['base','部材'],['bend','曲げ材'],['buy','購入品']].map(([c,lb])=>`<button class="stab${c===sheetPickCat?' on':''}" data-cat="${c}" type="button">${lb}</button>`).join('')}</div>
  <div class="sgrid">${list.map(([k,v])=>`<button class="stcard${k===sheetDraft.type?' on':''}" data-tp="${k}" type="button">${sIcon(k)}<span>${v.t}</span></button>`).join('')}</div>
 </div>`:''}
 <div class="row">${S.std?`<label class="selw" style="flex:2">規格（目安）<select id="sStd"><option value="">手入力</option>${S.std.map(([n,o],i)=>`<option value="${i}"${Object.keys(o).every(k=>+sheetDraft[k]===+o[k])?' selected':''}>${n}</option>`).join('')}</select></label>`:''}${S.opt?`<label class="selw">${S.opt.t}<select id="sOpt">${S.opt.l.map(v=>`<option${v===sheetDraft[S.opt.k]?' selected':''}>${v}</option>`).join('')}</select></label>`:''}${isNew?`<label class="selw" style="flex:.8">個数<select id="sCnt">${[1,2,3,4,5,6,8,10,12,16,20].map(n=>`<option${n===sheetCount?' selected':''}>${n}</option>`).join('')}</select></label>`:''}</div>
 <div class="grid2">${S.p.map(([k,l],i)=>`<button class="fld" data-i="${i}"><span class="l">${l}</span><span class="v"></span></button>`).join('')}</div>
 ${S.bend?`<div class="note" id="sBendInfo"></div>`:''}
 ${S.thr?`<label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="sTh"${showThread?' checked':''} style="width:18px;height:18px;margin:0;flex:none"><span><b style="color:var(--fg)">ねじ山を3D表示</b>（全部品・多いと重い・図面はJIS表記）</span></label>`:''}
 <div class="sw" id="sSw"><span class="note" id="sColN" style="flex:none;min-width:4.6em">色：${(COLORS.find(c=>c[1]===sheetColor)||['色指定'])[0]}</span>${COLORS.map(([n,c])=>`<button class="swb" data-c="${c}" aria-pressed="${c===sheetColor}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>
 <div class="perr" id="sErr"></div><div class="acts"><button class="btn" id="sBack">戻る</button><span class="sp"></span><button class="btn pri" id="sApply">${isNew?'部品を追加':'この素材にする'}</button></div>`;
 sheet.appendChild(kp);kp.hidden=sheetF<0;$('kpOk').textContent='決定';
 $('sClose').onclick=closeSheet;$('sBack').onclick=()=>{sheetF=-1;sheetPickOpen=false;sheetKind='parts';renderParts()};
 $('sTypeBtn').onclick=()=>{sheetCommit();sheetPickOpen=!sheetPickOpen;if(sheetPickOpen){sheetF=-1;kp.hidden=true;sheetPickCat=sCat(sheetDraft.type)}renderStock()};
 sheet.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>{sheetPickCat=b.dataset.cat;renderStock()});
 sheet.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>{const t=b.dataset.tp,o=C.stockParams({type:t});if(sheetDraft.L&&o.L&&!ST[t].buy&&!ST[sheetDraft.type].buy)o.L=sheetDraft.L;sheetDraft=o;sheetF=-1;sheetPickOpen=false;renderStock()});
 if($('sStd'))$('sStd').onchange=e=>{const o=S.std[+e.target.value];if(o){sheetCommit();Object.assign(sheetDraft,o[1]);sheetF=-1;renderStock()}};
 if($('sOpt'))$('sOpt').onchange=e=>{sheetDraft[S.opt.k]=e.target.value;fillSheet()};
 sheet.querySelectorAll('.fld').forEach(b=>b.onclick=()=>{sheetCommit();sheetPickOpen=false;sheetF=+b.dataset.i;sheetFresh=true;sheetText=fmt(sheetDraft[S.p[sheetF][0]]);kp.hidden=false;fillSheet()});
 sheet.querySelectorAll('.swb').forEach(b=>b.onclick=()=>{sheetColor=b.dataset.c;$('sColN').textContent='色：'+b.title;sheet.querySelectorAll('.swb').forEach(x=>x.setAttribute('aria-pressed',x===b));drawStockPreview()});
 if($('sCnt'))$('sCnt').onchange=e=>{sheetCount=+e.target.value};
 if($('sTh'))$('sTh').onchange=e=>setThread(e.target.checked);
 const pv=$('sPrev');let pd=null;
 if(pv){pv.onpointerdown=e=>{pd={id:e.pointerId,x:e.clientX,y:e.clientY};try{pv.setPointerCapture(e.pointerId)}catch(_){}};
  pv.onpointermove=e=>{if(!pd||e.pointerId!==pd.id)return;prevYaw-=(e.clientX-pd.x)*.018;prevPitch=Math.max(-1.2,Math.min(1.2,prevPitch+(e.clientY-pd.y)*.018));pd.x=e.clientX;pd.y=e.clientY;drawStockPreview()};
  pv.onpointerup=pv.onpointercancel=e=>{if(pd&&e.pointerId===pd.id)pd=null}}
 $('sApply').onclick=applyStock;fillSheet();
}
function fillSheet(){const S=ST[sheetDraft.type];sheet.querySelectorAll('.fld').forEach(b=>{const i=+b.dataset.i;b.classList.toggle('on',i===sheetF);b.querySelector('.v').textContent=i===sheetF&&!sheetFresh?sheetText:fmt(sheetDraft[S.p[i][0]])});const sp=C.stockParams(sheetDraft),er=C.stockError(sp),e=$('sErr'),bi=$('sBendInfo'),pd=$('sPrevDim');if(e)e.textContent=er;if(pd)pd.textContent=er?'寸法を確認してください':stockText(sp)+'（プレビューはドラッグで回転）';if(bi)bi.textContent=!er&&S.info?`目安：${S.info(sp)}`+(['bendpipe','bendpipeu','bendround','bendroundu'].includes(sp.type)?'（端面にえぐり・斜め切り、直線部に穴・タップを加工できます）':'（曲げ後の各面に穴・角穴などを加工できます）'):'';drawStockPreview()}
const okV=(k,v)=>v>0||(v===0&&(ST[sheetDraft.type].z||[]).includes(k));
function sheetCommit(){if(sheetF<0||sheetFresh)return;const v=parseFloat(sheetText),k=ST[sheetDraft.type].p[sheetF][0];if(okV(k,v))sheetDraft[k]=v;sheetFresh=true}
function sheetKey(k){
 if(sheet.hidden||sheetKind!=='stock')return false;
 const S=ST[sheetDraft.type];
 if(k==='ok'){sheetCommit();applyStock();return true}
 if(sheetF<0)return true;
 if(k==='hide'){sheetCommit();sheetF=-1;kp.hidden=true;fillSheet();return true}
 if(k==='next'||k==='prev'){sheetCommit();sheetF=(sheetF+(k==='next'?1:S.p.length-1))%S.p.length;sheetText=fmt(sheetDraft[S.p[sheetF][0]]);sheetFresh=true;fillSheet();return true}
 if(k==='bs'){sheetText=sheetFresh?'':sheetText.slice(0,-1);sheetFresh=false}
 else if(k==='.'){if(sheetFresh){sheetText='0.';sheetFresh=false}else if(!sheetText.includes('.'))sheetText+='.'}
 else if(/^[0-9]$/.test(k)){if(sheetFresh){sheetText=k;sheetFresh=false}else if(sheetText.length<9)sheetText+=k}
 const v=parseFloat(sheetText);if(okV(S.p[sheetF][0],v))sheetDraft[S.p[sheetF][0]]=v;fillSheet();return true;
}
function applyStock(){
 const s=C.stockParams(sheetDraft),er=C.stockError(s);if(er){$('sErr').textContent=er;return}
 const st=C.buildStock(s),fs=new Set([...st.faces.map(f=>f.id),...st.cyls.map(c=>c.id),'slant-left','slant-right']),es=new Set(st.edges.map(e=>e.id));
 if(sheetPart<0){
  store.set('kk-addtype',s.type);
  const used=new Set(model.parts.map(p=>p.id)),b=asmBox(),k=model.parts.length,n=sheetCount||1,ids=[],sb=st.hi.map((v,a)=>v-st.lo[a]);
  for(let j=0;j<n;j++){let id=[...LET].find(l=>!used.has(l))||'P'+(used.size+1);while(used.has(id))id+='2';used.add(id);ids.push(id);
   const tx=k===0?Math.round(-st.lo[0]):Math.round(b.lo[0]-st.lo[0]);
   const ty=k===0?Math.round(-st.lo[1]):Math.round(b.lo[1]-st.lo[1]);
   const tz=k===0?Math.round(-st.lo[2]+j*(sb[2]+20)):Math.round(b.hi[2]+30-st.lo[2]+j*(sb[2]+20));
   model.parts.push({id,stock:s,features:[],...(sheetColor!==DEFCOL?{color:sheetColor}:{}),place:{t:[tx,ty,tz]}})}
  closeSheet();sel=null;rebuild();commit();fit();curPart=k;const nm=n>1?`部品${ids[0]}〜${ids[n-1]}（${n}個）`:`部品${ids[0]}`;
  if(ST[s.type].buy&&k>0){select({kind:'joinpick',p:k,my:'top'});toast(`${ST[s.type].t}を${n}個追加。1個目の取り付ける面をタップしてください`+(n>1?'（残りは並べて置いてあります）':''))}else{select(null);head();toast(`${nm}を追加しました`+(k>0?'。面をタップ→「この面でくっつける」で結合できます':''))}return;
 }
 const P=model.parts[sheetPart],before=P.features.length;
 P.stock=s;if(sheetColor!==DEFCOL)P.color=sheetColor;else delete P.color;P.features=P.features.filter(f=>T[f.type]&&(T[f.type].on==='face'?fs.has(f.face):es.has(f.edge)));
 if(P.join&&!fs.has(P.join.my))freeze(sheetPart);
 model.parts.forEach((q,k)=>{if(q.join&&q.join.to===P.id&&!fs.has(q.join.face))freeze(k)});
 const lost=before-P.features.length;
 closeSheet();sel=null;rebuild();commit();select(null);dirty();
 toast(lost?`素材を変更。対象のない加工${lost}件を外しました`:'素材を変更しました');
}
function jsonText(){
 return'{"app":"kakou-modeler","version":1'+(model.name?',"name":'+JSON.stringify(model.name):'')+(model.mat?',"mat":'+JSON.stringify(model.mat):'')+',\n"parts":[\n'+model.parts.map(P=>{const head={id:P.id,stock:P.stock,...(P.color?{color:P.color}:{})};let s=' '+JSON.stringify(head).slice(0,-1);
  if(P.join)s+=',"join":'+JSON.stringify(P.join);if(P.place)s+=',"place":'+JSON.stringify(P.place);
  s+=',\n  "features":['+(P.features.length?'\n'+P.features.map(f=>'   '+JSON.stringify(f)).join(',\n')+'\n  ':'')+']}';return s}).join(',\n')+'\n]}';
}
function loadModel(j,msg){
 if(!j||typeof j!=='object'||(!Array.isArray(j.parts)&&!j.stock))throw new Error('部品（parts）が入っていません');
 const m=norm(j);for(const P of m.parts){const er=C.stockError(P.stock);if(er)throw new Error(`部品${P.id}：${er}`)}
 hiddenParts.clear();mPts=[];model=m;curPart=0;closeSheet();sel=null;rebuild();commit();fit();select(null);toast(msg);
}
/* すぐ試せるサンプルテンプレート（誤差0・干渉0で検証済み） */
const TEMPLATES=[
 {id:'empty',name:'空の作業台（0部品）',desc:'部品ゼロから自由に始める',data:()=>({parts:[]})},
 {id:'plate',name:'基本プレート',desc:'t12 プレート単体',data:defModel},
 {id:'stand',name:'トレイ付作業架台',desc:'角パイプ＋トレイ＋補強ガセット＋アジャスター',data:()=>({
  name:'トレイ付作業架台',mat:'SS400',parts:[
   {id:'A',stock:{type:'sqpipe',L:600,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',place:{t:[0,560,0]},features:[]},
   {id:'C',stock:{type:'sqpipe',L:320,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'front',my:'left',x:0,y:0,rot:0},features:[]},
   {id:'D',stock:{type:'sqpipe',L:320,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'front',my:'left',x:560,y:0,rot:0},features:[]},
   {id:'B',stock:{type:'sqpipe',L:600,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'D',face:'right',my:'back',x:0,y:0,rot:0},features:[]},
   {id:'E',stock:{type:'sqpipe',L:494,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:0,y:0,rot:0},features:[]},
   {id:'F',stock:{type:'sqpipe',L:494,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:560,y:0,rot:0},features:[]},
   {id:'G',stock:{type:'sqpipe',L:494,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'B',face:'bottom',my:'left',x:0,y:0,rot:0},features:[]},
   {id:'H',stock:{type:'sqpipe',L:494,A:40,B:40,t:2.3,R:4.6},color:'#6f7780',join:{to:'B',face:'bottom',my:'left',x:560,y:0,rot:0},features:[]},
   {id:'I',stock:{type:'bendbox',L:600,W:400,H:30,t:2.3,dir:'上向き（トレイ）'},color:'#d5dade',join:{to:'A',face:'top',my:'bottom',x:0,y:-360,rot:0},features:[]},
   {id:'J',stock:{type:'gusset',A:80,B:80,T:6,C:10},color:'#e07a2e',join:{to:'B',face:'bottom',my:'bottom',x:50,y:17,rot:0},features:[]},
   {id:'K',stock:{type:'gusset',A:80,B:80,T:6,C:10},color:'#e07a2e',join:{to:'B',face:'bottom',my:'bottom',x:480,y:17,rot:180},features:[]},
   {id:'L',stock:{type:'plate',L:40,W:40,T:6},color:'#6f7780',join:{to:'E',face:'right',my:'top',x:0,y:0,rot:0},features:[{type:'tap',face:'bottom',x:20,y:20,m:12,depth:0}]},
   {id:'M',stock:{type:'plate',L:40,W:40,T:6},color:'#6f7780',join:{to:'F',face:'right',my:'top',x:0,y:0,rot:0},features:[{type:'tap',face:'bottom',x:20,y:20,m:12,depth:0}]},
   {id:'N',stock:{type:'plate',L:40,W:40,T:6},color:'#6f7780',join:{to:'G',face:'right',my:'top',x:0,y:0,rot:0},features:[{type:'tap',face:'bottom',x:20,y:20,m:12,depth:0}]},
   {id:'O',stock:{type:'plate',L:40,W:40,T:6},color:'#6f7780',join:{to:'H',face:'right',my:'top',x:0,y:0,rot:0},features:[{type:'tap',face:'bottom',x:20,y:20,m:12,depth:0}]},
   {id:'P',stock:{type:'adjuster',M:12,H:60},join:{to:'L',face:'bottom',my:'top',x:20,y:20,rot:0,c:1},features:[]},
   {id:'Q',stock:{type:'adjuster',M:12,H:60},join:{to:'M',face:'bottom',my:'top',x:20,y:20,rot:0,c:1},features:[]},
   {id:'R',stock:{type:'adjuster',M:12,H:60},join:{to:'N',face:'bottom',my:'top',x:20,y:20,rot:0,c:1},features:[]},
   {id:'S',stock:{type:'adjuster',M:12,H:60},join:{to:'O',face:'bottom',my:'top',x:20,y:20,rot:0,c:1},features:[]}
  ]
 })},
 {id:'step',name:'手すりステップ',desc:'コの字曲げパイプ＋丸フランジ＋ステップ板',data:()=>({
  name:'手すりステップ',mat:'SS400',parts:[
   {id:'A',stock:{type:'plate',L:500,W:260,T:6},color:'#b8c4d3',place:{t:[0,220,0]},features:[{type:'ccut',face:'top',a:10,b:10,pts:[[0,0,0,1.5708],[500,0,1.5708,3.1416],[500,260,3.1416,-1.5708],[0,260,-1.5708,0]]}]},
   {id:'B',stock:{type:'sqpipe',L:214,A:30,B:30,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:20,y:20,rot:0},features:[]},
   {id:'C',stock:{type:'sqpipe',L:214,A:30,B:30,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:450,y:20,rot:0},features:[]},
   {id:'D',stock:{type:'sqpipe',L:214,A:30,B:30,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:20,y:210,rot:0},features:[]},
   {id:'E',stock:{type:'sqpipe',L:214,A:30,B:30,t:2.3,R:4.6},color:'#6f7780',join:{to:'A',face:'bottom',my:'left',x:450,y:210,rot:0},features:[]},
   {id:'F',stock:{type:'disc',D:70,T:6,d:0},color:'#b8c4d3',join:{to:'B',face:'right',my:'top',x:15,y:15,rot:0,c:1},features:[]},
   {id:'G',stock:{type:'disc',D:70,T:6,d:0},color:'#b8c4d3',join:{to:'C',face:'right',my:'top',x:15,y:15,rot:0,c:1},features:[]},
   {id:'H',stock:{type:'disc',D:70,T:6,d:0},color:'#b8c4d3',join:{to:'D',face:'right',my:'top',x:15,y:15,rot:0,c:1},features:[]},
   {id:'I',stock:{type:'disc',D:70,T:6,d:0},color:'#b8c4d3',join:{to:'E',face:'right',my:'top',x:15,y:15,rot:0,c:1},features:[]},
   {id:'J',stock:{type:'bendpipeu',D:27.2,t:2.3,W:440,H:620,H2:0,R:60},color:'#e3be3a',join:{to:'A',face:'top',my:'left',x:30,y:215,rot:0},features:[]}
  ]
 })}
];
function buildAiPrompt(){
 const sk=Object.entries(ST).map(([k,v])=>`- ${k}（${v.t}）: ${v.p.map(([p,l,d])=>`${p}=${d}`).join(', ')}${v.opt?`, ${v.opt.k}="${v.opt.l.join('|')}"`:''}`).join('\n');
 return`あなたは「加工モデラー v6」用の3D構造設計アシスタントです。
ユーザーの構想をもとに、構造が破綻せず部品同士が干渉（重なり）しない正確なJSONだけを出力してください。

【JSONフォーマット】
{
  "app": "kakou-modeler",
  "version": 1,
  "name": "図面名",
  "mat": "SS400", // SS400 | SUS304 | A6063
  "parts": [
    {
      "id": "A",
      "stock": { "type": "sqpipe", "L": 600, "A": 40, "B": 40, "t": 2.3, "R": 4.6 },
      "color": "#6f7780",
      "place": { "t": [0, 0, 0] },
      "features": []
    },
    {
      "id": "B",
      "stock": { "type": "plate", "L": 600, "W": 400, "T": 6 },
      "join": { "to": "A", "face": "top", "my": "bottom", "x": 0, "y": 0, "rot": 0 },
      "features": [
        { "type": "hole", "face": "top", "x": 30, "y": 30, "d": 9, "depth": 0 }
      ]
    }
  ]
}

【使える部材 stock.type 一覧（単位 mm）】
${sk}

【使える加工 features[].type 一覧】
- hole: {face, x, y, d, depth(0=貫通)}
- cbore: {face, x, y, d, D, cd}
- csink: {face, x, y, d, D}
- tap: {face, x, y, m, depth(0=貫通)}
- rect: {face, x, y, w, h, r, depth(0=貫通)}
- slot: {face, x, y, w, l, a}
- miter: {face("left"|"right"), ang(1-75), dir(0|90|180|270)}
- cope: {face("left"|"right"), D, ang(15-165), rot}
- round/chamfer/notch: {edge("top/front"等), r|c|w,h}

【干渉を防ぐ設計ルール】
1. 基準部品1つを place で置き、他は極力 join（to, face, my, x, y, rot）で面同士を密着させる。
2. 枠を組むとき、横桟の長さは外幅から前後フレーム幅を引いた内寸にする（重なり防止）。
3. 脚やキャスター・アジャスターはフレーム下面(bottom)または脚端面(right)へ join。購入品は my:"top", c:1（中心合わせ）。
4. ボルト(bolt/capbolt/csbolt)は穴と同じ面に my:"top", c:1, x, y で配置。

---
以下の要望をこのJSON形式で作成してください：
【ここに作りたいもの・サイズ・用途を記入】`;
}
const stamp=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`};
const safeName=t=>(t||'').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,60);
/* ファイルとして渡す：claude.ai の中では保存の確認を出し、HTMLを直接開いたときは通常のダウンロード */
async function saveFile(filename,data){
 try{const dl=window.claude&&await window.claude.use('downloads');if(dl){await dl.save({filename,data});toast('保存しました');return true}}
 catch(e){if(e&&e.code==='declined')return false;if(e&&e.code&&!['unavailable','not_granted','capability_disabled','capability_removed'].includes(e.code)){toast('保存できませんでした：'+(e.message||e.code));return false}}
 try{const mt=filename.endsWith('.json')?'application/json':filename.endsWith('.svg')?'image/svg+xml;charset=utf-8':filename.endsWith('.csv')?'text/csv;charset=utf-8':'application/octet-stream';
  const url=URL.createObjectURL(new Blob([data],{type:mt})),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast('保存しました（ダウンロード）');return true}
 catch(e){toast('この画面ではファイル保存ができません。コピーを使ってください');return false}
}
function renderJson(){
 sheet.innerHTML=`<div class="ph"><h2>保存・読込・AI連携</h2><button class="x" id="jClose" aria-label="閉じる">✕</button></div>
 <label class="selw">図面の名前（ファイル名）<input id="jName" class="txt" maxlength="60" placeholder="例：架台A" value=""></label>
 <div class="acts"><button class="btn pri" id="jSave">ファイルに保存</button><button class="btn" id="jOpen">ファイルを開く</button><button class="btn" id="jAiPrompt" style="border-color:var(--acc);color:var(--acc)">AI用プロンプトコピー</button><span class="sp"></span><button class="btn del" id="jNew">新規</button></div>
 <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center"><span class="note" style="flex:none">サンプルから始める：</span>${TEMPLATES.map(t=>`<button class="chip sm" data-tpl="${t.id}" title="${esc(t.desc)}">${esc(t.name)}</button>`).join('')}</div>
 <input type="file" id="jFile" accept=".json,application/json" hidden>
 <div class="perr" id="jErr"></div>
 <div class="acts"><b class="note" style="color:var(--fg)">JSON</b><span class="sp"></span><button class="btn" id="jCopy">コピー</button><button class="btn" id="jApply">貼り付けた内容を反映</button></div>
 <textarea id="jTxt" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
 <div class="note">Copilot や ChatGPT に「AI用プロンプト」を貼って構造を指示し、返ってきた JSON を上に貼って「反映」するだけで3D化・図面化できます。</div>`;
 $('jName').value=model.name||'';
 $('jName').oninput=e=>{const v=e.target.value.trim();if(v)model.name=v;else delete model.name;$('jTxt').value=jsonText();clearTimeout(cmT);cmT=setTimeout(commit,600)};
 $('jTxt').value=jsonText();
 const errs=[];parts.forEach((P,pi)=>{(P.res.errs||[]).forEach((e,i)=>{if(e)errs.push(`部品${P.id}の${i+1}番目：${e}`)});if(P.jerr)errs.push(`部品${P.id}：くっつけ先が見つかりません`)});$('jErr').textContent=errs.join('　');
 $('jClose').onclick=closeSheet;
 $('jSave').onclick=()=>{commit();saveFile(`${safeName(model.name)||'加工モデル'}_${stamp()}.json`,jsonText())};
 $('jOpen').onclick=()=>$('jFile').click();
 $('jAiPrompt').onclick=async()=>{const p=buildAiPrompt();try{await navigator.clipboard.writeText(p);toast('Copilot・AI用プロンプトをコピーしました')}catch(_){const ta=document.createElement('textarea');ta.value=p;ta.style.cssText='position:fixed;left:-9999px';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('AI用プロンプトをコピーしました')}catch(__){toast('コピーできませんでした')}ta.remove()}};
 sheet.querySelectorAll('[data-tpl]').forEach(b=>b.onclick=()=>{const tp=TEMPLATES.find(t=>t.id===b.dataset.tpl);if(tp)loadModel(tp.data(),`サンプル「${tp.name}」を読み込みました（元に戻せます）`)});
 $('jFile').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{loadModel(JSON.parse(r.result),`「${f.name}」を開きました（元に戻せます）`)}catch(er){$('jErr').textContent='開けません：'+er.message}};r.readAsText(f);e.target.value=''};
 $('jNew').onclick=()=>{loadModel(defModel(),'新しく始めました（元に戻すで前の図に戻れます）')};
 $('jCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('jTxt').value);toast('コピーしました')}catch(e){$('jTxt').select();toast('選択しました。長押しでコピーしてください')}};
 $('jApply').onclick=()=>{try{loadModel(JSON.parse($('jTxt').value),'反映しました')}catch(e){$('jErr').textContent='読み取れません：'+e.message}};
}

