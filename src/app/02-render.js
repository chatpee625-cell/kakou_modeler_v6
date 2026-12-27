/* ---------- WebGL ---------- */
const cv=$('gl'),ov=$('ov'),ctx=ov.getContext('2d');
const gl=cv.getContext('webgl',{antialias:true})||cv.getContext('experimental-webgl');
if(!gl){$('hint').textContent='この端末ではWebGL（3D表示）が使えません';return}
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);return p}
const PM=prog('attribute vec3 p;attribute vec3 n;attribute float s;attribute vec3 k;uniform mat4 M;uniform float DK;varying vec3 vn;varying float vs;varying vec3 B;void main(){gl_Position=M*vec4(p,1.);vn=n;vs=s;B=k*DK;}',
 'precision mediump float;varying vec3 vn;varying float vs;varying vec3 B;uniform vec3 L1;uniform vec3 L2;uniform vec3 H;uniform vec3 H2;uniform vec3 H3;uniform float AL;void main(){vec3 N=normalize(vn);if(!gl_FrontFacing)N=-N;float d=.46+.46*max(dot(N,L1),0.)+.18*max(dot(N,L2),0.);vec3 c=vs>2.5?mix(B,H3,.45):vs>1.5?mix(B,H2,.6):mix(B,H,vs*.75);gl_FragColor=vec4(min(c*d,vec3(1.)),AL);}');
const PL=prog('attribute vec3 a;attribute vec3 b;attribute vec2 q;uniform mat4 M;uniform vec2 R;uniform float W;void main(){vec4 A=M*vec4(a,1.);vec4 E=M*vec4(b,1.);vec2 d=(E.xy-A.xy)*R;float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);vec4 P=mix(A,E,q.x);P.xy+=vec2(-d.y,d.x)*q.y*W/R;P.z-=.002;gl_Position=P;}',
 'precision mediump float;uniform vec3 K;void main(){gl_FragColor=vec4(K,1.);}');
const PG=prog('attribute vec3 p;attribute vec3 c;uniform mat4 M;varying vec3 vc;void main(){gl_Position=M*vec4(p,1.);vc=c;}',
 'precision mediump float;varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}');
const U=(p,n)=>gl.getUniformLocation(p,n),A=(p,n)=>gl.getAttribLocation(p,n);
const buf={pos:gl.createBuffer(),nor:gl.createBuffer(),sel:gl.createBuffer(),ln:gl.createBuffer(),col:gl.createBuffer(),gp:gl.createBuffer(),gc:gl.createBuffer()};
let nTri=0,nLn=0,POS=new Float32Array(0),NORW=new Float32Array(0),triP=[],triF=[],triS=[],triC=[],pRange=[],gridKey='',nGrid=0;
/* 部品ごとの「世界座標に置いた三角形・線」を覚えておき、位置が変わった部品だけ計算し直す */
const wcache={},LQ=[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]];
function partWorld(p,pi){
 const x=p.xf,col=model.parts[pi].color||DEFCOL,th=showThread&&p.res.threads&&p.res.threads.length>0,key=x.R.join()+'|'+x.t.join()+'|'+col+'|'+th;let w=wcache[p.id];if(w&&w.res===p.res&&w.key===key)return w;
 const r=p.res;let P=r.pos,N=r.nor,tf=r.tri,ts=r.src,tc=r.cyl||[];
 /* ねじ山を出すときは、ボルトの軸を隠し、らせんの面を足す（同じ形の部品は作った面を使い回す） */
 if(th){if(!r.thM){const m=r.threads.map(q=>({...C.threadM(...q.a),src:q.src}));r.thM=m}
  const keep=[];for(let i=0;i<tf.length;i++)if(ts[i]!==-5)keep.push(i);const add=r.thM.reduce((a,m)=>a+m.pos.length/9,0),P2=new Float32Array((keep.length+add)*9),N2=new Float32Array(P2.length),f2=[],s2=[],c2=[];
  keep.forEach((i,k)=>{P2.set(P.subarray(i*9,i*9+9),k*9);N2.set(N.subarray(i*9,i*9+9),k*9);f2.push(tf[i]);s2.push(ts[i]);c2.push(tc[i]===undefined?-1:tc[i])});
  let o=keep.length*9;for(const m of r.thM){P2.set(m.pos,o);N2.set(m.nor,o);o+=m.pos.length;for(let i=0;i<m.pos.length/9;i++){f2.push(-1);s2.push(m.src);c2.push(-1)}}
  P=P2;N=N2;tf=f2;ts=s2;tc=c2}
 const n=P.length,R=x.R,t=x.t,kc=rgb(col),pos=new Float32Array(n),nor=new Float32Array(n),cl=new Float32Array(n);
 for(let i=0;i<n;i+=3){const a=P[i],b=P[i+1],c=P[i+2],d=N[i],e=N[i+1],f=N[i+2];
  pos[i]=R[0]*a+R[1]*b+R[2]*c+t[0];pos[i+1]=R[3]*a+R[4]*b+R[5]*c+t[1];pos[i+2]=R[6]*a+R[7]*b+R[8]*c+t[2];
  nor[i]=R[0]*d+R[1]*e+R[2]*f;nor[i+1]=R[3]*d+R[4]*e+R[5]*f;nor[i+2]=R[6]*d+R[7]*e+R[8]*f;cl[i]=kc[0];cl[i+1]=kc[1];cl[i+2]=kc[2]}
 const L=r.lines,nl=L.length/6,la=new Float32Array(nl*48);
 for(let s2=0;s2<nl;s2++){const i=s2*6,A=[L[i],L[i+1],L[i+2]],B=[L[i+3],L[i+4],L[i+5]],a=[R[0]*A[0]+R[1]*A[1]+R[2]*A[2]+t[0],R[3]*A[0]+R[4]*A[1]+R[5]*A[2]+t[1],R[6]*A[0]+R[7]*A[1]+R[8]*A[2]+t[2]],b=[R[0]*B[0]+R[1]*B[1]+R[2]*B[2]+t[0],R[3]*B[0]+R[4]*B[1]+R[5]*B[2]+t[1],R[6]*B[0]+R[7]*B[1]+R[8]*B[2]+t[2]];
  for(let k=0;k<6;k++){const q=s2*48+k*8;la[q]=a[0];la[q+1]=a[1];la[q+2]=a[2];la[q+3]=b[0];la[q+4]=b[1];la[q+5]=b[2];la[q+6]=LQ[k][0];la[q+7]=LQ[k][1]}}
 return wcache[p.id]={res:r,key,pos,nor,cl,la,nl,tf,ts,tc};
}
function assemble(){
 const ws=parts.map((p,pi)=>isHid(pi)?null:partWorld(p,pi));let nt=0,nl=0;for(const w of ws)if(w){nt+=w.pos.length/9;nl+=w.nl}
 POS=new Float32Array(nt*9);const NOR=new Float32Array(nt*9),COLB=new Float32Array(nt*9),LA=new Float32Array(nl*48);NORW=NOR;triP=new Int16Array(nt);triF=new Int16Array(nt);triS=new Int16Array(nt);triC=new Int16Array(nt);
 let o=0,ti=0,lo=0;
 parts.forEach((p,pi)=>{
  const w=ws[pi],t0=ti;
  if(w){POS.set(w.pos,o);NOR.set(w.nor,o);COLB.set(w.cl,o);o+=w.pos.length;LA.set(w.la,lo);lo+=w.la.length;
   for(let t=0;t<w.tf.length;t++){triP[ti]=pi;triF[ti]=w.tf[t];triS[ti]=w.ts[t];triC[ti]=w.tc[t]===undefined?-1:w.tc[t];ti++}}
  pRange[pi]=[t0,ti];
 });
 nTri=nt;nLn=nl*6;
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.pos);gl.bufferData(gl.ARRAY_BUFFER,POS,gl.DYNAMIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.nor);gl.bufferData(gl.ARRAY_BUFFER,NOR,gl.DYNAMIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.ln);gl.bufferData(gl.ARRAY_BUFFER,LA,gl.DYNAMIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.col);gl.bufferData(gl.ARRAY_BUFFER,COLB,gl.DYNAMIC_DRAW);
 uploadSel();
}
/* 作業台の床グリッド（WebGL深度テスト対応・部品の下に静かに敷く） */
function drawGrid(M){
 const b=asmBox(),span=Math.max(b.hi[0]-b.lo[0],b.hi[2]-b.lo[2],120);
 const steps=[10,20,50,100,200,500],step=steps.find(s=>span/s<=10)||500;
 const cx=Math.round((b.lo[0]+b.hi[0])/2/step)*step,cz=Math.round((b.lo[2]+b.hi[2])/2/step)*step;
 const half=Math.max(5,Math.ceil(span*.85/step))*step,y=b.lo[1]-.15;
 const key=`${cx}|${cz}|${half}|${step}|${Math.round(y*10)}|${dark?1:0}`;
 if(key!==gridKey){
  gridKey=key;const gp=[],gc=[];
  const cMin=dark?[.15,.19,.24]:[.88,.9,.93],cMaj=dark?[.22,.27,.34]:[.78,.82,.87];
  const cX=dark?[.65,.28,.28]:[.82,.42,.42],cZ=dark?[.28,.48,.75]:[.42,.6,.84];
  const pushL=(a,e,col)=>{gp.push(...a,...e);gc.push(...col,...col)};
  for(let v=-half;v<=half;v+=step){
   const x=cx+v,z=cz+v,majX=Math.abs(x%(step*5))<1e-3,majZ=Math.abs(z%(step*5))<1e-3;
   pushL([x,y,cz-half],[x,y,cz+half],Math.abs(x)<1e-3?cZ:majX?cMaj:cMin);
   pushL([cx-half,y,z],[cx+half,y,z],Math.abs(z)<1e-3?cX:majZ?cMaj:cMin);
  }
  nGrid=gp.length/3;
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.gp);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(gp),gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.gc);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(gc),gl.DYNAMIC_DRAW);
 }
 if(!nGrid)return;
 gl.useProgram(PG);gl.uniformMatrix4fv(U(PG,'M'),false,M);
 const lp=A(PG,'p'),lc=A(PG,'c');
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.gp);gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.gc);gl.enableVertexAttribArray(lc);gl.vertexAttribPointer(lc,3,gl.FLOAT,false,0,0);
 gl.drawArrays(gl.LINES,0,nGrid);
 gl.disableVertexAttribArray(lp);gl.disableVertexAttribArray(lc);
}
/* 斜め切りで短くなる側の面（平面がなければ曲面）。触った面として薄いオレンジにする */
function miterSide(){
 if(!sel||!(sel.kind==='face'||sel.kind==='feat')||curType()!=='miter')return null;
 const f=sel.kind==='feat'?feats(sel.p)[sel.i]:{face:sel.face,dir:vals.miter.dir},st=parts[sel.p].res.st,fc=st.faces.find(q=>q.id===f.face);if(!fc||!/^(left|right)$/.test(fc.id))return null;
 const dg=(+f.dir||0)*Math.PI/180,da=V.madd([0,0,0],fc.u,Math.cos(dg),fc.v,Math.sin(dg));let f2=-1,bw=-1e9;
 st.faces.forEach((q,j)=>{if(V.dot(q.n,da)>.99){const w=V.dot(q.n,q.o);if(w>bw){bw=w;f2=j}}});if(f2>=0)return{f:f2,c:-1};
 const ph=Math.atan2(da[1],da[2]),c=(st.cyls||[]).findIndex(cy=>cy.conc>0&&C.inSweep(cy,ph));return c>=0?{f:-1,c}:null;
}
function uploadSel(){
 const s=new Float32Array(nTri*3);let fp=-1,fi=-1,sp=-1,si=-2,mp=-1,cp=-1,cc=-2,mp2=-1,mf2=-2;
 if(sel&&sel.kind==='cyl'){cp=sel.p;cc=sel.ci}
 if(sel&&(sel.kind==='join'||sel.kind==='jface')){const J=model.parts[sel.p].join,j=J?pidx(J.to):-1;if(j>=0&&C.isCylId(J.face)){cp=j;cc=parts[j].res.st.cyls.findIndex(q=>q.id===J.face)}}
 if(sel&&sel.kind==='face'){fp=sel.p;fi=parts[sel.p].res.st.faces.findIndex(f=>f.id===sel.face)}
 if(sel&&sel.kind==='joinstart'&&sel.my){if(C.isCylId(sel.my)){cp=sel.p;cc=parts[sel.p].res.st.cyls.findIndex(q=>q.id===sel.my)}else{fp=sel.p;fi=parts[sel.p].res.st.faces.findIndex(f=>f.id===sel.my)}}
 if(sel&&sel.kind==='joinpick'&&sel.to&&parts[sel.to.p]){if(C.isCylId(sel.to.id)){cp=sel.to.p;cc=parts[sel.to.p].res.st.cyls.findIndex(q=>q.id===sel.to.id)}else{fp=sel.to.p;fi=parts[sel.to.p].res.st.faces.findIndex(f=>f.id===sel.to.id)}}
 if(sel&&sel.kind==='feat'){sp=sel.p;si=sel.i}
 if(sel&&(sel.kind==='join'||sel.kind==='jface'||sel.kind==='jlist'||sel.kind==='joinpick'||sel.kind==='joinstart'||sel.kind==='place'||sel.kind==='jdup'))mp=sel.p;
 if(sel&&(sel.kind==='join'||sel.kind==='jface')){const J=model.parts[sel.p].join,j=J?pidx(J.to):-1;if(j>=0){fp=j;fi=parts[j].res.st.faces.findIndex(f=>f.id===J.face)}}
 {const m=miterSide();if(m){if(m.f>=0){mp2=sel.p;mf2=m.f}else{cp=sel.p;cc=m.c}}}
 for(let t=0;t<nTri;t++){const v=triP[t]===sp&&triS[t]===si?2:triP[t]===cp&&triC[t]===cc?1:triP[t]===fp&&triF[t]===fi&&fi>=0?1:triP[t]===mp2&&triF[t]===mf2?1:triP[t]===mp?3:0;s[t*3]=s[t*3+1]=s[t*3+2]=v}
 gl.bindBuffer(gl.ARRAY_BUFFER,buf.sel);gl.bufferData(gl.ARRAY_BUFFER,s,gl.DYNAMIC_DRAW);
}
function css(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim()}
function rgb(c){const m=c.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}return[.5,.5,.5]}
let dark=false;const mq=matchMedia('(prefers-color-scheme: dark)');
const themeDark=()=>{const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':mq.matches};
dark=themeDark();if(mq.addEventListener)mq.addEventListener('change',()=>{dark=themeDark();dirty()});
new MutationObserver(()=>{dark=themeDark();dirty()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---------- カメラ（平行投影） ---------- */
const cam={yaw:Math.PI/4,pitch:.6155,zoom:100,tg:[0,0,0],D:500};
let W=1,H=1,dpr=1;
function basis(){const cp=Math.cos(cam.pitch),dir=[cp*Math.sin(cam.yaw),Math.sin(cam.pitch),cp*Math.cos(cam.yaw)],f=V.mul(dir,-1);let r=V.cross(f,[0,1,0]);if(V.len(r)<1e-6)r=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)];r=V.norm(r);return{f,r,u:V.cross(r,f),dir}}
function mat(){const {f,r,u}=basis(),sx=1/(cam.zoom*W/H),sy=1/cam.zoom,sz=1/cam.D,t=cam.tg;
 return new Float32Array([r[0]*sx,u[0]*sy,f[0]*sz,0,r[1]*sx,u[1]*sy,f[1]*sz,0,r[2]*sx,u[2]*sy,f[2]*sz,0,-V.dot(r,t)*sx,-V.dot(u,t)*sy,-V.dot(f,t)*sz,1])}
function proj(p){const {r,u}=basis(),d=V.sub(p,cam.tg);return[(V.dot(d,r)/(cam.zoom*W/H)+1)/2*W,(1-V.dot(d,u)/cam.zoom)/2*H]}
function ray(x,y){const {f,r,u}=basis(),nx=x/W*2-1,ny=1-y/H*2;return{o:V.madd(cam.tg,r,nx*cam.zoom*W/H,u,ny*cam.zoom,f,-cam.D),d:f}}
const mmPerPx=()=>2*cam.zoom/H;
function fit(){const b=asmBox(),c=V.mul(V.add(b.lo,b.hi),.5),R=V.len(V.sub(b.hi,b.lo))/2||50;cam.tg=c;cam.D=R*4+80;cam.zoom=R*1.22*Math.max(1,H/W*.95);zoomFit=cam.zoom;
 if(!$('panel').hidden){const ph=$('panel').offsetHeight;cam.tg=V.madd(c,basis().u,-ph*.45*mmPerPx())}dirty()}
let anim=null,zoomFit=0;
function view(yaw,pitch){const y0=cam.yaw,p0=cam.pitch;let dy=yaw-y0;dy=Math.atan2(Math.sin(dy),Math.cos(dy));anim={t0:performance.now(),y0,p0,dy,dp:pitch-p0};dirty()}
const VIEWS={iso:[Math.PI/4,.6155],top:[0,Math.PI/2-1e-3],front:[0,0],right:[Math.PI/2,0]};

/* ---------- 描画 ---------- */
let need=true,needPlace=false;const dirty=()=>{need=true};
function resize(){const r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);const h0=H;W=Math.max(1,r.width);H=Math.max(1,r.height);if(h0>1&&parts.length)cam.zoom*=H/h0;for(const c of [cv,ov]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}dirty()}
new ResizeObserver(resize).observe($('stage'));
function frame(t){
 requestAnimationFrame(frame);
 if(needPlace){needPlace=false;placeAll();assemble();need=true}
 if(anim){const k=Math.min(1,(t-anim.t0)/260),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;cam.yaw=anim.y0+anim.dy*e;cam.pitch=anim.p0+anim.dp*e;if(k>=1)anim=null;need=true}
 if(!need)return;need=false;
 const M=mat(),{f,r,u}=basis(),bg=rgb(css('--stage'));
 gl.viewport(0,0,cv.width,cv.height);gl.clearColor(bg[0],bg[1],bg[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);
 if(showGrid)drawGrid(M);
 if(nTri>0){
  gl.useProgram(PM);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
  if(xray){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)}
  gl.uniformMatrix4fv(U(PM,'M'),false,M);
  gl.uniform3fv(U(PM,'L1'),V.norm(V.madd([0,0,0],f,-.75,u,.55,r,-.35)));gl.uniform3fv(U(PM,'L2'),V.norm(V.madd([0,0,0],f,-.3,u,-.5,r,.8)));
  gl.uniform1f(U(PM,'DK'),dark?.8:1);gl.uniform1f(U(PM,'AL'),xray?.28:1);gl.uniform3fv(U(PM,'H'),dark?[.8,.55,.38]:[1,.8,.62]);gl.uniform3fv(U(PM,'H2'),rgb(css('--acc')));gl.uniform3fv(U(PM,'H3'),dark?[.45,.7,1]:[.35,.6,1]);
  const att=(p,n,b,s)=>{const l=A(p,n);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,0,0);return l};
  const l1=att(PM,'p',buf.pos,3),l2=att(PM,'n',buf.nor,3),l3=att(PM,'s',buf.sel,1),l4=att(PM,'k',buf.col,3);
  gl.drawArrays(gl.TRIANGLES,0,nTri*3);[l1,l2,l3,l4].forEach(l=>gl.disableVertexAttribArray(l));gl.disable(gl.POLYGON_OFFSET_FILL);
  if(xray){gl.disable(gl.BLEND);gl.depthMask(true)}
 }
 if(nLn>0){
  gl.useProgram(PL);gl.uniformMatrix4fv(U(PL,'M'),false,M);gl.uniform2f(U(PL,'R'),cv.width/2,cv.height/2);gl.uniform1f(U(PL,'W'),.48*dpr);gl.uniform3fv(U(PL,'K'),dark?[.76,.81,.88]:[.26,.3,.36]);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf.ln);const la=A(PL,'a'),lb=A(PL,'b'),lq=A(PL,'q');
  gl.enableVertexAttribArray(la);gl.enableVertexAttribArray(lb);gl.enableVertexAttribArray(lq);
  gl.vertexAttribPointer(la,3,gl.FLOAT,false,32,0);gl.vertexAttribPointer(lb,3,gl.FLOAT,false,32,12);gl.vertexAttribPointer(lq,2,gl.FLOAT,false,32,24);
  gl.drawArrays(gl.TRIANGLES,0,nLn);[la,lb,lq].forEach(l=>gl.disableVertexAttribArray(l));
 }
 overlay();
}
requestAnimationFrame(frame);

/* ---------- 重ね描き ---------- */
const COL=()=>({err:css('--err'),ax:css('--ax'),ay:css('--ay'),acc:css('--acc'),fg:css('--fg'),mut:css('--mut'),card:css('--card'),stage:css('--stage')});
function overlay(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const c=COL();
 const rows=showNotes?posDims(c,true):0;
 if(showDims)dims(c,rows);
 if(showNotes){posDims(c,false);notes(c)}
 if(typeof gst!=='undefined'&&gst()&&gst().mode==='rot'&&gst().piv&&gst().moved>=6){const s=proj(gst().piv);ctx.beginPath();ctx.arc(s[0],s[1],6,0,7);ctx.strokeStyle=c.acc;ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(s[0],s[1],2,0,7);ctx.fillStyle=c.acc;ctx.fill()}
 /* 中空端面（角パイプ・丸パイプ）を選んでいるときは開口部も含めて薄く塗り、選択中であることを分かりやすくする */
 if(sel&&sel.kind==='face'){const fc=wface(sel.p,sel.face);if(fc&&isHollowEnd(sel.p,fc)){const pts=fc.pts.map(q=>ap(parts[sel.p].xf,q));fillP(pts,'rgba(221,85,12,.18)');poly(pts,c.acc,2)}}
 if(sel&&sel.kind==='join'){const J=model.parts[sel.p].join,j=J?pidx(J.to):-1,fc=j>=0?wface(j,J.face):null;if(fc&&isHollowEnd(j,fc)){const pts=fc.pts.map(q=>ap(parts[j].xf,q));fillP(pts,'rgba(61,114,192,.16)');poly(pts,'#3d72c0',2)}}
 /* 配置・結合モード中：大外（オブジェクト枠）を薄い点線で表示し、現物との差を視覚化 */
 if(sel&&(sel.kind==='join'||sel.kind==='place')&&parts[sel.p]){
  const drawNominalBox=(pi,col)=>{
   const P0=parts[pi];if(!P0||isBuy(pi))return;
   const lo=P0.res.st.lo,hi=P0.res.st.hi,Q=(i,j,k)=>ap(P0.xf,[i?hi[0]:lo[0],j?hi[1]:lo[1],k?hi[2]:lo[2]]);
   for(const [a,b] of [[[0,0,0],[1,0,0]],[[0,1,0],[1,1,0]],[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]],[[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]]])line(Q(...a),Q(...b),col,1,[3,3]);
  };
  drawNominalBox(sel.p,'rgba(61,114,192,.45)');
  if(sel.kind==='join'){const J=model.parts[sel.p].join,j=J?pidx(J.to):-1;if(j>=0)drawNominalBox(j,'rgba(120,130,145,.38)')}
 }
 const g=guide();
 if(g){
  const fc=g.fc,P=facePt(fc,g.a,g.b);
  arrow(c.ax,fc.o,V.madd(fc.o,fc.u,Math.min(fc.su*.35,40)),'X');arrow(c.ay,fc.o,V.madd(fc.o,fc.v,Math.min(fc.sv*.35,40)),'Y');
  for(const s of snaps){const a=s.k==='a'?[facePt(fc,s.v,-12),facePt(fc,s.v,fc.sv+12)]:[facePt(fc,-12,s.v),facePt(fc,fc.su+12,s.v)];line(a[0],a[1],s.tag?c.acc:c.mut,s.tag?1.5:1,[4,3])}
  if(lock.x)line(facePt(fc,g.a,0),facePt(fc,g.a,fc.sv),c.ax,1.5,[6,4]);
  if(lock.y)line(facePt(fc,0,g.b),facePt(fc,fc.su,g.b),c.ay,1.5,[6,4]);
  line(facePt(fc,0,g.b),P,c.ax,2);line(facePt(fc,g.a,0),P,c.ay,2);
  for(const lp of g.out)poly(lp,c.acc,2);
  const s=proj(P);ctx.beginPath();ctx.arc(s[0],s[1],5,0,7);ctx.fillStyle=c.acc;ctx.fill();
  const tps=[['X '+fmt(g.a),c.ax],['Y '+fmt(g.b),c.ay]];
  for(const sn of snaps)if(sn.tag)tps.push([sn.tag,c.acc]);
  tag(s[0]+12,s[1]-14,tps,c);
 }
 /* 自由配置ドラッグ中のスナップ補助線 */
 if(sel&&sel.kind==='place'&&placeSnaps.length&&parts[sel.p]){
  const P0=parts[sel.p],tags=[];
  for(const sp of placeSnaps){
   const lo=[0,1,2].map(k=>Math.min(P0.lo[k],sp.lo[k])),hi=[0,1,2].map(k=>Math.max(P0.hi[k],sp.hi[k]));
   const a=lo.slice(),b=hi.slice();a[sp.ax]=b[sp.ax]=sp.pos;
   line(a,b,c.acc,1.5,[5,3]);
   tags.push([sp.tag,c.acc]);
  }
  const gc=gst()&&gst().x!==undefined?[gst().x,gst().y]:proj(V.mul(V.add(P0.lo,P0.hi),.5));
  if(tags.length)tag(gc[0]+14,gc[1]-16,tags,c);
 }
 /* 相対ドラッグ中の掴み位置インジケータ */
 if(typeof gst!=='undefined'&&gst()&&gst().mode==='move'&&gst().grab&&gst().moved>=3){
  const gx=gst().x,gy=gst().y;
  ctx.beginPath();ctx.arc(gx,gy,7,0,7);ctx.strokeStyle=c.acc;ctx.lineWidth=1.5;ctx.stroke();
 }
 /* 複製モード：方向矢印（色分け）とホバー時の複製先プレビュー枠 */
 if(sel&&sel.kind==='jdup'&&parts[sel.p]){
  const P0=parts[sel.p],ax=dupAxes(sel.p);
  if(ax){
   const cen=V.mul(V.add(P0.lo,P0.hi),.5),dp=+dupV.dp||0,sgn=dp<0?-1:1,pm=sgn<0?'−':'＋';
   const aL=Math.max(48*mmPerPx(),Math.min(120*mmPerPx(),Math.abs(dp)||60));
   arrow(c.ax,cen,V.madd(cen,ax.ux,aL*sgn),pm+ax.lx);
   arrow(c.ay,cen,V.madd(cen,ax.uy,aL*sgn),pm+ax.ly);
   if(ax.uz)arrow('#3d72c0',cen,V.madd(cen,ax.uz,aL*sgn),pm+ax.lz);
   const drawXfBox=(xf,col)=>{
    const lo=P0.res.st.lo,hi=P0.res.st.hi,Q=(i,j,k)=>ap(xf,[i?hi[0]:lo[0],j?hi[1]:lo[1],k?hi[2]:lo[2]]);
    for(const [a,b] of [[[0,0,0],[1,0,0]],[[0,1,0],[1,1,0]],[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]],[[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]]])line(Q(...a),Q(...b),col,1.5,[5,3]);
   };
   const mode=dupHi;
   if(mode){
    const Pm=model.parts[sel.p],J=Pm.join;
    if(mode==='mx'||mode==='my'){
     const Qj=dupMirrorJoin(sel.p,mode);
     if(Qj&&ax.fa){
      const tb=partBoundsOnFace(ax.j,ax.fa);
      if(mode==='mx')line(facePt(ax.fa,(tb.u0+tb.u1)/2,tb.v0-10),facePt(ax.fa,(tb.u0+tb.u1)/2,tb.v1+10),c.ax,2,[6,4]);
      else line(facePt(ax.fa,tb.u0-10,(tb.v0+tb.v1)/2),facePt(ax.fa,tb.u1+10,(tb.v0+tb.v1)/2),c.ay,2,[6,4]);
      const fb=P0.res.st.faces.find(f=>f.id===Qj.my);
      if(fb)drawXfBox(joinXf(ax.fa,fb,Qj),c.acc);
     }else if(Qj&&ax.cy){
      const xf=joinXfC(parts[ax.j].xf,parts[ax.j].res.st,P0.res.st,Qj);if(xf)drawXfBox(xf,c.acc);
     }
    }else if(mode==='copy'){
     const fp=J&&!isCJ(J)?footprint(null,P0.res.st.faces.find(f=>f.id===J.my),J.rot):null;
     const off=J?(fp?fp.w+10:50):(P0.hi[0]-P0.lo[0]+10);
     drawXfBox({R:P0.xf.R,t:V.madd(P0.xf.t,ax.ux,off)},c.acc);
    }else if(mode==='ax'||mode==='ay'||mode==='az'){
     const n=Math.max(1,Math.min(20,Math.round(+dupV.dn||1))),col=mode==='ax'?c.ax:mode==='az'?'#3d72c0':c.ay;
     const dir=mode==='ax'?ax.ux:mode==='az'?ax.uz:ax.uy;
     for(let i=1;i<=n;i++){
      if(J&&ax.cy&&mode==='ay'){
       const xf=joinXfC(parts[ax.j].xf,parts[ax.j].res.st,P0.res.st,{...J,ang:(+J.ang||0)+dp*i});
       if(xf)drawXfBox(xf,col);
      }else if(dir){
       drawXfBox({R:P0.xf.R,t:V.madd(P0.xf.t,dir,dp*i)},col);
      }
     }
    }
   }
  }
 }
 const cy=cylOf();
 if(cy){
  const xf=parts[sel.p].xf,Wp=q=>ap(xf,q),out=cy.conc>0?.4:-.4,cb=C.cylBasis(cy);
  const cAt=x=>V.madd(cb.p0,cb.ax,x);
  line(Wp(cAt(-3)),Wp(cAt(cy.L+3)),c.acc,1,[8,3,2,3]);
  const N=cy.full?48:24,pts=[];for(let k=0;k<=N;k++){const ph=cy.s+cy.sw*k/N;pts.push(proj(Wp(V.madd(cAt(cyCur.x),cb.ur,(cy.r+out)*Math.sin(ph),cb.vr,(cy.r+out)*Math.cos(ph)))))}
  ctx.beginPath();pts.forEach((s,i)=>i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1]));ctx.strokeStyle=c.acc;ctx.lineWidth=2;ctx.stroke();
  const P=Wp(cylPt(cy,cyCur.x,cyCur.ang,out));line(Wp(cAt(cyCur.x)),P,c.ay,1.5,[4,3]);
  {const o=vals[sel.type]||{},ds=sel.type==='tap'?[C.tapInfo(+o.m).drill,+o.m]:[+o.d],ph=ang2ph(cyCur.ang),n=V.mul(V.madd([0,0,0],cb.ur,Math.sin(ph),cb.vr,Math.cos(ph)),cy.conc),u=cb.ax,v=V.cross(n,u),L0=cylPt(cy,cyCur.x,cyCur.ang);
   for(const d of ds){if(!(d>0))continue;ctx.beginPath();for(let k=0;k<=40;k++){const t=k/40*Math.PI*2,q=proj(Wp(C.onCyl(cy,V.madd(L0,u,d/2*Math.cos(t),v,d/2*Math.sin(t)),.3)));k?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])}ctx.strokeStyle=c.acc;ctx.lineWidth=2;ctx.stroke()}}
  const s=proj(P);ctx.beginPath();ctx.arc(s[0],s[1],5,0,7);ctx.fillStyle=c.acc;ctx.fill();
  tag(s[0]+12,s[1]-14,[['X '+fmt(cyCur.x),c.ax],['角度 '+fmt(cyCur.ang)+'°',c.ay]],c);
 }
 if(sel&&sel.kind==='join'){const J=model.parts[sel.p].join,j=J?pidx(J.to):-1,cy=j>=0&&C.isCylId(J.face)?parts[j].res.st.cyls.find(q=>q.id===J.face):null;
  if(cy){const Wp=q=>ap(parts[j].xf,q),cb=C.cylBasis(cy),cAt=x=>V.madd(cb.p0,cb.ax,x),P=Wp(cylPt(cy,+J.x,+J.ang,cy.conc>0?.4:-.4));line(Wp(cAt(-3)),Wp(cAt(cy.L+3)),c.acc,1,[8,3,2,3]);line(Wp(cAt(+J.x)),P,c.ay,1.5,[4,3]);
   const s=proj(P);ctx.beginPath();ctx.arc(s[0],s[1],5,0,7);ctx.fillStyle=c.acc;ctx.fill();tag(s[0]+12,s[1]-14,[['X '+fmt(J.x),c.ax],['角度 '+fmt(J.ang)+'°',c.ay]],c)}}
 if(sel&&sel.kind==='join'){const J=model.parts[sel.p].join,cy=J&&C.isCylId(J.my)?parts[sel.p].res.st.cyls.find(q=>q.id===J.my):null;
  if(cy){const Wp=q=>ap(parts[sel.p].xf,q),cb=C.cylBasis(cy),ma=myCa(J),mx=myCx(parts[sel.p].res.st,J),{dir}=basis();
   {const ph=ang2ph(ma),nW=ad(parts[sel.p].xf,V.mul(V.madd([0,0,0],cb.ur,Math.sin(ph),cb.vr,Math.cos(ph)),cy.conc));line(Wp(cylPt(cy,0,ma)),Wp(cylPt(cy,cy.L,ma)),c.acc,3,V.dot(nW,dir)<0?[7,4]:null)}
   const s=proj(Wp(cylPt(cy,mx,ma)));ctx.beginPath();ctx.arc(s[0],s[1],4,0,7);ctx.fillStyle=c.acc;ctx.fill();
   label(`当たる線 ${fmt(ma)}°`,s[0]+8,s[1]+16,c);
   /* 自分の加工は裏側でも透かして表示（裏は点線） */
   feats(sel.p).forEach((f,i)=>{if(!T[f.type]||T[f.type].on!=='face'||T[f.type].nopos||parts[sel.p].res.errs[i])return;const w=featW(sel.p,f);if(!w)return;
    const q=proj(w.P),back=V.dot(w.n,dir)<0,r=Math.max(6,Math.max(+f.d||0,+f.m||0,+f.D||0)/2/mmPerPx());
    ctx.beginPath();ctx.arc(q[0],q[1],r,0,7);ctx.strokeStyle=c.ay;ctx.lineWidth=2;ctx.setLineDash(back?[4,3]:[]);ctx.stroke();ctx.setLineDash([]);
    label(callout(f).replace(/\s.*$/,'')+(f.ang!==undefined?` ${fmt(f.ang)}°`:'')+(back?'（裏）':''),q[0]+r+4,q[1]-r,c)});
  }}
 if(sel&&sel.kind==='joinstart'&&sel.my)faceFrame(sel.p,sel.my,c.acc,c);
 if(sel&&sel.kind==='joinpick'){
  if(sel.my&&!isBuy(sel.p))faceFrame(sel.p,sel.my,c.acc,c);
  if(sel.to&&parts[sel.to.p]){
   faceFrame(sel.to.p,sel.to.id,'#3d72c0',c);
   if(sel.to.pt){const s=proj(sel.to.pt);ctx.beginPath();ctx.arc(s[0],s[1],5,0,7);ctx.fillStyle='#3d72c0';ctx.fill();ctx.strokeStyle=c.card;ctx.lineWidth=1.5;ctx.stroke()}
  }
 }
 if(sel&&sel.kind==='jface'){const J=model.parts[sel.p].join;if(J){faceFrame(sel.p,J.my,c.acc,c);faceFrame(pidx(J.to),J.face,'#3d72c0',c)}}
 if(cfHi)faceFrame(cfHi.p,cfHi.id,c.acc,c);
 if(jHi!==null&&model.parts[jHi]&&model.parts[jHi].join){const J=model.parts[jHi].join;faceFrame(pidx(J.to),J.face,'#3d72c0',c,1);faceFrame(jHi,J.my,c.acc,c)}
 for(const h of (placing()?[]:hits)){
  if(!model.parts[h.a]||!model.parts[h.b])continue;
  const g=HIT_TOL*2,l=h.lo.map(v=>v-g),u=h.hi.map(v=>v+g),P=(i,j,k)=>[i?u[0]:l[0],j?u[1]:l[1],k?u[2]:l[2]];
  for(const [a,b] of [[[0,0,0],[1,0,0]],[[0,1,0],[1,1,0]],[[0,0,1],[1,0,1]],[[0,1,1],[1,1,1]],[[0,0,0],[0,1,0]],[[1,0,0],[1,1,0]],[[0,0,1],[0,1,1]],[[1,0,1],[1,1,1]],[[0,0,0],[0,0,1]],[[1,0,0],[1,0,1]],[[0,1,0],[0,1,1]],[[1,1,0],[1,1,1]]])line(P(...a),P(...b),c.err,2);
  const s=proj(V.mul(V.add(h.lo,h.hi),.5));tag(s[0]+10,s[1]+8,[[`重なり ${model.parts[h.a].id}×${model.parts[h.b].id}`,c.err]],c);
 }
 cmk=[];if(isCorner()){const cs=faceCorners(sel.p,sel.face),xf=parts[sel.p].xf,st=parts[sel.p].res.st,fc=st.faces.find(q=>q.id===sel.face),on=sel.cs||[];
  if(on.length)for(const g of C.cornerGeo(st,draftFeature())||[]){const pts=(g.arc?[g.P,...g.arc]:[g.P,g.A,g.B]).map(q=>ap(xf,q));fillP(pts,'rgba(221,85,12,.35)');poly(pts,c.acc,2)}
  cs.forEach((q,i)=>{const s=proj(ap(xf,facePt(fc,q.x,q.y))),o=on.includes(i);ctx.beginPath();ctx.arc(s[0],s[1],o?10:8,0,7);ctx.fillStyle=o?c.acc:c.card;ctx.fill();ctx.strokeStyle=c.acc;ctx.lineWidth=2;ctx.stroke();cmk.push({x:s[0],y:s[1],i})})}
 mk=[];{const ft=curType();if(sel&&ft==='miter'&&(sel.kind==='face'||sel.kind==='feat')){const f=sel.kind==='feat'?feats(sel.p)[sel.i]:{face:sel.face,ang:getVal('ang'),dir:getVal('dir')};if(/^(left|right)$/.test(f.face))miterDraw(sel.p,f,c,1)}}
 if(showDims||showNotes)parts.forEach((P,pi)=>feats(pi).forEach((f,i)=>{if(f.type==='miter'&&!P.res.errs[i]&&!(sel&&sel.kind==='feat'&&sel.p===pi&&sel.i===i))miterDraw(pi,f,c,0)}));
 const e=selEdge();
 if(e){
  const ft=curType(),k=+getVal(T[ft].f[0][0])||0;
  line(e.a,e.b,c.acc,4);
  if(ft==='notch'){const w=+getVal('w')||0,h=+getVal('h')||0;line(V.madd(e.a,e.n2,-w),V.madd(e.b,e.n2,-w),c.acc,1.5,[5,4]);line(V.madd(e.a,e.n1,-h),V.madd(e.b,e.n1,-h),c.acc,1.5,[5,4]);for(const q of [e.a,e.b])poly([q,V.madd(q,e.n2,-w),V.madd(q,e.n2,-w,e.n1,-h),V.madd(q,e.n1,-h)],c.acc,1.5)}
  else if(k>0){line(V.madd(e.a,e.n2,-k),V.madd(e.b,e.n2,-k),c.acc,1.5,[5,4]);line(V.madd(e.a,e.n1,-k),V.madd(e.b,e.n1,-k),c.acc,1.5,[5,4])}
  const m=proj(V.mul(V.add(e.a,e.b),.5));tag(m[0]+10,m[1]-14,[[ft==='notch'?`切り欠き ${fmt(getVal('w'))}×${fmt(getVal('h'))}`:T[ft].t+' '+fmt(k),c.acc]],c);
 }
 /* 2点間3D計測の表示 */
 if(mPts.length){
  const mc='#0d9488';
  for(let i=0;i<mPts.length;i++){
   const s=proj(mPts[i].pt);
   ctx.beginPath();ctx.arc(s[0],s[1],6,0,7);ctx.fillStyle=mc;ctx.fill();ctx.strokeStyle=c.card;ctx.lineWidth=2;ctx.stroke();
   if(mPts.length===1)tag(s[0]+10,s[1]-12,[['始点('+mPts[0].lb+')',mc]],c);
  }
  if(mPts.length===2){
   const A=mPts[0].pt,B=mPts[1].pt,dx=Math.abs(B[0]-A[0]),dy=Math.abs(B[1]-A[1]),dz=Math.abs(B[2]-A[2]),dist=V.len(V.sub(B,A));
   line(A,B,mc,2.5);
   if(dx>.1&&dy+dz>.1)line(A,[B[0],A[1],A[2]],c.ax,1,[4,3]);
   if(dy>.1&&dx+dz>.1)line([B[0],A[1],A[2]],[B[0],B[1],A[2]],c.ay,1,[4,3]);
   if(dz>.1&&dx+dy>.1)line([B[0],B[1],A[2]],B,'#3d72c0',1,[4,3]);
   const mid=proj(V.mul(V.add(A,B),.5));
   const items=[[ `距離 ${fmt(dist)} mm`, mc ]];
   if(dx>.05)items.push([`ΔX ${fmt(dx)}`,c.ax]);
   if(dy>.05)items.push([`ΔY ${fmt(dy)}`,c.ay]);
   if(dz>.05)items.push([`ΔZ ${fmt(dz)}`,'#3d72c0']);
   tag(mid[0]+12,mid[1]-14,items,c);
  }
 }
}
/* ---------- 斜め切りの表示 ----------
 live：削る部分（半透明）・消える稜線（赤破線）・残る辺（緑）・新しい切断面（オレンジ）・向きの丸印。
 どちらも見えている側面に角度の扇（15°目盛り）と度数 */
let mk=[],cmk=[];
/* 面の今の外形の、出っぱった角。面の三角形の辺を直線ごとに足し合わせ、打ち消し合わない所を外形とする */
function faceCorners(p,id){
 const r=parts[p].res,st=r.st,fi=st.faces.findIndex(f=>f.id===id);if(fi<0)return[];r._cn=r._cn||{};if(r._cn[id])return r._cn[id];
 const fc=st.faces[fi],P=r.pos,to2=i=>{const d=[P[i]-fc.o[0],P[i+1]-fc.o[1],P[i+2]-fc.o[2]];return[V.dot(d,fc.u),V.dot(d,fc.v)]},G=new Map();
 for(let t=0;t<r.tri.length;t++){if(r.tri[t]!==fi)continue;let q=[to2(t*9),to2(t*9+3),to2(t*9+6)];const cr=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(Math.abs(cr)<1e-9)continue;if(cr<0)q=[q[0],q[2],q[1]];
  for(let k=0;k<3;k++){const a=q[k],b=q[(k+1)%3];let d=[b[0]-a[0],b[1]-a[1]];const l=Math.hypot(...d);if(l<1e-6)continue;d=[d[0]/l,d[1]/l];let sg=1;if(d[0]<-1e-9||(Math.abs(d[0])<=1e-9&&d[1]<0)){d=[-d[0],-d[1]];sg=-1}
   const c=-d[1]*a[0]+d[0]*a[1],key=Math.round(d[0]*1e4)+','+Math.round(d[1]*1e4)+','+Math.round(c*1e3);let g=G.get(key);if(!g)G.set(key,g={d,c,s:[]});
   const t0=d[0]*a[0]+d[1]*a[1],t1=d[0]*b[0]+d[1]*b[1];g.s.push([Math.min(t0,t1),Math.max(t0,t1),sg])}}
 const S=[],pt=(g,t)=>[g.d[0]*t-g.d[1]*g.c,g.d[1]*t+g.d[0]*g.c];
 for(const g of G.values()){const ts=[];for(const t of g.s.flatMap(q=>[q[0],q[1]]).sort((a,b)=>a-b))if(!ts.length||t-ts[ts.length-1]>1e-6)ts.push(t);let run=null;
  for(let i=0;i<ts.length-1;i++){const m=(ts[i]+ts[i+1])/2;let n=0;for(const q of g.s)if(q[0]<m&&q[1]>m)n+=q[2];const sg=Math.sign(n);
   if(sg&&run&&run.sg===sg)run.t1=ts[i+1];else{if(run)S.push(run);run=sg?{g,sg,t0:ts[i],t1:ts[i+1]}:null}}if(run)S.push(run)}
 const seg=S.map(q=>{const a=pt(q.g,q.t0),b=pt(q.g,q.t1);return q.sg>0?{a,b}:{a:b,b:a}}),K=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100),st0=new Map();seg.forEach(q=>st0.set(K(q.a),q));
 const out=[];for(const q of seg){const nx=st0.get(K(q.b));if(!nx)continue;const l1=Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1]),l2=Math.hypot(nx.b[0]-nx.a[0],nx.b[1]-nx.a[1]),di=[(q.b[0]-q.a[0])/l1,(q.b[1]-q.a[1])/l1],dO=[(nx.b[0]-nx.a[0])/l2,(nx.b[1]-nx.a[1])/l2];
  const cr=di[0]*dO[1]-di[1]*dO[0],an=Math.atan2(cr,di[0]*dO[0]+di[1]*dO[1]);if(cr<=0||an<15*Math.PI/180||l1<1||l2<1)continue;
  out.push({x:q.b[0],y:q.b[1],a1:Math.atan2(-di[1],-di[0]),a2:Math.atan2(dO[1],dO[0]),l1,l2})}
 return r._cn[id]=out;
}
const isCorner=()=>!!sel&&sel.kind==='face'&&!!T[curType()]&&!!T[curType()].corner;
function fillP(pts,col){ctx.beginPath();pts.forEach((p,i)=>{const s=proj(p);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.closePath();ctx.fillStyle=col;ctx.fill()}
function miterDraw(p,f,c,live){
 const P=parts[p],fc=P&&P.res.st.faces.find(q=>q.id===f.face);if(!fc||!(+f.ang>0&&+f.ang<=75))return;
 const m=C.miterAx(fc,f),Wp=q=>ap(P.xf,q),{dir}=basis(),cut=q=>V.madd(q,fc.n,-(V.dot(q,m.da)-m.a0)*m.t),rg=fc.pts,cr=rg.map(cut),OR='rgba(221,85,12,';
 const hb=rg.filter(q=>V.dot(q,m.da)-m.a0<1e-3).map(q=>V.dot(q,m.db)),hb0=Math.min(...hb),hb1=Math.max(...hb);
 if(live){
  fillP(rg.map(Wp),OR+'.14)');fillP(cr.map(Wp),OR+'.34)');
  ctx.setLineDash([5,4]);poly(rg.map(Wp),c.err,1.5);ctx.setLineDash([]);
  const st=Math.max(1,rg.length>>3);rg.forEach((q,i)=>{if(i%st===0&&V.dot(q,m.da)-m.a0>1e-6)line(Wp(q),Wp(cr[i]),c.err,1,[4,3])});
  poly(cr.map(Wp),c.acc,2.5);line(Wp(m.Q(m.a0,hb0,0)),Wp(m.Q(m.a0,hb1,0)),c.ay,4);{const s=proj(Wp(m.Q(m.a0,(hb0+hb1)/2,0)));ctx.beginPath();ctx.arc(s[0],s[1],3.5,0,7);ctx.fillStyle=c.ay;ctx.fill()}
  const ce=V.madd(fc.o,fc.u,fc.su/2,fc.v,fc.sv/2);ctx.font='700 12px -apple-system,sans-serif';ctx.textAlign='center';
  for(const dg of [0,90,180,270]){const a=dg*Math.PI/180,s=proj(Wp(V.madd(ce,fc.u,Math.cos(a)*fc.su*.3,fc.v,Math.sin(a)*fc.sv*.3))),on=(+f.dir||0)===dg;
   ctx.beginPath();ctx.arc(s[0],s[1],on?10:7,0,7);ctx.fillStyle=on?c.acc:c.card;ctx.fill();ctx.strokeStyle=c.acc;ctx.lineWidth=2;ctx.stroke();if(on){ctx.fillStyle=c.card;ctx.fillText('削',s[0],s[1]+4)}mk.push({x:s[0],y:s[1],dg})}
  ctx.textAlign='start';
 }
 const Hg=m.Q(m.a0,V.dot(ad(P.xf,m.db),dir)>=0?hb1:hb0,0),R=Math.min(Math.max((m.a1-m.a0)*.8,(live?36:24)*mmPerPx()),(live?64:40)*mmPerPx()),A=+f.ang*Math.PI/180;
 const rp=(a,r)=>Wp(V.madd(Hg,m.da,r*Math.cos(a),fc.n,-r*Math.sin(a))),arc=[];for(let k=0;k<=24;k++)arc.push(rp(A*k/24,R));
 fillP([Wp(Hg),...arc],OR+(live?'.22)':'.1)'));line(Wp(Hg),rp(0,R),c.acc,1);line(Wp(Hg),rp(A,R),c.acc,live?2:1);
 ctx.beginPath();arc.forEach((q,i)=>{const s=proj(q);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.strokeStyle=c.acc;ctx.lineWidth=live?2:1;ctx.stroke();
 if(live)for(let d=15;d<=90;d+=15){const a=d*Math.PI/180;line(rp(a,R*.82),rp(a,R),c.acc,1)}
 const s=proj(rp(A/2,R*1.2));tag(s[0]-14,s[1]-11,[[fmt(f.ang)+'°',c.acc]],c);
}
/* 斜め切り：側面を触ったら、近いほうの端面を選び、触った面の側が短くなる向きにする */
function miterTarget(p,faceId,wpt){
 const st=parts[p].res.st,lp=toLocal(parts[p].xf,wpt),cy=C.isCylId(faceId)&&st.cyls.find(c=>c.id===faceId),ft=!cy&&st.faces.find(f=>f.id===faceId);
 const n=cy?V.norm([0,lp[1]-cy.c[1],lp[2]-cy.c[0]]):ft&&ft.n;if(!n||Math.abs(n[0])>.9)return null;
 const e=st.faces.find(f=>f.id===(lp[0]<(st.s.L||0)/2?'left':'right'));if(!e)return null;
 let best=0,bd=-2;for(const dg of [0,90,180,270]){const a=dg*Math.PI/180,k=V.dot(V.madd([0,0,0],e.u,Math.cos(a),e.v,Math.sin(a)),n);if(k>bd){bd=k;best=dg}}
 return{face:e.id,dir:best};
}
function miterGo(p,m){vals.miter.dir=m.dir;store.set('kk-vals',vals);select({kind:'face',p,face:m.face,type:'miter'});toast(`${wface(p,m.face).name}を斜め切り（触った面の側が短くなります）`)}
/* 中空部材（角パイプ・パイプ）の端面か判定 */
function isHollowEnd(p,fc){
 const P=parts[p];if(!P||!fc)return false;
 const st=P.res.st,tp=st.s.type;if(!ST[tp]||(!ST[tp].ring&&tp!=='bendpipe'&&tp!=='bendpipeu'))return false;
 if(fc.id==='left'||fc.id==='right')return !st.faces.some(q=>q.id==='slant-'+fc.id);
 return fc.id==='slant-left'||fc.id==='slant-right';
}
function pointInPoly2D(pts,x,y){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const xi=pts[i][0],yi=pts[i][1],xj=pts[j][0],yj=pts[j][1];
  if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/((yj-yi)||1e-12)+xi))inside=!inside;
 }
 return inside;
}
/* 面の枠（隠れていても透かして描く。裏向きは点線＋「（裏）」）。曲面は軸方向の線3本。中空端面は半透明塗りも重ねる */
function faceFrame(p,id,col,c,noLabel){
 const P=parts[p];if(!P||!id)return;const {dir}=basis();
 if(C.isCylId(id)){const cy=P.res.st.cyls.find(q=>q.id===id);if(!cy)return;const Wp=q=>ap(P.xf,q),cb=C.cylBasis(cy);for(const k of [0,.5,1]){const ph=cy.s+cy.sw*k,rv=V.madd([0,0,0],cb.ur,cy.r*Math.sin(ph),cb.vr,cy.r*Math.cos(ph));line(Wp(V.add(cb.p0,rv)),Wp(V.madd(cb.p0,cb.ax,cy.L,rv,1)),col,3)}return}
 const fc=P.faces.find(q=>q.id===id);if(!fc)return;const back=V.dot(fc.n,dir)<0,pts=fc.pts.map(q=>ap(P.xf,q));
 if(isHollowEnd(p,fc))fillP(pts,col==='#3d72c0'?'rgba(61,114,192,.22)':'rgba(221,85,12,.22)');
 ctx.setLineDash(back?[8,5]:[]);poly(pts,col,4);ctx.setLineDash([]);if(noLabel)return;const m=proj(V.mul(pts.reduce((a,q)=>V.add(a,q),[0,0,0]),1/pts.length));label(fc.name+(back?'（裏）':''),m[0],m[1],c,'c');
}
function line(a,b,col,w,dash){const p=proj(a),q=proj(b);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash||[]);ctx.stroke();ctx.setLineDash([])}
function poly(pts,col,w){ctx.beginPath();pts.forEach((p,i)=>{const s=proj(p);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.closePath();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
function arrow(col,a,b,t){const p=proj(a),q=proj(b),d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);if(l<8)return;const u=[d[0]/l,d[1]/l],h=Math.min(9,l*.4);
 ctx.strokeStyle=ctx.fillStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
 ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(q[0]-u[0]*h-u[1]*h*.5,q[1]-u[1]*h+u[0]*h*.5);ctx.lineTo(q[0]-u[0]*h+u[1]*h*.5,q[1]-u[1]*h-u[0]*h*.5);ctx.fill();
 ctx.font='700 13px ui-monospace,Menlo,monospace';ctx.fillText(t,q[0]+u[0]*8-4,q[1]+u[1]*8+4)}
function tag(x,y,parts_,c){ctx.font='700 13px ui-monospace,Menlo,monospace';const ws=parts_.map(p=>ctx.measureText(p[0]).width),w=ws.reduce((a,b)=>a+b,0)+10*(parts_.length-1)+12;
 x=Math.min(W-w-4,Math.max(4,x));y=Math.min(panel.hidden?H-24:Math.max(30,panel.offsetTop-26),Math.max(4,y));ctx.fillStyle=c.card;ctx.strokeStyle=c.acc;ctx.lineWidth=1;rr(x,y,w,22,6);ctx.fill();ctx.stroke();
 let xx=x+6;parts_.forEach((p,i)=>{ctx.fillStyle=p[1];ctx.fillText(p[0],xx,y+15.5);xx+=ws[i]+10})}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function label(txt,x,y,c,align){ctx.font='600 12px ui-monospace,Menlo,monospace';const tw=ctx.measureText(txt).width,x0=Math.max(3,Math.min(W-tw-3,align==='r'?x-tw:align==='c'?x-tw/2:x));ctx.fillStyle=c.stage;ctx.globalAlpha=.85;ctx.fillRect(x0-3,y-9,tw+6,17);ctx.globalAlpha=1;ctx.fillStyle=c.fg;ctx.fillText(txt,x0,y+4);return tw}
function dimLine(p,q,ctr,off,txt,c){
 const d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);if(l<6)return;const m=[(p[0]+q[0])/2,(p[1]+q[1])/2];let nrm=[-d[1]/l,d[0]/l];if(nrm[0]*(m[0]-ctr[0])+nrm[1]*(m[1]-ctr[1])<0)nrm=[-nrm[0],-nrm[1]];
 const P=[p[0]+nrm[0]*off,p[1]+nrm[1]*off],Q=[q[0]+nrm[0]*off,q[1]+nrm[1]*off];
 ctx.strokeStyle=ctx.fillStyle=c.mut;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p[0]+nrm[0]*3,p[1]+nrm[1]*3);ctx.lineTo(P[0]+nrm[0]*4,P[1]+nrm[1]*4);ctx.moveTo(q[0]+nrm[0]*3,q[1]+nrm[1]*3);ctx.lineTo(Q[0]+nrm[0]*4,Q[1]+nrm[1]*4);ctx.moveTo(P[0],P[1]);ctx.lineTo(Q[0],Q[1]);ctx.stroke();
 const u=[d[0]/l,d[1]/l],ah=Math.min(7,l/3);for(const [s,S] of [[1,P],[-1,Q]]){ctx.beginPath();ctx.moveTo(S[0],S[1]);ctx.lineTo(S[0]+u[0]*ah*s-u[1]*2.5,S[1]+u[1]*ah*s+u[0]*2.5);ctx.lineTo(S[0]+u[0]*ah*s+u[1]*2.5,S[1]+u[1]*ah*s-u[0]*2.5);ctx.fill()}
 label(txt,(P[0]+Q[0])/2+nrm[0]*9,(P[1]+Q[1])/2+nrm[1]*9,c,'c');
}
function dims(c,rows){for(const gp of groups()){
 const b=asmBox(gp),lo=b.lo,hi=b.hi,ctr=proj(V.mul(V.add(lo,hi),.5)),B=[lo,hi];
 for(let ax=0;ax<3;ax++){
  const o=[(ax+1)%3,(ax+2)%3];let best=null;
  for(const i of [0,1])for(const j of [0,1]){const a=[0,0,0],bb=[0,0,0];a[ax]=lo[ax];bb[ax]=hi[ax];a[o[0]]=bb[o[0]]=B[i][o[0]];a[o[1]]=bb[o[1]]=B[j][o[1]];
   const p=proj(a),q=proj(bb),m=[(p[0]+q[0])/2,(p[1]+q[1])/2],sc=ax===1?ctr[0]-m[0]:m[1]-ctr[1];if(Math.hypot(q[0]-p[0],q[1]-p[1])<24)continue;if(!best||sc>best.sc)best={p,q,sc}}
  if(best)dimLine(best.p,best.q,ctr,22+rows*15,fmt(hi[ax]-lo[ax]),c);
 }
}}
/* 正面を向いている面は、穴の位置を並列寸法で出す */
function posDims(c,count){
 const {dir}=basis();let maxRows=0;
 parts.forEach((P,pi)=>{
  const fs=model.parts[pi].features;
  for(const fc of P.faces){
   if(V.dot(fc.n,dir)<.97)continue;
   const list=fs.filter((f,i)=>f.face===fc.id&&T[f.type]&&T[f.type].on==='face'&&!P.res.errs[i]);if(!list.length)continue;
   const xs=[...new Set(list.map(f=>+f.x))].filter(x=>x>0).sort((a,b)=>a-b),ys=[...new Set(list.map(f=>+f.y))].filter(y=>y>0).sort((a,b)=>a-b);
   maxRows=Math.max(maxRows,xs.length,ys.length);if(count)continue;
   const ctr=proj(facePt(fc,fc.su/2,fc.sv/2));
   xs.forEach((x,k)=>dimLine(proj(facePt(fc,0,0)),proj(facePt(fc,x,0)),ctr,16+k*15,fmt(x),c));
   ys.forEach((y,k)=>dimLine(proj(facePt(fc,0,0)),proj(facePt(fc,0,y)),ctr,16+k*15,fmt(y),c));
  }
 });
 return maxRows;
}
function callout(f){
 const d=fmt(f.d);
 if(f.type==='hole')return +f.depth>0?`φ${d} 深${fmt(f.depth)}`:`φ${d} キリ`;
 if(f.type==='cbore')return`φ${d}キリ ザグリφ${fmt(f.D)} 深${fmt(f.cd)}`;
 if(f.type==='csink')return`φ${d}キリ 皿φ${fmt(f.D)}`;
 if(f.type==='tap'){const ti=C.tapInfo(+f.m);return`M${fmt(f.m)}${ti.pitch?'×'+fmt(ti.pitch):''} タップ`+(+f.depth>0?` 深${fmt(f.depth)}`:'')}
 if(f.type==='slot')return`長穴 ${fmt(f.w)}×${fmt(f.l)}`+(+f.a?` ${fmt(f.a)}°`:'');
 if(f.type==='rect')return`角穴 ${fmt(f.w)}×${fmt(f.h)}`+(+f.r?` R${fmt(f.r)}`:'')+(+f.depth>0?` 深${fmt(f.depth)}`:'');
 if(f.type==='miter')return +f.ang===45?'45°切断（留め）':`斜め切り ${fmt(f.ang)}°`;
 if(f.type==='rcut')return'R'+fmt(f.r);
 if(f.type==='ccut')return +f.a===+f.b&&+f.a<=10?'C'+fmt(f.a):`角カット ${fmt(f.a)}×${fmt(f.b)}`;
 if(f.type==='notch')return`切り欠き ${fmt(f.w)}×${fmt(f.h)}`;
 if(f.type==='round')return'R'+fmt(f.r);
 if(f.type==='chamfer')return'C'+fmt(f.c);
 return'';
}
const seen=P=>{if(typeof g!=='undefined'&&g)return true;const s=proj(P),h=hitMesh(s[0],s[1]);if(!h)return true;const {o,d}=ray(s[0],s[1]);return h.t>=V.dot(V.sub(P,o),d)-Math.max(.8,4*mmPerPx())};
function notes(c){
 const {dir}=basis(),placed=[],buys=new Map();
 parts.forEach((P,pi)=>{if(!isBuy(pi))return;const sp=C.stockParams(model.parts[pi].stock),t=ST[sp.type].t+' '+ST[sp.type].info(sp);let g=buys.get(t);if(!g)buys.set(t,g=[]);g.push(proj(V.mul(V.add(P.lo,P.hi),.5)))});
 for(const [t,pts] of buys){let b=pts[0];for(const q of pts)if(q[0]-q[1]>b[0]-b[1])b=q;leader(b,[b[0]+22,b[1]-22],(pts.length>1?pts.length+'-':'')+t,c,placed)}
 parts.forEach((P,pi)=>{
  const groups=new Map(),pc=proj(V.mul(V.add(P.lo,P.hi),.5));
  model.parts[pi].features.forEach((f,i)=>{
   if(P.res.errs[i]||!T[f.type])return;
   if(T[f.type].on==='face'){
    if(C.isCylId(f.face)){const w=featW(pi,f);if(!w||V.dot(w.n,dir)<.12||!seen(w.P))return;const key=f.face+'|'+callout(f);let g=groups.get(key);if(!g)groups.set(key,g={f,fc:null,pts:[]});g.pts.push(w.P);return}
    const fc=P.faces.find(x=>x.id===f.face);if(!fc||V.dot(fc.n,dir)<.12)return;
    const key=f.face+'|'+callout(f);let g=groups.get(key);if(!g)groups.set(key,g={f,fc,pts:[]});if(T[f.type].corner)g.pts.push(...(C.cornerGeo(P.res.st,f)||[]).map(q=>ap(P.xf,q.M||q.P)));else g.pts.push(T[f.type].nopos?facePt(fc,fc.su/2,fc.sv/2):facePt(fc,+f.x,+f.y));
   }else{
    const e=P.edges.find(x=>x.id===f.edge);if(!e)return;
    const M3=V.mul(V.add(e.a,e.b),.5);if(!seen(M3))return;const m=proj(M3);let d=[m[0]-pc[0],m[1]-pc[1]];const l=Math.hypot(...d)||1;d=[d[0]/l,d[1]/l];
    leader(m,[m[0]+d[0]*26,m[1]+d[1]*26],callout(f),c,placed);
   }
  });
  for(const g of groups.values()){
   let best=null;for(const p of g.pts){if(!seen(p))continue;const s=proj(p);if(!best||s[0]-s[1]>best[0]-best[1])best=s}
   if(!best)continue;
   const r=(g.f.type==='miter'?0:g.f.type==='rect'?Math.min(+g.f.w,+g.f.h):Math.max(+g.f.d||0,+g.f.D||0,+g.f.w||0,+g.f.m||0))/2/mmPerPx(),st=[best[0]+r*.7,best[1]-r*.7];
   leader(st,[st[0]+20,st[1]-20],(g.pts.length>1?g.pts.length+'-':'')+callout(g.f),c,placed);
  }
 });
}
function leader(s,e,txt,c,placed){
 ctx.font='600 12px ui-monospace,Menlo,monospace';const tw=ctx.measureText(txt).width;let left=e[0]<s[0];
 if(!left&&e[0]+tw+14>W-54)left=true;if(left&&e[0]-tw-14<4)left=false;
 let y=e[1];for(let k=0;k<6;k++){if(placed.some(b=>Math.abs(b[1]-y)<16&&Math.abs(b[0]-e[0])<tw+60))y-=17;else break}
 const ex=e[0],ey=Math.max(14,Math.min(H-10,y)),sx=left?ex-tw-8:ex+tw+8;
 ctx.strokeStyle=c.fg;ctx.fillStyle=c.fg;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(s[0],s[1]);ctx.lineTo(ex,ey);ctx.lineTo(sx,ey);ctx.stroke();
 ctx.beginPath();ctx.arc(s[0],s[1],2,0,7);ctx.fill();
 ctx.fillStyle=c.stage;ctx.globalAlpha=.85;ctx.fillRect(Math.min(ex,sx)+1,ey-16,tw+6,14);ctx.globalAlpha=1;ctx.fillStyle=c.fg;ctx.fillText(txt,Math.min(ex,sx)+4,ey-4);
 placed.push([ex,ey]);
}

