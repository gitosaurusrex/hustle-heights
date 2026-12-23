/* Hustle Heights shop scenes.
   Each location gets a small three.js interior in the town's toy style, with a blocky clerk who says
   a dry, context-picked line when you walk in and after you act. */
import { WEEK, CLOTHES, DEGREES } from './constants.js';

let T = globalThis.THREE || null;
const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let hoursFn = () => WEEK;
// town time: a week starts at 8:00 and its 60 hours run out around midnight, as the town's sun sets
const townTime = () => 8 + (WEEK - hoursFn()) * 16 / WEEK;
const shopPrice = (G, n, k) => (G && typeof G.price === 'function'
  ? G.price(n, k)
  : Math.round(n * (G ? G.eco : 1) * (G && typeof G.newsMul === 'function' ? G.newsMul(k) : 1)));
const shopMul = (G, k) => (G ? G.eco : 1) * (G && typeof G.newsMul === 'function' ? G.newsMul(k) : 1);
const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .82 }, o || {}));
function add(g, geo, mat, x, y, z) { const m = new T.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
const bx = (g, w, h, d, c, x, y, z) => add(g, new T.BoxGeometry(w, h, d), c, x, y, z);
const cy = (g, rt, rb, h, c, x, y, z, seg) => add(g, new T.CylinderGeometry(rt, rb, h, seg || 18), c, x, y, z);
const sp = (g, r, c, x, y, z) => add(g, new T.SphereGeometry(r, 20, 14), c, x, y, z);
const texs = [];
function tex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.userData = { c, draw }; texs.push(t); return t; }
function redrawTexs() { for (const t of texs) { const { c, draw } = t.userData; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); t.needsUpdate = true; } }
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
const F='"Baloo 2", Nunito, sans-serif',HAND='Caveat, "Comic Sans MS", cursive';
function plane(g,w,h,t,x,y,z,o){const m=add(g,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial(Object.assign({map:t,roughness:.6},o||{})),x,y,z);m.castShadow=false;return m;}
// a folded paper tent card: printed words plus a handwritten addition
function tent(g,w,h,printed,hand,x,y,z,ry,size){
  const t=tex(320,200,(c,W,H)=>{c.fillStyle='#fbfaf5';c.fillRect(0,0,W,H);c.strokeStyle='#d9d4c4';c.lineWidth=3;c.strokeRect(2,2,W-4,H-4);
    c.fillStyle='#1c1f33';c.textAlign='center';c.textBaseline='middle';let fs=size||84;c.font=`800 ${fs}px Nunito, Arial, sans-serif`;while(c.measureText(printed).width>W*.88&&fs>12){fs-=2;c.font=`800 ${fs}px Nunito, Arial, sans-serif`;}c.fillText(printed,W/2,H*.36);
    const hl=String(hand).split('\n'),hs=hl.length>1?38:46;c.save();c.translate(W/2+8,H*(hl.length>1?.66:.76));c.rotate(-.06);c.fillStyle='#2a4bb5';hl.forEach((ln,i)=>{let f2=hs;c.font=`600 ${f2}px ${HAND}`;while(c.measureText(ln).width>W*.9&&f2>14){f2-=2;c.font=`600 ${f2}px ${HAND}`;}c.fillText(ln,0,i*40);});c.restore();});
  const p=new T.Group();p.position.set(x,y,z);p.rotation.y=ry||0;g.add(p);
  const paper=new T.MeshStandardMaterial({color:'#fbfaf5',roughness:.9,side:T.DoubleSide});
  const a=.38,len=h/Math.cos(a);
  const f=add(p,new T.PlaneGeometry(w,len),new T.MeshStandardMaterial({map:t,roughness:.9}),0,h/2,Math.sin(a)*len/2);f.rotation.x=-a;
  const b=add(p,new T.PlaneGeometry(w,len),paper,0,h/2,-Math.sin(a)*len/2);b.rotation.x=a;b.rotation.y=Math.PI;
  return p;
}

/* expressions: lid opening, inner-corner tilt, brows [lift, angle], idle mouth, head tilt (negative = chin up) */
const EX={
  unimpressed:{open:.3,tilt:0,bL:[0,-.02],bR:[.025,.1],mouth:'flat',hx:.02},
  ironic:{open:.95,tilt:0,bL:[.06,.03],bR:[.06,-.03],mouth:'grin',hx:-.04},
  dry:{open:.5,tilt:0,bL:[.01,.02],bR:[.01,-.02],mouth:'flat',hx:0},
  weary:{open:.2,tilt:-.08,bL:[.01,.15],bR:[.01,-.15],mouth:'flat',hx:.07},
  annoyed:{open:.48,tilt:.14,bL:[-.012,-.14],bR:[-.012,.14],mouth:'frown',hx:0},
  disdain:{open:.36,tilt:0,bL:[-.01,-.05],bR:[.05,.2],mouth:'smirk',hx:-.12},
  pleased:{open:.62,tilt:0,bL:[.03,.06],bR:[.03,-.06],mouth:'smile',hx:-.03}
};
function makeNPC(parent,o){
  const R=new T.Group();R.position.set(o.x||0,0,o.z||-.75);parent.add(R);
  const skinM=M(o.skin||'#efbd96',{roughness:.4}),lidM=M(o.lid||'#e3a57c',{roughness:.7,side:T.DoubleSide}),shirtM=M(o.shirt,{roughness:.35}),ink=M('#1c1f33',{roughness:.4});
  for(const s of [-1,1])bx(R,.36,.82,.44,o.legs||'#2b3350',s*.2,.41,0);
  bx(R,.82,.16,.48,o.legs||'#2b3350',0,.9,0);
  const tg=new T.BoxGeometry(.84,.78,.46),pa=tg.attributes.position;for(let k=0;k<pa.count;k++)if(pa.getY(k)>0)pa.setX(k,pa.getX(k)*.74);tg.computeVertexNormals();add(R,tg,shirtM,0,1.37,0);
  const arms=[];for(const s of [-1,1]){const a=new T.Group();a.position.set(s*.4,1.68,0);R.add(a);cy(a,.11,.12,.3,shirtM,s*.02,-.15,0,10);cy(a,.1,.1,.3,o.sleeve?shirtM:skinM,s*.03,-.42,0,10);sp(a,.13,skinM,s*.04,-.62,0);arms.push(a);}
  cy(R,.11,.11,.1,skinM,0,1.81,0,12);
  const head=new T.Group();head.position.set(0,2.09,0);R.add(head);
  cy(head,.29,.29,.46,skinM,0,0,0,28);
  const eyes=new T.Group();eyes.position.set(0,o.eyeY||0,.27);head.add(eyes);const lids=[];
  for(const s of [-1,1]){
    const e=add(eyes,new T.SphereGeometry(.072,18,12),M('#ffffff',{roughness:.3}),s*.105,0,0);e.scale.z=.45;
    add(eyes,new T.CircleGeometry(.034,16),ink,s*.105,-.016,.0335).castShadow=false;
    const lp=new T.Group();lp.position.set(s*.105,.004,0);eyes.add(lp);lp.userData.s=s;
    const l=add(lp,new T.SphereGeometry(.077,18,8,0,Math.PI*2,0,Math.PI/2),lidM,0,0,0);l.scale.z=.56;lp.userData.cap=l;
    bx(lp,.158,.016,.012,ink,0,0,.04).castShadow=false;lids.push(lp);
  }
  const by=o.browY||.1,brows=[-1,1].map(s=>{const b=bx(head,.14,.032,.03,o.brow||'#5e2a1d',s*.105,by,.285);b.castShadow=false;return b;});
  const mg=new T.Group();mg.position.set(.01,o.mouthY||-.125,.296);head.add(mg);
  const dark=M('#7a1f1a',{roughness:.5}),shapes={};
  const sh=(n,f)=>{const g=new T.Group();mg.add(g);f(g);g.visible=false;g.traverse(m=>m.castShadow=false);shapes[n]=g;};
  sh('flat',g=>bx(g,.14,.022,.02,ink,0,0,0));
  sh('smile',g=>{add(g,new T.CircleGeometry(.075,20,Math.PI,Math.PI),ink,0,.025,0);});
  sh('grin',g=>{add(g,new T.CircleGeometry(.11,24,Math.PI,Math.PI),ink,0,.04,0);});
  sh('frown',g=>{add(g,new T.TorusGeometry(.065,.017,6,14,Math.PI),ink,0,-.035,0);});
  sh('smirk',g=>{bx(g,.1,.02,.02,ink,-.02,0,0);const c=bx(g,.055,.02,.02,ink,.048,.012,0);c.rotation.z=.5;});
  const talk=bx(mg,.15,.034,.03,dark,0,0,0);talk.castShadow=false;talk.visible=false;
  const cur=Object.assign({},EX.dry,{bL:[...EX.dry.bL],bR:[...EX.dry.bR]});let target=EX.dry,blinkAt=2+Math.random()*2;
  const npc={R,head,arms,eyes,brows,setExpr(n){target=EX[n]||EX.dry;},
    update(dt,t,talking){
      const k=1-Math.exp(-dt*9);
      for(const p of ['open','tilt','hx'])cur[p]+=(target[p]-cur[p])*k;
      for(const p of ['bL','bR'])for(let i=0;i<2;i++)cur[p][i]+=(target[p][i]-cur[p][i])*k;
      lids.forEach(l=>{l.position.y=.004+(cur.open-.5)*.075;l.rotation.x=.15-.3*cur.open;l.rotation.z=l.userData.s*cur.tilt;l.userData.cap.scale.y=Math.max(1,(.084-l.position.y)/.077);});
      const bl=o.browLift||1;brows[0].position.y=by+cur.bL[0]*bl;brows[0].rotation.z=cur.bL[1];brows[1].position.y=by+cur.bR[0]*bl;brows[1].rotation.z=cur.bR[1];
      head.rotation.x=cur.hx+(o.hx||0);
      blinkAt-=dt;let s=1;if(blinkAt<0){s=Math.max(.08,Math.abs(blinkAt+.07)/.07);if(blinkAt<-.14){blinkAt=2.4+Math.random()*3;s=1;}}eyes.scale.y=s;
      for(const n in shapes)shapes[n].visible=!talking&&n===target.mouth;
      talk.visible=talking;if(talking)talk.scale.y=1+2.6*Math.abs(Math.sin(t*16));
    }};
  return npc;
}

function lights(sc,o){
  sc.add(new T.HemisphereLight(o.sky||0xfff4e0,o.ground||0x8a5a40,o.hemi||.6));
  const key=new T.DirectionalLight(0xfff0d0,.85);key.position.set(2.5,6,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-2,near:1,far:20});key.shadow.bias=-.0008;sc.add(key);
  const fill=new T.DirectionalLight(0xbfe3ff,.25);fill.position.set(-4,3,4);sc.add(fill);
}

/* ---------- Sizzle Shack ---------- */
function buildDiner(sc){
  sc.background=new T.Color('#fdf1da');lights(sc,{});
  const room=new T.Group();sc.add(room);const tick=[];
  const tiles=tex(256,256,(x,W)=>{x.fillStyle='#fdf1da';x.fillRect(0,0,W,W);x.fillStyle='#e9d4ac';for(let r=0;r<4;r++){x.fillRect(0,r*64,W,4);const off=r%2?64:0;for(let c=-1;c<3;c++)x.fillRect(off+c*128,r*64,4,64);}x.fillStyle='rgba(255,255,255,.5)';for(let r=0;r<4;r++)for(let c=0;c<2;c++)x.fillRect((r%2?64:0)+c*128+10,r*64+12,50,8);},[10,6]);
  add(room,new T.PlaneGeometry(14,8),new T.MeshStandardMaterial({map:tiles,roughness:.7}),0,3,-2.3).castShadow=false;
  const floorT=tex(128,128,(x,W)=>{x.fillStyle='#fff';x.fillRect(0,0,W,W);x.fillStyle='#e8452c';x.fillRect(0,0,64,64);x.fillRect(64,64,64,64);},[14,10]);
  add(room,new T.PlaneGeometry(14,10),new T.MeshStandardMaterial({map:floorT,roughness:.5}),0,0,0).rotation.x=-Math.PI/2;
  bx(room,14,.16,.06,'#ff5b3a',0,2.4,-2.26);bx(room,14,.5,.5,'#1c1f33',0,4.4,-2.1);
  // menu board
  const menuT=tex(1024,400,(x,W,H)=>{
    x.fillStyle='#22263d';x.fillRect(0,0,W,H);x.strokeStyle='#3a3f5c';x.lineWidth=6;rr(x,16,16,W-32,H-32,18);x.stroke();
    x.textAlign='center';x.textBaseline='middle';x.font=`800 104px ${F}`;x.shadowColor='#ffb347';x.shadowBlur=30;x.fillStyle='#ffd86b';x.fillText('SIZZLE SHACK',W/2,104);x.shadowBlur=0;
    const item=(cx,draw,a,b,small)=>{draw(cx);x.textAlign='left';x.fillStyle='#fff';x.font='800 34px Nunito, sans-serif';x.fillText(a,cx+72,250);x.fillStyle=small?'#c4c9d8':'#ffd86b';x.font=small?'700 28px Nunito, sans-serif':`800 50px ${F}`;x.fillText(b,cx+72,302);};
    item(50,cx=>{x.fillStyle='#e0a052';x.beginPath();x.ellipse(cx+28,245,30,18,0,Math.PI,0);x.fill();x.fillStyle='#6b3a24';x.fillRect(cx-2,250,60,12);x.fillStyle='#3f9b4f';x.fillRect(cx-4,262,64,7);x.fillStyle='#e0a052';rr(x,cx-2,269,60,16,8);x.fill();},'COMBO','$14');
    item(360,cx=>{x.strokeStyle='#ffc63d';x.lineWidth=9;x.lineCap='round';for(let k=0;k<4;k++){x.beginPath();x.moveTo(cx+10+k*13,250);x.lineTo(cx+6+k*14,222);x.stroke();}x.fillStyle='#e8452c';x.beginPath();x.moveTo(cx,246);x.lineTo(cx+60,246);x.lineTo(cx+52,300);x.lineTo(cx+8,300);x.fill();},'SIZZLE FEAST','$28');
    item(700,cx=>{x.fillStyle='#fff';x.beginPath();x.arc(cx+30,262,30,0,Math.PI);x.fill();[['#3f9b4f',14],['#5cb85c',30],['#e8452c',46]].forEach(([c,o])=>{x.fillStyle=c;x.beginPath();x.arc(cx+o,256,11,0,7);x.fill();});},'SALAD','ask nicely',true);
  });
  bx(room,3.1,1.21,.1,'#1c1f33',0,3.12,-2.24);
  const menuMat=new T.MeshStandardMaterial({map:menuT,emissive:'#ffffff',emissiveMap:menuT,emissiveIntensity:.55,roughness:.5});
  add(room,new T.PlaneGeometry(3,1.17),menuMat,0,3.12,-2.18).castShadow=false;
  tick.push((dt,t,calm)=>{menuMat.emissiveIntensity=calm?.55:(Math.sin(t*13)>.97?.25:.55);});
  // clock
  const clockT=tex(256,256,(x)=>{x.fillStyle='#fff';x.beginPath();x.arc(128,128,124,0,7);x.fill();x.strokeStyle='#1c1f33';x.lineWidth=14;x.beginPath();x.arc(128,128,116,0,7);x.stroke();x.strokeStyle='#ff5b3a';x.lineWidth=6;x.beginPath();x.arc(128,128,96,0,7);x.stroke();x.strokeStyle='#1c1f33';x.lineCap='round';x.lineWidth=10;for(let k=0;k<12;k++){const a=k*Math.PI/6;x.beginPath();x.moveTo(128+Math.sin(a)*82,128-Math.cos(a)*82);x.lineTo(128+Math.sin(a)*96,128-Math.cos(a)*96);x.stroke();}});
  cy(room,.42,.42,.08,'#1c1f33',-2.35,3.0,-2.24,32).rotation.x=Math.PI/2;
  add(room,new T.CircleGeometry(.4,40),new T.MeshStandardMaterial({map:clockT,roughness:.5}),-2.35,3.0,-2.19).castShadow=false;
  const hand=(len,w,c,z)=>{const g=new T.Group();g.position.set(-2.35,3.0,z);room.add(g);bx(g,w,len,.012,c,0,len/2-.03,0).castShadow=false;return g;};
  const hh=hand(.2,.045,'#1c1f33',-2.175),mh=hand(.3,.032,'#1c1f33',-2.17),sec=hand(.36,.016,'#e8452c',-2.165);sp(room,.035,'#1c1f33',-2.35,3.0,-2.16);
  let shown=townTime();
  tick.push((dt,t,calm)=>{const goal=townTime();shown+=calm?goal-shown:(goal-shown)*(1-Math.exp(-dt*2.5));hh.rotation.z=-(shown%12)/12*Math.PI*2;mh.rotation.z=-(shown%1)*Math.PI*2;sec.rotation.z=-Math.floor(t)%60*Math.PI/30;});
  // employee of the month, to the right of the menu
  const eotmT=tex(256,320,(x,W,H)=>{x.fillStyle='#e0a800';x.fillRect(0,0,W,H);x.fillStyle='#9fe0da';x.fillRect(24,24,208,200);x.fillStyle='#11a39a';x.beginPath();x.ellipse(128,236,80,60,0,Math.PI,0);x.fill();x.fillStyle='#7a3b2a';x.beginPath();x.arc(170,86,22,0,7);x.fill();x.fillStyle='#efbd96';rr(x,88,90,80,86,30);x.fill();x.fillStyle='#ff5b3a';x.fillRect(82,84,92,16);x.fillStyle='#1c1f33';x.fillRect(106,128,16,5);x.fillRect(136,128,16,5);x.fillRect(116,152,26,5);x.fillStyle='#e0a800';x.fillRect(0,224,W,H-224);x.fillStyle='#1c1f33';x.textAlign='center';x.font='800 26px Nunito, sans-serif';x.fillText('EMPLOYEE OF',128,262);x.fillText('THE MONTH 2011',128,294);});
  bx(room,.66,.82,.05,'#a37a00',2.05,3.05,-2.25);plane(room,.6,.75,eotmT,2.05,3.05,-2.22);
  // pendant lamps
  for(const lx of [-1.55,1.55]){
    cy(room,.012,.012,1.2,'#1c1f33',lx,4.0,-1.0,6);
    add(room,new T.CylinderGeometry(.14,.34,.3,24,1,true),M('#ff5b3a',{side:T.DoubleSide}),lx,3.3,-1.0).castShadow=false;
    sp(room,.1,new T.MeshStandardMaterial({color:'#fff3c4',emissive:'#ffd98a',emissiveIntensity:1.2}),lx,3.16,-1.0).castShadow=false;
    const pl=new T.PointLight('#ffcf80',.5,4.5,2);pl.position.set(lx,3.05,-1.0);sc.add(pl);
  }
  // back counter, soda fountain, kitchen window with fryer
  const steel=M('#cfd5de',{roughness:.3,metalness:.55});
  bx(room,14,1.0,.7,M('#c4c9d8',{roughness:.5,metalness:.2}),0,.5,-1.95);bx(room,14,.05,.74,steel,0,1.02,-1.95);
  const sf=new T.Group();sf.position.set(-2.35,1.05,-1.95);room.add(sf);
  bx(sf,1.0,.95,.5,steel,0,.48,0);bx(sf,.9,.36,.04,'#2c3150',0,.72,.26);
  ['#e8452c','#ffc63d','#11a39a'].forEach((c,k)=>{bx(sf,.24,.26,.03,M(c,{emissive:c,emissiveIntensity:.25}),-.29+k*.29,.72,.29);bx(sf,.08,.12,.08,'#6f7882',-.29+k*.29,.46,.29);});
  bx(sf,.9,.06,.2,'#6f7882',0,.1,.3);
  const drip=sp(sf,.018,new T.MeshStandardMaterial({color:'#c98a00',emissive:'#c98a00',emissiveIntensity:.3}),0,.38,.3);drip.castShadow=false;
  tick.push((dt,t,calm)=>{drip.position.y=.38-((t*.5)%1)*.28;drip.visible=!calm;});
  const kw=new T.Group();kw.position.set(2.45,1.05,-2.27);room.add(kw);
  const kT=tex(128,128,(x,W)=>{x.fillStyle='#3f4566';x.fillRect(0,0,W,W);x.fillStyle='#343954';x.fillRect(0,0,W,4);x.fillRect(0,64,W,4);x.fillRect(0,0,4,W);x.fillRect(64,0,4,W);},[5,3]);
  plane(kw,1.7,1.25,kT,0,.66,.02,{roughness:.9});
  bx(kw,1.86,.08,.12,steel,0,1.32,.04);bx(kw,.08,1.3,.12,steel,-.89,.66,.04);bx(kw,.08,1.3,.12,steel,.89,.66,.04);
  const fry=new T.Group();fry.position.set(.15,0,.5);kw.add(fry);bx(fry,.9,.42,.42,steel,0,.21,0);
  add(fry,new T.PlaneGeometry(.78,.32),new T.MeshStandardMaterial({color:'#ffcc4d',emissive:'#f2a400',emissiveIntensity:.45,roughness:.2}),0,.425,0).rotation.x=-Math.PI/2;
  for(const s of [-1,1]){const bk=new T.Group();bk.position.set(s*.2,.47,0);fry.add(bk);bx(bk,.3,.12,.26,M('#9aa3b0',{wireframe:true}),0,0,0);cy(bk,.012,.012,.42,'#1c1f33',s*.1,.16,-.18,6).rotation.x=.9;}
  const heat=new T.PointLight('#ff8a3d',.8,2.2,2);heat.position.set(-.5,1.15,.5);kw.add(heat);bx(kw,.5,.1,.3,'#2c3150',-.5,1.2,.4);
  const fr=new T.Group();fr.position.set(-.5,0,.55);kw.add(fr);cy(fr,.11,.08,.22,'#e8452c',0,.11,0,14);
  for(let k=0;k<9;k++){const f=bx(fr,.022,.2,.022,'#ffc63d',(k%3-1)*.05,.27,(Math.floor(k/3)-1)*.04);f.rotation.z=(k%3-1)*.18;}
  bx(kw,1.6,.025,.04,steel,0,1.2,.1);
  ['#fff','#fff6dc','#fff'].forEach((c,k)=>{const tk=plane(kw,.16,.24,tex(64,96,(x,W,H)=>{x.fillStyle=c;x.fillRect(0,0,W,H);x.fillStyle='#9aa0b8';for(let r=0;r<4;r++)x.fillRect(8,14+r*18,W-16-((r*13)%20),5);}),.45+k*.2,1.07,.13);tk.rotation.z=(k-1)*.07;});
  const steamMat=new T.SpriteMaterial({map:tex(64,64,(x)=>{const gr=x.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);}),transparent:true,depthWrite:false});
  const puffs=[];for(let k=0;k<10;k++){const s=new T.Sprite(k===0?steamMat:steamMat.clone());s.userData.t=k/10;kw.add(s);puffs.push(s);}
  tick.push((dt,t,calm)=>puffs.forEach((p,i)=>{p.userData.t=(p.userData.t+dt*.35)%1;const u=p.userData.t;p.position.set(.15+Math.sin(u*7+i)*.12,1.0+u*.9,.55);const s=.18+u*.35;p.scale.set(s,s,s);p.material.opacity=calm?0:Math.sin(u*Math.PI)*.55;}));
  // front counter
  const ctr=new T.Group();ctr.position.set(0,0,.25);room.add(ctr);
  const frontT=tex(512,256,(x,W,H)=>{const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#f25a3d');gr.addColorStop(1,'#b8321e');x.fillStyle=gr;x.fillRect(0,0,W,H);x.fillStyle='#9c2a18';for(let k=1;k<4;k++)x.fillRect(k*128-3,0,6,H);x.fillStyle='#fff';x.fillRect(0,46,W,30);x.fillStyle='#ff5b3a';for(let k=0;k<20;k++)x.fillRect(6+k*26,51,18,20);x.fillStyle='#ffc63d';x.fillRect(0,76,W,8);},[3,1]);
  bx(ctr,8.4,1.12,.7,new T.MeshStandardMaterial({map:frontT,roughness:.55}),0,.56,0);
  bx(ctr,8.5,.07,.8,M('#e2e6ec',{roughness:.25,metalness:.6}),0,1.155,0);
  const badgeT=tex(256,256,(x)=>{x.fillStyle='#ffc63d';x.beginPath();x.arc(128,128,120,0,7);x.fill();x.strokeStyle='#1c1f33';x.lineWidth=12;x.beginPath();x.arc(128,128,112,0,7);x.stroke();x.fillStyle='#1c1f33';x.textAlign='center';x.textBaseline='middle';x.font=`800 170px ${F}`;x.fillText('S',128,140);});
  add(ctr,new T.CircleGeometry(.26,40),new T.MeshStandardMaterial({map:badgeT,roughness:.5}),-1.4,.45,.352).castShadow=false;
  const TOP=1.19;
  // register: keypad slopes toward Rhonda, readout faces the customer
  const reg=new T.Group();reg.position.set(-1.5,TOP,0);ctr.add(reg);
  bx(reg,.7,.16,.45,'#2c3150',0,.08,0);bx(reg,.6,.05,.36,'#22263d',0,.18,.02);
  const kp=new T.Group();kp.position.set(0,.26,-.1);kp.rotation.x=-.7;reg.add(kp);
  bx(kp,.62,.05,.34,'#2c3150',0,0,0);const keyM=M('#c4c9d8');
  for(let r=0;r<3;r++)for(let c=0;c<4;c++)bx(kp,.11,.035,.07,c===3&&r===2?M('#ff5b3a'):keyM,-.22+c*.145,.04,-.1+r*.1);
  const scrT=tex(256,96,(x,W,H)=>{x.fillStyle='#7ce0a4';x.fillRect(0,0,W,H);x.fillStyle='#0f4d2a';x.textAlign='center';x.textBaseline='middle';x.font='800 60px Nunito, sans-serif';x.fillText('$14.00',W/2,H/2+4);});
  bx(reg,.08,.2,.08,'#2c3150',0,.28,.14);
  const scr=new T.Group();scr.position.set(0,.43,.15);reg.add(scr);scr.rotation.x=-.15;bx(scr,.44,.2,.06,'#2c3150',0,0,0);
  add(scr,new T.PlaneGeometry(.38,.14),new T.MeshStandardMaterial({map:scrT,emissive:'#ffffff',emissiveMap:scrT,emissiveIntensity:.4}),0,0,.031).castShadow=false;
  // napkins and sauces
  bx(ctr,.24,.26,.18,steel,-.92,TOP+.13,.05);bx(ctr,.12,.08,.02,'#ffffff',-.92,TOP+.29,.05);
  [['#e8452c',-.7],['#ffc63d',-.57]].forEach(([c,xx])=>{cy(ctr,.055,.06,.26,c,xx,TOP+.13,.08,14);cy(ctr,.012,.05,.1,c,xx,TOP+.31,.08,10);});
  // tip jar with a folded paper sign in front of it
  const jar=new T.Group();jar.position.set(1.6,TOP,-.08);ctr.add(jar);
  add(jar,new T.CylinderGeometry(.15,.15,.34,24,1,true),new T.MeshStandardMaterial({color:'#d8f1ff',transparent:true,opacity:.35,roughness:.05,side:T.DoubleSide}),0,.17,0).castShadow=false;
  cy(jar,.16,.16,.03,'#c4c9d8',0,.35,0,24);
  for(let k=0;k<5;k++)cy(jar,.05,.05,.015,M('#ffc63d',{metalness:.5,roughness:.3}),Math.sin(k*2.1)*.06,.02+k*.016,Math.cos(k*2.1)*.06,14);
  tent(ctr,.34,.2,'TIPS','for my therapy',1.55,TOP,.24,-.18);
  // Rhonda
  const npc=makeNPC(room,{x:.1,shirt:'#11a39a',browLift:.35});
  const R=npc.R,head=npc.head,hairM=M('#7a3b2a',{roughness:.5});
  const ag=new T.BoxGeometry(.6,.52,.02),pb=ag.attributes.position;for(let k=0;k<pb.count;k++)if(pb.getY(k)>0)pb.setX(k,pb.getX(k)*.8);ag.computeVertexNormals();add(R,ag,M('#ffffff',{roughness:.6}),0,1.25,.235);
  for(const s of [-1,1])bx(R,.05,.32,.02,'#ffffff',s*.2,1.62,.232).rotation.z=-s*.25;
  const tagT=tex(256,96,(x,W,H)=>{x.fillStyle='#ffc63d';rr(x,0,0,W,H,14);x.fill();x.fillStyle='#1c1f33';x.textAlign='center';x.textBaseline='middle';x.font=`800 50px ${F}`;x.fillText('RHONDA',W/2,40);x.font='800 20px Nunito, sans-serif';x.fillText('14 YEARS · ASK ME NOTHING',W/2,78);});
  plane(R,.36,.135,tagT,0,1.36,.248,{transparent:true});
  const stain=add(R,new T.CircleGeometry(.05,16),new T.MeshBasicMaterial({color:'#e0a052',transparent:true,opacity:.45}),.14,1.12,.248);stain.scale.x=1.5;stain.castShadow=false;
  npc.arms[0].rotation.z=-.12;
  const armR=npc.arms[1];armR.rotation.set(-1.05,0,.18);
  const spat=new T.Group();spat.position.set(.04,-.64,0);armR.add(spat);spat.rotation.set(1.05,0,-1.1);
  cy(spat,.022,.022,.42,'#1c1f33',0,.2,0,8);bx(spat,.2,.16,.012,M('#e2e6ec',{metalness:.7,roughness:.25}),0,.46,0);
  head.rotation.y=-.04;
  add(head,new T.SphereGeometry(.31,24,12,0,Math.PI*2,0,Math.PI/2),hairM,0,.12,-.01).scale.y=.72;
  bx(head,.62,.3,.1,hairM,0,.02,-.24);sp(head,.17,hairM,.02,.4,-.2);
  const pencil=new T.Group();pencil.position.set(.02,.42,-.2);pencil.rotation.set(.3,0,-1.0);head.add(pencil);
  cy(pencil,.025,.025,.55,'#ffc63d',0,0,0,8);cy(pencil,0,.025,.07,'#f3c7a1',0,.31,0,8);cy(pencil,.026,.026,.05,'#ff9a8a',0,-.3,0,8);
  add(head,new T.CylinderGeometry(.305,.305,.1,28,1,true),M('#ff5b3a',{side:T.DoubleSide,roughness:.35}),0,.17,0);
  const brim=add(head,new T.CylinderGeometry(.33,.33,.025,28,1,false,-Math.PI/2,Math.PI),M('#ff5b3a',{roughness:.35}),0,.125,.02);brim.scale.z=1.55;brim.rotation.x=.12;
  sp(head,.045,M('#ffc63d'),0,.17,.3);
  for(const s of [-1,1])add(head,new T.TorusGeometry(.045,.01,8,18),M('#e0a800',{metalness:.6,roughness:.3}),s*.3,-.13,0).rotation.y=Math.PI/2;
  return {npc,tick,cam:{pos:[.1,2.05,5.0],look:[.1,1.97,-.7],fov:27}};
}

/* ---------- Granite Trust Bank ---------- */
function buildBank(sc){
  sc.background=new T.Color('#e9e6df');lights(sc,{sky:0xf2f6ff,ground:0x6b5a48,hemi:.62});
  const room=new T.Group();sc.add(room);const tick=[];
  const marble=tex(512,512,(x,W)=>{x.fillStyle='#ece9e2';x.fillRect(0,0,W,W);let s=7;const r=()=>(s=(s*9301+49297)%233280)/233280;for(let k=0;k<16;k++){x.strokeStyle=`rgba(120,118,128,${.12+r()*.18})`;x.lineWidth=1+r()*2.5;x.beginPath();let px=r()*W,py=0;x.moveTo(px,py);for(let j=0;j<6;j++){px+=(r()-.5)*160;py+=W/6;x.lineTo(px,py);}x.stroke();}x.strokeStyle='rgba(0,0,0,.08)';x.lineWidth=3;x.strokeRect(0,0,W,W);},[6,3]);
  add(room,new T.PlaneGeometry(14,8),new T.MeshStandardMaterial({map:marble,roughness:.35}),0,3,-2.3).castShadow=false;
  const woodT=tex(256,128,(x,W,H)=>{x.fillStyle='#6b4a2f';x.fillRect(0,0,W,H);x.strokeStyle='#4f351f';x.lineWidth=6;x.strokeRect(14,14,W/2-24,H-28);x.strokeRect(W/2+10,14,W/2-24,H-28);x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=2;for(let k=0;k<12;k++){x.beginPath();x.moveTo(0,k*11);x.lineTo(W,k*11+4);x.stroke();}},[8,1]);
  bx(room,14,1.3,.08,new T.MeshStandardMaterial({map:woodT,roughness:.6}),0,.65,-2.26);bx(room,14,.08,.14,'#4f351f',0,1.32,-2.24);
  add(room,new T.PlaneGeometry(14,10),M('#3a4a5c',{roughness:.4}),0,0,0).rotation.x=-Math.PI/2;
  // sign board
  const signT=tex(1024,220,(x,W,H)=>{x.fillStyle='#1f4d3a';x.fillRect(0,0,W,H);x.strokeStyle='#c9a24a';x.lineWidth=8;x.strokeRect(14,14,W-28,H-28);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#e8c766';x.font=`800 96px ${F}`;x.fillText('GRANITE TRUST',W/2,92);x.font='800 30px Nunito, sans-serif';x.fillStyle='#cfe6d8';x.fillText('SAVINGS  ·  LOANS  ·  QUIET JUDGMENT',W/2,166);});
  bx(room,3.1,.68,.1,'#1c1f33',0,3.3,-2.24);add(room,new T.PlaneGeometry(3,.64),new T.MeshStandardMaterial({map:signT,roughness:.5,metalness:.1}),0,3.3,-2.18).castShadow=false;
  // columns
  for(const cx of [-2.75,2.95]){cy(room,.24,.26,3.6,'#f4f1ea',cx,1.8,-2.0,24);bx(room,.7,.18,.7,'#e2ded4',cx,.09,-2.0);bx(room,.7,.18,.7,'#e2ded4',cx,3.6,-2.0);}
  // portrait of the founder
  const portT=tex(256,320,(x,W,H)=>{x.fillStyle='#2f3b33';x.fillRect(0,0,W,H);const g=x.createRadialGradient(128,140,10,128,140,150);g.addColorStop(0,'#5d6b58');g.addColorStop(1,'#2f3b33');x.fillStyle=g;x.fillRect(0,0,W,H);
    x.fillStyle='#1c1f33';x.beginPath();x.ellipse(128,300,100,70,0,Math.PI,0);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(108,236);x.lineTo(148,236);x.lineTo(128,280);x.fill();
    x.fillStyle='#e9b48a';rr(x,78,96,100,120,30);x.fill();x.fillStyle='#1c1f33';x.fillRect(70,40,116,64);x.fillRect(56,98,144,12);
    x.fillStyle='#8a8f99';x.fillRect(96,176,64,14);x.fillStyle='#1c1f33';x.fillRect(100,146,20,6);x.fillRect(138,140,20,6);
    x.strokeStyle='#e0a800';x.lineWidth=4;x.beginPath();x.arc(148,146,15,0,7);x.stroke();x.beginPath();x.moveTo(162,152);x.lineTo(176,214);x.stroke();
    x.fillStyle='#1c1f33';x.fillRect(110,198,40,5);});
  const pf=new T.Group();pf.position.set(-2.05,2.78,-2.24);pf.scale.setScalar(.85);room.add(pf);
  bx(pf,.78,.96,.06,M('#c9a24a',{metalness:.6,roughness:.35}),0,0,0);plane(pf,.64,.8,portT,0,.02,.035);
  const plaqueT=tex(256,48,(x,W,H)=>{x.fillStyle='#c9a24a';x.fillRect(0,0,W,H);x.fillStyle='#3a2a10';x.textAlign='center';x.textBaseline='middle';x.font='800 22px Nunito, sans-serif';x.fillText('E. GRANITE · FOUNDER',W/2,H/2+1);});
  plane(pf,.5,.09,plaqueT,0,-.58,.01,{metalness:.5,roughness:.4});
  // vault door with a slowly turning wheel
  const vault=new T.Group();vault.position.set(1.85,1.95,-2.1);room.add(vault);
  const vsteel=M('#9aa3b0',{metalness:.6,roughness:.35});
  cy(vault,.95,.95,.12,'#6f7882',0,0,-.06,40).rotation.x=Math.PI/2;
  cy(vault,.82,.82,.2,vsteel,0,0,.04,40).rotation.x=Math.PI/2;
  add(vault,new T.TorusGeometry(.62,.04,10,40),M('#6f7882',{metalness:.6,roughness:.35}),0,0,.15);
  for(let k=0;k<12;k++){const a=k*Math.PI/6;cy(vault,.04,.04,.06,M('#e0a800',{metalness:.6,roughness:.3}),Math.cos(a)*.73,Math.sin(a)*.73,.15,10).rotation.x=Math.PI/2;}
  const wheel=new T.Group();wheel.position.z=.2;vault.add(wheel);
  cy(wheel,.1,.1,.08,M('#e0a800',{metalness:.6,roughness:.3}),0,0,0,20).rotation.x=Math.PI/2;
  for(let k=0;k<4;k++){const sp2=bx(wheel,.62,.05,.05,M('#c4c9d8',{metalness:.7,roughness:.25}),0,0,0);sp2.rotation.z=k*Math.PI/4;}
  add(wheel,new T.TorusGeometry(.31,.03,8,32),M('#c4c9d8',{metalness:.7,roughness:.25}),0,0,0);
  tick.push((dt,t,calm)=>{if(!calm)wheel.rotation.z-=dt*.25;});
  // counter: dark wood front, marble top, brass teller screens either side
  const ctr=new T.Group();ctr.position.set(0,0,.25);room.add(ctr);
  bx(ctr,8.4,1.12,.7,new T.MeshStandardMaterial({map:tex(512,256,(x,W,H)=>{x.fillStyle='#5a3d25';x.fillRect(0,0,W,H);x.strokeStyle='#3f2a17';x.lineWidth=8;for(let k=0;k<4;k++)x.strokeRect(k*128+14,24,100,H-48);x.fillStyle='#c9a24a';x.fillRect(0,0,W,10);},[3,1]),roughness:.55}),0,.56,0);
  bx(ctr,8.5,.08,.82,new T.MeshStandardMaterial({map:marble,roughness:.3}),0,1.16,0);
  const TOP=1.2,brass=M('#c9a24a',{metalness:.65,roughness:.3});
  const glassM=new T.MeshStandardMaterial({color:'#d8f1ff',transparent:true,opacity:.22,roughness:.05,side:T.DoubleSide});
  for(const [gx,gw] of [[-1.3,.9],[1.35,.9]]){
    const gp=add(ctr,new T.PlaneGeometry(gw,.85),glassM,gx,TOP+.42,-.32);gp.castShadow=false;
    for(let k=0;k<6;k++)cy(ctr,.012,.012,.85,brass,gx-gw/2+.08+k*(gw-.16)/5,TOP+.42,-.3,6);
    bx(ctr,gw+.06,.06,.06,brass,gx,TOP+.87,-.31);bx(ctr,.06,.9,.06,brass,gx-gw/2,TOP+.44,-.31);bx(ctr,.06,.9,.06,brass,gx+gw/2,TOP+.44,-.31);
  }
  const tellT=tex(512,96,(x,W,H)=>{x.fillStyle='#1f4d3a';x.fillRect(0,0,W,H);x.fillStyle='#e8c766';x.textAlign='center';x.textBaseline='middle';x.font=`800 58px ${F}`;x.fillText('TELLER · OPEN-ISH',W/2,H/2+3);});
  bx(ctr,.86,.17,.04,'#1c1f33',-1.3,TOP+1.0,-.31);plane(ctr,.82,.15,tellT,-1.3,TOP+1.0,-.285);
  // brass nameplate facing the customer
  const npT=tex(512,128,(x,W,H)=>{x.fillStyle='#c9a24a';x.fillRect(0,0,W,H);x.strokeStyle='#8a6a20';x.lineWidth=6;x.strokeRect(6,6,W-12,H-12);x.fillStyle='#2a1d08';x.textAlign='center';x.textBaseline='middle';x.font=`800 54px ${F}`;x.fillText('MR. PELL',W/2,50);x.font='800 24px Nunito, sans-serif';x.fillText('SENIOR TELLER (VERY)',W/2,96);});
  const np=new T.Group();np.position.set(-.55,TOP,.12);np.rotation.y=.12;ctr.add(np);
  bx(np,.52,.05,.14,'#3f2a17',0,.025,0);const npf=add(np,new T.PlaneGeometry(.5,.125),new T.MeshStandardMaterial({map:npT,metalness:.4,roughness:.35}),0,.11,.03);npf.rotation.x=-.35;
  bx(np,.5,.13,.02,'#8a6a20',0,.1,-.01).rotation.x=-.35;
  // banker's lamp
  const lamp=new T.Group();lamp.position.set(-1.6,TOP,.0);ctr.add(lamp);
  bx(lamp,.36,.05,.2,brass,0,.025,0);cy(lamp,.02,.02,.42,brass,0,.25,0,8);
  const shade=add(lamp,new T.CylinderGeometry(.1,.1,.46,20,1,false,0,Math.PI),M('#1f7a4a',{roughness:.3,side:T.DoubleSide}),0,.48,0);shade.rotation.z=Math.PI/2;shade.rotation.x=-.2;
  const ll=new T.PointLight('#fff1c4',.5,1.6,2);ll.position.set(0,.38,.1);lamp.add(ll);
  // pen on a chain
  const pen=new T.Group();pen.position.set(.55,TOP,.18);ctr.add(pen);
  cy(pen,.05,.06,.04,brass,0,.02,0,14);
  for(let k=0;k<7;k++){const l=add(pen,new T.TorusGeometry(.016,.005,6,10),M('#9aa3b0',{metalness:.7,roughness:.3}),.03+k*.026,.012,.02+Math.sin(k)*.01);l.rotation.y=k%2?Math.PI/2:0;l.rotation.x=Math.PI/2;}
  const pn=cy(pen,.016,.016,.26,'#1c1f33',.32,.018,.05,8);pn.rotation.z=Math.PI/2;pn.rotation.y=-.4;
  // mints for premium customers
  const bowl=new T.Group();bowl.position.set(1.4,TOP,.02);ctr.add(bowl);
  const bw=add(bowl,new T.SphereGeometry(.16,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshStandardMaterial({color:'#d8f1ff',transparent:true,opacity:.4,roughness:.05,side:T.DoubleSide}),0,.15,0);bw.castShadow=false;
  for(let k=0;k<9;k++)cy(bowl,.035,.035,.02,k%2?'#ffffff':'#e8452c',Math.sin(k*1.9)*.08,.03+Math.floor(k/3)*.02,Math.cos(k*1.9)*.08,12);
  tent(ctr,.36,.19,'PREMIUM CUSTOMERS','(not you)',1.4,TOP,.26,-.12,40);
  // coin stacks
  for(const [cx,n] of [[.95,6],[1.08,4]])for(let k=0;k<n;k++)cy(ctr,.05,.05,.018,M('#ffc63d',{metalness:.55,roughness:.3}),cx+(k%2)*.004,TOP+.01+k*.019,-.05,16);
  // Mr. Pell
  const npc=makeNPC(room,{x:.1,z:-.55,shirt:'#2c3150',legs:'#22263d',skin:'#e2ad86',lid:'#c4865d',brow:'#8a8f99',browY:.135,sleeve:true,hx:-.03});
  const R=npc.R,head=npc.head;
  const shirtV=new T.Shape();shirtV.moveTo(-.12,0);shirtV.lineTo(.12,0);shirtV.lineTo(0,-.3);shirtV.closePath();
  add(R,new T.ShapeGeometry(shirtV),M('#ffffff',{roughness:.5}),0,1.76,.236).castShadow=false;
  bx(R,.07,.06,.02,'#c62f2a',0,1.72,.24).castShadow=false;const tie=bx(R,.075,.26,.015,'#c62f2a',0,1.56,.24);tie.castShadow=false;
  for(const s of [-1,1]){const lp=bx(R,.06,.36,.02,'#22263d',s*.13,1.6,.24);lp.rotation.z=s*.35;lp.castShadow=false;}
  add(R,new T.CircleGeometry(.035,12),M('#ffffff'),.22,1.55,.238).castShadow=false;
  npc.arms[0].rotation.set(-.85,0,.3);npc.arms[1].rotation.set(-.85,0,-.3);
  const grey=M('#cfd3dc',{roughness:.6});
  for(const s of [-1,1])bx(head,.07,.18,.34,grey,s*.27,.03,-.06);
  bx(head,.5,.18,.08,grey,0,.03,-.26);
  const glasses=M('#1c1f33',{metalness:.3,roughness:.4});
  for(const s of [-1,1])add(head,new T.TorusGeometry(.088,.013,8,24),glasses,s*.105,0,.3).castShadow=false;
  bx(head,.06,.014,.014,glasses,0,.01,.305).castShadow=false;
  const mus=bx(head,.22,.05,.04,M('#9aa0aa',{roughness:.7}),.0,-.075,.29);mus.castShadow=false;
  return {npc,tick,cam:{pos:[.1,2.05,5.0],look:[.1,2.0,-.7],fov:27}};
}


/* ---------- shared bits for the other shops ---------- */
const CAM=()=>({pos:[.1,2.05,5.0],look:[.1,1.97,-.7],fov:27});
const rng=s=>()=>(s=(s*9301+49297)%233280)/233280;
const mat=(m,r)=>m&&m.isTexture?new T.MeshStandardMaterial({map:m,roughness:r||.55}):m;
const NUN='Nunito, Arial, sans-serif';
function fit(c,s,x,y,maxW,wt,size,fam,col){let fs=Math.round(size);c.font=`${wt} ${fs}px ${fam}`;while(c.measureText(s).width>maxW&&fs>8){fs-=2;c.font=`${wt} ${fs}px ${fam}`;}if(col)c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);}
function hand(c,s,x,y,size,col,rot){c.save();c.translate(x,y);c.rotate(rot||-.05);c.fillStyle=col||'#2a4bb5';c.font=`600 ${Math.round(size)}px ${HAND}`;c.textAlign='center';c.textBaseline='middle';c.fillText(s,0,0);c.restore();}
function retex(t){const {c,draw}=t.userData;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);draw(x,c.width,c.height);t.needsUpdate=true;}
// a counter-backed room: back wall, floor, front counter
function shop(sc,o){
  sc.background=new T.Color(o.bg);lights(sc,o.light||{});
  const room=new T.Group();sc.add(room);const tick=[];
  if(o.wall)add(room,new T.PlaneGeometry(14,8),o.wall.isTexture?new T.MeshStandardMaterial({map:o.wall,roughness:o.wallR||.7}):M(o.wall),0,3,-2.3).castShadow=false;
  if(o.floor)add(room,new T.PlaneGeometry(14,10),o.floor.isTexture?new T.MeshStandardMaterial({map:o.floor,roughness:.5}):M(o.floor,{roughness:.5}),0,0,0).rotation.x=-Math.PI/2;
  const ctr=new T.Group();ctr.position.set(0,0,.25);room.add(ctr);
  bx(ctr,8.4,1.12,.7,mat(o.front),0,.56,0);bx(ctr,8.5,.07,.8,mat(o.top,.35),0,1.155,0);
  return {room,ctr,tick,TOP:1.19};
}
// a flat picture or sign on a wall, with an ink frame
function board(g,w,h,draw,x,y,z,o){
  o=o||{};const fw=o.fw===undefined?.1:o.fw;
  if(o.frame!==false)bx(g,w+fw,h+fw*.6,.08,o.frame||'#1c1f33',x,y,z-.045);
  const pw=Math.min(1024,Math.round(w*360)),ph=Math.max(16,Math.round(pw*h/w));const t=tex(pw,ph,draw);
  const m=new T.MeshStandardMaterial(Object.assign({map:t,roughness:o.r||.55},o.glow?{emissive:'#ffffff',emissiveMap:t,emissiveIntensity:o.glow}:{},o.transparent?{transparent:true}:{}));
  const p=add(g,new T.PlaneGeometry(w,h),m,x,y,z);p.castShadow=false;if(o.rz)p.rotation.z=o.rz;m.userData.t=t;return m;
}
// a paper note taped to a wall: printed words plus a handwritten addition
function paperNote(g,w,h,printed,addl,x,y,z,rz,o){
  o=o||{};const t=tex(320,Math.round(320*h/w),(c,W,H)=>{c.fillStyle='#fbfaf5';c.fillRect(0,0,W,H);if(o.print){fit(c,printed,W/2,H*.4,W*.86,800,H*.46,F,'#1c1f33');fit(c,addl,W/2,H*.8,W*.88,800,H*.2,NUN,'#545a72');}else{fit(c,printed,W/2,H*.36,W*.86,800,H*.3,NUN,'#c62f2a');hand(c,addl,W/2,H*.74,H*.28);}});
  const p=plane(g,w,h,t,x,y,z);p.rotation.z=rz||0;if(o.noTape)return p;
  const tp=M('#f3e6a6',{transparent:true,opacity:.85});
  for(const s of[-1,1]){const k=add(g,new T.PlaneGeometry(.12,.04),tp,x+s*w*.42,y+h*.46+s*w*.42*(rz||0),z+.003);k.rotation.z=(rz||0)+s*.55;k.castShadow=false;}
  return p;
}
// a wall clock that shows town time
function wallClock(g,tick,x,y,z,r,rim,accent){
  const s=r/.42;
  const ct=tex(256,256,(c)=>{c.fillStyle='#fff';c.beginPath();c.arc(128,128,124,0,7);c.fill();c.strokeStyle='#1c1f33';c.lineWidth=14;c.beginPath();c.arc(128,128,116,0,7);c.stroke();c.strokeStyle=accent;c.lineWidth=6;c.beginPath();c.arc(128,128,96,0,7);c.stroke();c.strokeStyle='#1c1f33';c.lineCap='round';c.lineWidth=10;for(let k=0;k<12;k++){const a=k*Math.PI/6;c.beginPath();c.moveTo(128+Math.sin(a)*82,128-Math.cos(a)*82);c.lineTo(128+Math.sin(a)*96,128-Math.cos(a)*96);c.stroke();}});
  cy(g,.42*s,.42*s,.08,rim,x,y,z,32).rotation.x=Math.PI/2;
  add(g,new T.CircleGeometry(.4*s,40),new T.MeshStandardMaterial({map:ct,roughness:.5}),x,y,z+.05).castShadow=false;
  const hd=(len,w,c,dz)=>{const h=new T.Group();h.position.set(x,y,z+dz);g.add(h);bx(h,w*s,len*s,.012,c,0,len*s/2-.03*s,0).castShadow=false;return h;};
  const hh=hd(.2,.045,'#1c1f33',.065),mh=hd(.3,.032,'#1c1f33',.07),sec=hd(.36,.016,accent,.075);sp(g,.035*s,'#1c1f33',x,y,z+.08);
  let shown=townTime();
  tick.push((dt,t,calm)=>{const goal=townTime();shown+=calm?goal-shown:(goal-shown)*(1-Math.exp(-dt*2.5));hh.rotation.z=-(shown%12)/12*Math.PI*2;mh.rotation.z=-(shown%1)*Math.PI*2;sec.rotation.z=-Math.floor(t)%60*Math.PI/30;});
}
// clerk dressing
// hair that wraps the head's top rim: a short sleeve around the cylinder plus a dome, so the head never pokes through
function hairCap(head,c,y,dome){const b=y===undefined?.12:y,R=.303;cy(head,R,R,.236-b,c,0,(b+.236)/2,0,28);const m=add(head,new T.SphereGeometry(R,28,12,0,Math.PI*2,0,Math.PI/2),c,0,.235,0);m.scale.y=dome||.42;return m;}
function nameTag(R,name,sub,bg,fg,x,y,z,w){const t=tex(256,96,(c,W,H)=>{c.fillStyle=bg;rr(c,0,0,W,H,14);c.fill();if(sub){fit(c,name,W/2,40,W*.88,800,50,F,fg||'#1c1f33');fit(c,sub,W/2,78,W*.9,800,20,NUN,fg||'#1c1f33');}else fit(c,name,W/2,H/2+3,W*.84,800,62,F,fg||'#1c1f33');});w=w||.36;plane(R,w,w*.375,t,x||0,y||1.36,z||.238,{transparent:true});}
function vneck(R,shirt,tie){const v=new T.Shape();v.moveTo(-.12,0);v.lineTo(.12,0);v.lineTo(0,-.3);v.closePath();add(R,new T.ShapeGeometry(v),M(shirt||'#ffffff',{roughness:.5}),0,1.76,.236).castShadow=false;if(tie){bx(R,.07,.06,.02,tie,0,1.72,.24).castShadow=false;bx(R,.075,.26,.015,tie,0,1.56,.24).castShadow=false;}}
function bowtie(R,c,y){y=y||1.73;for(const s of[-1,1]){const b=add(R,new T.ConeGeometry(.05,.1,4),c,s*.045,y,.245);b.rotation.z=s*Math.PI/2;b.castShadow=false;}sp(R,.024,c,0,y,.25).castShadow=false;}
function apronOn(R,c){const ag=new T.BoxGeometry(.6,.52,.02),pb=ag.attributes.position;for(let k=0;k<pb.count;k++)if(pb.getY(k)>0)pb.setX(k,pb.getX(k)*.8);ag.computeVertexNormals();add(R,ag,M(c,{roughness:.6}),0,1.25,.235);for(const s of [-1,1])bx(R,.05,.32,.02,c,s*.2,1.62,.232).rotation.z=-s*.25;}
const leanArm=(npc,i)=>npc.arms[i].rotation.set(-1.05,0,i?.18:-.18);
const foldArms=npc=>{npc.arms[0].rotation.set(-.85,0,.3);npc.arms[1].rotation.set(-.85,0,-.3);};
const handOf=(npc,i)=>{const a=npc.arms[i];return a.children[a.children.length-1];};
// an elevator whose doors reach the floor; returns the group so a sign can go on it
function elevator(g,x,frameM,doorM){const el=new T.Group();el.position.set(x,0,-2.22);g.add(el);bx(el,1.24,2.62,.06,frameM,0,1.31,-.02);for(const s of[-1,1])bx(el,.54,2.5,.04,doorM,s*.275,1.25,.02);bx(el,.012,2.5,.045,'#1c1f33',0,1.25,.02).castShadow=false;return el;}
// a computer-printed notice, taped up
function printed(g,w,h,lines,x,y,z,rz){const t=tex(360,Math.round(360*h/w),(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);const n=lines.length;lines.forEach((ln,i)=>fit(c,ln,W/2,H*(i+.62)/(n+.24),W*.88,900,H/(n+.6),'Arial, Helvetica, sans-serif','#111111'));});const p=plane(g,w,h,t,x,y,z);p.rotation.z=rz||0;const tp=M('#f3e6a6',{transparent:true,opacity:.85});for(const s of[-1,1]){const k=add(g,new T.PlaneGeometry(.12,.04),tp,x+s*w*.42,y+h*.46+s*w*.42*(rz||0),z+.003);k.rotation.z=(rz||0)+s*.55;k.castShadow=false;}return p;}
function shelfStock(u,r,w,sy,pal){let px=-w/2+.03;while(px<w/2-.2){const col=pal[Math.floor(r()*pal.length)];if(r()<.4){const h=.16+r()*.05;cy(u,.06,.06,h,col,px+.06,sy+.02+h/2,.05,12);bx(u,.121,.05,.06,'#ffffff',px+.06,sy+.02+h/2,.08).castShadow=false;px+=.135;}else{const bw=.12+r()*.1,h=.22+r()*.14;bx(u,bw,h,.14,col,px+bw/2,sy+.02+h/2,.04);bx(u,bw*.7,.05,.005,'#ffffff',px+bw/2,sy+.02+h*.62,.112).castShadow=false;px+=bw+.025;}}}

/* ---------- Brickside Apartments: Sal, the building super ---------- */
function buildBrick(sc){
  const wp=tex(256,256,(c,W)=>{c.fillStyle='#d8c08a';c.fillRect(0,0,W,W);c.fillStyle='#ccb27a';for(let k=0;k<8;k+=2)c.fillRect(k*32,0,32,W);c.fillStyle='#b9a06a';for(let k=0;k<8;k++)for(let j=0;j<4;j++){c.beginPath();c.arc(16+k*32,32+j*64+(k%2)*32,4,0,7);c.fill();}},[12,7]);
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#e5d6b4',wall:wp,floor:tex(128,128,(c,W)=>{c.fillStyle='#9c8c6c';c.fillRect(0,0,W,W);c.fillStyle='#86775a';c.fillRect(0,0,64,64);c.fillRect(64,64,64,64);},[14,10]),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#8a5b3a';c.fillRect(0,0,W,H);c.fillStyle='#74492c';for(let k=0;k<8;k++)c.fillRect(k*64,0,4,H);c.fillStyle='rgba(255,255,255,.14)';[[60,90,40,14],[300,150,70,12],[420,60,30,10],[180,200,50,8]].forEach(a=>c.fillRect(...a));},[3,1]),top:M('#6b4a2f',{roughness:.6}),light:{hemi:.55}});
  const brickT=tex(256,128,(c,W,H)=>{c.fillStyle='#7d3f2e';c.fillRect(0,0,W,H);c.fillStyle='#a85a43';for(let r=0;r<4;r++)for(let k=-1;k<5;k++)c.fillRect(k*64+(r%2?32:0)+3,r*32+3,58,26);},[8,1.5]);
  bx(room,14,1.6,.06,mat(brickT,.9),0,.8,-2.27);bx(room,14,.08,.1,'#5a3a26',0,1.62,-2.25);
  board(room,2.5,.56,(c,W,H)=>{c.fillStyle='#2f3a33';c.fillRect(0,0,W,H);fit(c,'BRICKSIDE APTS',W/2,H*.42,W*.9,800,H*.52,F,'#f0e2b6');fit(c,'EST. 1962  ·  QUIET HOURS: NEVER',W/2,H*.83,W*.8,800,H*.15,NUN,'#c9b88a');},.1,3.3,-2.2,{frame:'#5a3a26'});
  // a water stain where the ceiling has been leaking for a while
  plane(room,1.3,.9,tex(128,96,(c,W,H)=>{const g=c.createRadialGradient(W/2,H*.3,4,W/2,H*.3,W*.5);g.addColorStop(0,'rgba(120,90,40,.38)');g.addColorStop(.66,'rgba(120,90,40,.2)');g.addColorStop(.7,'rgba(100,70,30,.42)');g.addColorStop(.75,'rgba(120,90,40,0)');c.fillStyle=g;c.fillRect(0,0,W,H);}),-2.0,3.5,-2.26,{transparent:true,depthWrite:false});
  // brass mailboxes, one hanging open
  const mb=new T.Group();mb.position.set(-2.25,2.3,-2.22);room.add(mb);bx(mb,1.0,1.02,.08,'#6b5a3a',0,0,-.02);
  const brassM=M('#c9a24a',{metalness:.6,roughness:.35});
  for(let r=0;r<4;r++)for(let k=0;k<3;k++){const px=-.31+k*.31,py=.36-r*.24,open=r===1&&k===2;const pv=new T.Group();pv.position.set(px-.13,py,.03);mb.add(pv);bx(pv,.26,.2,.02,brassM,.13,0,0);bx(pv,.12,.02,.01,'#3a2a10',.13,.05,.012);if(open){pv.rotation.y=-1.25;bx(mb,.24,.18,.02,'#1c1f33',px,py,.012);bx(mb,.16,.1,.01,'#fbfaf5',px,py-.02,.025).rotation.z=.2;}}
  // the elevator, as usual
  const el=elevator(room,2.15,'#5a4a3a',M('#9aa3b0',{metalness:.55,roughness:.4}));
  paperNote(el,.62,.42,'OUT OF ORDER','since 1998',0,2.0,.05,.07);
  board(el,.46,.15,(c,W,H)=>{c.fillStyle='#1c1f33';c.fillRect(0,0,W,H);fit(c,'▲  ?  ▼',W/2,H/2,W*.8,800,H*.7,NUN,'#ff8a3d');},0,2.78,.03,{glow:.5,frame:'#5a4a3a',fw:.06});
  // a bare bulb that can't commit
  cy(room,.01,.01,1.0,'#1c1f33',-1.05,3.75,-1.3,6).castShadow=false;cy(room,.05,.05,.08,'#6f7882',-1.05,3.29,-1.3,10).castShadow=false;
  const bulbM=new T.MeshStandardMaterial({color:'#fff3c4',emissive:'#ffd98a',emissiveIntensity:1.1});sp(room,.08,bulbM,-1.05,3.2,-1.3).castShadow=false;
  const bl=new T.PointLight('#ffcf80',.6,5,2);bl.position.set(-1.05,3.1,-1.3);sc.add(bl);
  tick.push((dt,t,calm)=>{const off=!calm&&(Math.sin(t*7.3)>.985||Math.sin(t*2.1+1)>.995);bulbM.emissiveIntensity=off?.15:1.1;bl.intensity=off?.1:.6;});
  // counter: service bell, keys, and a bucket under the leak
  const bell=new T.Group();bell.position.set(-1.45,TOP,0);ctr.add(bell);cy(bell,.09,.1,.03,'#2c3150',0,.015,0,20);add(bell,new T.SphereGeometry(.08,20,10,0,Math.PI*2,0,Math.PI/2),M('#d8dde6',{metalness:.7,roughness:.25}),0,.03,0);sp(bell,.018,'#9aa3b0',0,.12,0);
  tent(ctr,.36,.19,'RING FOR SERVICE','(no)',-1.0,TOP,.2,.12,40);
  const kr=new T.Group();kr.position.set(.85,TOP+.012,.12);ctr.add(kr);add(kr,new T.TorusGeometry(.06,.01,8,20),M('#c4c9d8',{metalness:.7,roughness:.3}),0,0,0).rotation.x=Math.PI/2;
  for(let k=0;k<4;k++){const kk=bx(kr,.03,.012,.14,M(k%2?'#c9a24a':'#c4c9d8',{metalness:.6,roughness:.3}),Math.cos(k*1.4)*.11,0,Math.sin(k*1.4)*.11);kk.rotation.y=-k*1.4+Math.PI/2;}
  const bk=new T.Group();bk.position.set(1.6,TOP,-.05);ctr.add(bk);
  add(bk,new T.CylinderGeometry(.17,.13,.3,20,1,true),M('#5b8fd1',{side:T.DoubleSide,roughness:.5}),0,.15,0);cy(bk,.13,.13,.01,'#5b8fd1',0,.005,0,20);
  add(bk,new T.CircleGeometry(.16,20),M('#9fd3f0',{roughness:.1,metalness:.2}),0,.24,0).rotation.x=-Math.PI/2;
  add(bk,new T.TorusGeometry(.17,.012,6,20,Math.PI),'#6f7882',0,.3,0).rotation.y=.4;
  const dr=sp(bk,.022,M('#9fd3f0',{roughness:.1}),0,1.8,0);dr.castShadow=false;
  tick.push((dt,t,calm)=>{const u=(t*.7)%1;dr.position.y=2.0-u*u*1.76;dr.visible=!calm;});
  // Sal
  const npc=makeNPC(room,{x:.1,shirt:'#5b6f86',legs:'#3a4152',skin:'#d9a07a',lid:'#b97c56',brow:'#3a2a20',browLift:.6});
  const R=npc.R,head=npc.head;
  nameTag(R,'SAL','SUPER · TECHNICALLY','#ffffff','#2c3150',-.16,1.58,.238,.24);
  const bn=M('#d9a440',{roughness:.85});add(head,new T.SphereGeometry(.315,24,12,0,Math.PI*2,0,Math.PI/2),bn,0,.15,0).scale.y=.8;cy(head,.322,.322,.11,bn,0,.19,0,28);sp(head,.06,bn,0,.42,0);
  add(head,new T.CylinderGeometry(.293,.293,.17,28,1,true,-Math.PI*.42,Math.PI*.84),new T.MeshStandardMaterial({color:'#5a4030',transparent:true,opacity:.22,roughness:.9}),0,-.14,0).castShadow=false;
  leanArm(npc,0);npc.arms[1].rotation.z=.1;
  const pl=new T.Group();pl.position.set(-.66,TOP,-.2);pl.rotation.z=.12;ctr.add(pl);
  add(pl,new T.SphereGeometry(.12,18,10,0,Math.PI*2,0,Math.PI/2),M('#c62f2a',{roughness:.5}),0,0,0).scale.y=.9;cy(pl,.022,.022,.75,'#b07a45',0,.45,0,8);
  return {npc,tick,cam:CAM()};
}

/* ---------- Corner Grocer: Tyler, on his third energy drink ---------- */
function buildGrocer(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#eaf4e4',wall:tex(128,128,(c,W)=>{c.fillStyle='#eaf4e4';c.fillRect(0,0,W,W);c.fillStyle='#d5e6cf';c.fillRect(0,0,W,4);c.fillRect(0,0,4,W);},[24,14]),
    floor:tex(128,128,(c,W)=>{c.fillStyle='#e8e4d8';c.fillRect(0,0,W,W);c.fillStyle='#cfc9b8';c.fillRect(0,0,W,3);c.fillRect(0,0,3,W);},[16,12]),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#3f9b4f';c.fillRect(0,0,W,H);c.fillStyle='#2f7a3c';for(let k=0;k<5;k++)c.fillRect(0,40+k*46,W,6);c.fillStyle='#fff';c.fillRect(0,0,W,16);},[3,1]),top:M('#d5d9e0',{roughness:.35,metalness:.3}),light:{sky:0xf4fff0}});
  const aw=tex(512,64,(c,W,H)=>{for(let k=0;k<16;k++){c.fillStyle=k%2?'#ffffff':'#3f9b4f';c.fillRect(k*32,0,32,H*.6);c.beginPath();c.arc(k*32+16,H*.6,16,0,Math.PI);c.fill();}},[5,1]);
  add(room,new T.PlaneGeometry(14,.42),new T.MeshStandardMaterial({map:aw,transparent:true,roughness:.7}),0,3.74,-2.2).castShadow=false;
  board(room,2.3,.5,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);fit(c,'CORNER GROCER',W/2,H*.43,W*.9,800,H*.56,F,'#2f7a3c');fit(c,'FRESH FOOD  ·  FRESH-ISH FOOD',W/2,H*.84,W*.8,800,H*.15,NUN,'#545a72');},.1,3.12,-2.2,{frame:'#2f7a3c'});
  const r=rng(11),pal=['#e8452c','#ffc63d','#2f7de1','#e06a9a','#11a39a','#7a4fc9','#ff8a3d','#f4f1ea'];
  for(const ux of[-2.1,2.2]){const u=new T.Group();u.position.set(ux,0,-2.0);room.add(u);bx(u,1.7,3.0,.06,'#c9d6c4',0,1.5,-.2);for(const s of[-1,1])bx(u,.06,3.0,.42,'#9aa89a',s*.86,1.5,0);
    for(const sy of[1.05,1.6,2.15,2.7]){bx(u,1.68,.04,.42,'#b5c2b0',0,sy,0);bx(u,1.68,.06,.02,'#ff5b3a',0,sy-.01,.21);shelfStock(u,r,1.6,sy,pal);}}
  wallClock(room,tick,-2.1,3.33,-2.24,.19,'#2f7a3c','#3f9b4f');
  // counter: belt, scanner, register, produce
  bx(ctr,.9,.03,.5,'#2c3150',-1.55,TOP+.015,0);for(let k=0;k<6;k++)bx(ctr,.02,.031,.5,'#3a4060',-1.95+k*.16,TOP+.016,0).castShadow=false;
  const milk=new T.Group();milk.position.set(-1.75,TOP+.03,.02);ctr.add(milk);bx(milk,.14,.24,.14,'#ffffff',0,.12,0);add(milk,new T.ConeGeometry(.1,.08,4),'#2f7de1',0,.28,0).rotation.y=Math.PI/4;bx(milk,.145,.06,.145,'#2f7de1',0,.14,0);
  const scan=new T.Group();scan.position.set(-1.0,TOP,0);ctr.add(scan);bx(scan,.36,.06,.3,'#22263d',0,.03,0);
  const laser=new T.MeshStandardMaterial({color:'#ff3b30',emissive:'#ff3b30',emissiveIntensity:.9});bx(scan,.28,.005,.012,laser,0,.062,0).castShadow=false;
  tick.push((dt,t,calm)=>{laser.emissiveIntensity=calm?.9:.6+.4*Math.abs(Math.sin(t*9));});
  const can=new T.Group();can.position.set(.62,TOP,-.12);ctr.add(can);cy(can,.05,.05,.17,'#7a4fc9',0,.085,0,14);cy(can,.051,.051,.05,'#ffc63d',0,.1,0,14);cy(can,.045,.05,.012,'#c4c9d8',0,.176,0,14);
  const crate=new T.Group();crate.position.set(1.5,TOP,-.05);ctr.add(crate);
  for(const yy of[.04,.14])bx(crate,.6,.07,.4,'#c48a3f',0,yy,0);
  for(let k=0;k<7;k++)sp(crate,.075,M(k%3?'#d3352a':'#e8452c',{roughness:.4}),-.2+(k%4)*.13,.25+(k>3?.06:0),-.08+(k>3?.1:0));
  for(let k=0;k<4;k++){const b=add(crate,new T.TorusGeometry(.13,.03,8,12,1.3),M('#ffd24a',{roughness:.5}),.12+k*.025,.22,.1-k*.02);b.rotation.set(Math.PI/2+.4,0,-1.9+k*.12);}
  tent(ctr,.36,.19,'FREE SAMPLES','from 2012',1.48,TOP,.26,-.14,44);
  // Tyler
  const npc=makeNPC(room,{x:.1,shirt:'#c94f3d',legs:'#2b3350',skin:'#f0c4a0',lid:'#dca07e',brow:'#4a2f1d',browLift:.8});
  const R=npc.R,head=npc.head,hairM=M('#5a3a22',{roughness:.6});
  apronOn(R,'#2f7a3c');nameTag(R,'TYLER','ASK ME LATER','#ffc63d','#1c1f33',0,1.36,.248);
  hairCap(head,hairM,.12,.48);for(let k=0;k<6;k++){const h=bx(head,.14,.1,.18,hairM,-.2+k*.08,.37-(k%2)*.03,.05-(k%3)*.08);h.rotation.set(.3*(k%2),k*.6,.4*(k%3-1));}
  const hp=M('#1c1f33',{roughness:.4});add(R,new T.TorusGeometry(.2,.03,8,24),hp,0,1.84,.02).rotation.x=Math.PI/2+.35;
  for(const s of[-1,1])cy(R,.08,.08,.06,'#e8452c',s*.2,1.83,.06,14).rotation.z=Math.PI/2;
  leanArm(npc,1);
  return {npc,tick,cam:CAM()};
}

/* ---------- Starlight Cinema: Desmond, concessions and unpaid critic ---------- */
function buildCinema(sc){
  const starT=tex(256,256,(c,W)=>{c.fillStyle='#3b2468';c.fillRect(0,0,W,W);c.fillStyle='#ffd86b';const r=rng(3);for(let k=0;k<14;k++){const x=r()*W,y=r()*W,s=2+r()*4;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,rr2=i%2?s:s*2.4;c.lineTo(x+Math.sin(a)*rr2,y-Math.cos(a)*rr2);}c.fill();}},[8,5]);
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#2a1f45',wall:starT,floor:'#6b1f32',
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#5b2a8a';c.fillRect(0,0,W,H);c.fillStyle='#ffc63d';c.fillRect(0,20,W,10);c.fillRect(0,H-30,W,10);c.fillStyle='#ffd86b';for(let k=0;k<8;k++){c.beginPath();c.arc(32+k*64,H/2,10,0,7);c.fill();}},[3,1]),top:M('#2c1f40',{roughness:.3,metalness:.2}),light:{sky:0xd8c8ff,ground:0x40203a,hemi:.55}});
  // marquee with chasing bulbs
  bx(room,2.9,.86,.12,'#1c1f33',0,3.22,-2.22);
  board(room,2.7,.66,(c,W,H)=>{c.fillStyle='#e8452c';c.fillRect(0,0,W,H);c.shadowColor='#fff1b0';c.shadowBlur=24;fit(c,'STARLIGHT',W/2,H*.44,W*.88,800,H*.62,F,'#fff6dc');c.shadowBlur=0;fit(c,'NOW SHOWING: SOMETHING',W/2,H*.85,W*.7,800,H*.13,NUN,'#ffe0a6');},0,3.22,-2.15,{glow:.35,frame:false});
  const bulbs=[];for(let k=0;k<22;k++){const m=new T.MeshStandardMaterial({color:'#fff3c4',emissive:'#ffcf60',emissiveIntensity:1});let x,y;if(k<9){x=-1.36+k*.34;y=3.62;}else if(k<18){x=-1.36+(k-9)*.34;y=2.82;}else{x=(k<20?-1.4:1.4);y=k%2?3.08:3.36;}sp(room,.045,m,x,y,-2.13).castShadow=false;bulbs.push(m);}
  tick.push((dt,t,calm)=>bulbs.forEach((m,i)=>m.emissiveIntensity=calm?1:((i+Math.floor(t*5))%3===0?1.6:.35)));
  // posters for films nobody asked for
  const poster=(x,draw)=>{bx(room,.98,1.36,.06,'#c9a24a',x,2.35,-2.24);board(room,.86,1.24,draw,x,2.35,-2.2,{frame:false});};
  poster(-2.3,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1c1f33');g.addColorStop(1,'#7a1f1a');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#ff8a3d';c.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,rr2=i%2?60:120;c.lineTo(W/2+Math.sin(a)*rr2,H*.42-Math.cos(a)*rr2);}c.fill();c.fillStyle='#ffd86b';c.beginPath();c.arc(W/2,H*.42,40,0,7);c.fill();fit(c,'EXPLOSION 4',W/2,H*.75,W*.9,800,70,F,'#fff');fit(c,'THE QUIETENING',W/2,H*.85,W*.8,800,30,NUN,'#ffd86b');fit(c,'★☆☆☆  —DESMOND',W/2,H*.94,W*.8,800,22,NUN,'#c4c9d8');});
  poster(2.35,(c,W,H)=>{c.fillStyle='#2f7de1';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.fillRect(W*.15,H*.18,W*.7,H*.4);c.fillStyle='#1c1f33';for(let k=0;k<5;k++){c.fillRect(W*.22+k*W*.12,H*.38,W*.07,H*.14);c.beginPath();c.arc(W*.255+k*W*.12,H*.34,W*.04,0,7);c.fill();}c.fillStyle='#e8452c';c.fillRect(W*.2,H*.22,W*.6,H*.06);fit(c,'THE LONG MEETING',W/2,H*.72,W*.9,800,58,F,'#fff');fit(c,'IT COULD HAVE BEEN AN EMAIL',W/2,H*.82,W*.86,800,22,NUN,'#ffd86b');fit(c,'★★☆☆  —DESMOND',W/2,H*.93,W*.8,800,22,NUN,'#dbe6ff');});
  // popcorn machine with popping kernels
  const pm=new T.Group();pm.position.set(-1.5,TOP,-.08);ctr.add(pm);
  bx(pm,.62,.18,.44,'#e8452c',0,.09,0);
  add(pm,new T.BoxGeometry(.58,.56,.4),new T.MeshStandardMaterial({color:'#e8f6ff',transparent:true,opacity:.22,roughness:.05}),0,.46,0).castShadow=false;
  for(const s of[-1,1])for(const z of[-1,1])bx(pm,.03,.56,.03,'#c62f2a',s*.29,.46,z*.2);
  bx(pm,.66,.1,.48,'#c62f2a',0,.79,0);board(pm,.5,.1,(c,W,H)=>{c.fillStyle='#ffc63d';c.fillRect(0,0,W,H);fit(c,'POPCORN',W/2,H/2+1,W*.8,800,H*.8,F,'#c62f2a');},0,.79,.245,{frame:false});
  const pr=rng(9);for(let k=0;k<30;k++)sp(pm,.03+pr()*.012,M(k%5?'#fff6dc':'#ffd86b',{roughness:.8}),(pr()-.5)*.48,.2+pr()*.12,(pr()-.5)*.3).castShadow=false;
  const pops=[];for(let k=0;k<6;k++){const p=sp(pm,.028,M('#fff6dc',{roughness:.8}),0,0,0);p.castShadow=false;p.userData={ph:k/6,x:(k%3-1)*.14,z:(k%2?.08:-.08)};pops.push(p);}
  tick.push((dt,t,calm)=>pops.forEach(p=>{const u=(t*.9+p.userData.ph)%1;p.position.set(p.userData.x,.34+Math.sin(u*Math.PI)*.34,p.userData.z);p.visible=!calm;}));
  const cup=new T.Group();cup.position.set(1.0,TOP,-.05);ctr.add(cup);add(cup,new T.CylinderGeometry(.11,.08,.32,16),M('#ffffff'),0,.16,0);cy(cup,.112,.112,.06,'#e8452c',0,.2,0,16);cy(cup,.115,.115,.02,'#c4c9d8',0,.33,0,16);cy(cup,.012,.012,.22,'#ff5b3a',.03,.42,0,6).rotation.z=-.2;
  for(let k=0;k<3;k++)bx(ctr,.14,.2,.05,['#ffc63d','#e06a9a','#11a39a'][k],1.4+k*.16,TOP+.1,-.05+k*.02).rotation.y=-.15;
  printed(room,.62,.42,['WE CHECK','POCKETS FOR','OUTSIDE FOOD'],1.3,2.5,-2.2,-.06);
  // Desmond
  const npc=makeNPC(room,{x:.1,shirt:'#7a1f3d',legs:'#22263d',skin:'#a8683f',lid:'#87522f',brow:'#24170f',browLift:.8});
  const R=npc.R,head=npc.head;
  vneck(R,'#ffffff');bowtie(R,'#1c1f33');nameTag(R,'DESMOND','','#ffc63d','#1c1f33',.16,1.42,.238,.26);
  hairCap(head,M('#1c1f33',{roughness:.7}),.12,.34);
  const hg=new T.BoxGeometry(.52,.16,.24),hp=hg.attributes.position;for(let k=0;k<hp.count;k++)if(hp.getY(k)>0)hp.setX(k,hp.getX(k)*.55);hg.computeVertexNormals();
  const hatT=tex(128,64,(c,W,H)=>{for(let k=0;k<8;k++){c.fillStyle=k%2?'#ffffff':'#e8452c';c.fillRect(k*16,0,16,H);}});
  add(head,hg,new T.MeshStandardMaterial({map:hatT,roughness:.7}),0,.39,0);
  leanArm(npc,0);npc.arms[1].rotation.z=.1;
  return {npc,tick,cam:CAM()};
}

/* ---------- Meridian Tower: Skyler at reception ---------- */
function buildTower(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#dfe8f2',wall:tex(256,128,(c,W,H)=>{const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#cfdbe8');g.addColorStop(.5,'#e8eff7');g.addColorStop(1,'#cfdbe8');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#b8c6d6';c.fillRect(0,0,3,H);},[10,1]),wallR:.25,floor:M('#3a4a5c',{roughness:.2,metalness:.3}),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#f4f7fb';c.fillRect(0,0,W,H);c.fillStyle='#3c7fd1';c.fillRect(0,H*.62,W,16);c.fillStyle='#e2e8f0';c.fillRect(0,0,W,8);},[2,1]),top:M('#ffffff',{roughness:.15}),light:{sky:0xeef4ff,ground:0x5a6a80,hemi:.65}});
  board(room,2.5,.66,(c,W,H)=>{c.fillStyle='#1d3557';c.fillRect(0,0,W,H);c.strokeStyle='#7fb2f0';c.lineWidth=10;c.beginPath();c.arc(H*.55,H*.62,H*.36,Math.PI,0);c.stroke();c.fillStyle='#7fb2f0';c.fillRect(H*.53,H*.18,8,H*.5);fit(c,'MERIDIAN',W*.56,H*.45,W*.66,800,H*.5,F,'#ffffff');fit(c,'WE SYNERGIZE SO YOU DON\'T HAVE TO',W*.56,H*.8,W*.66,800,H*.12,NUN,'#a9c8ef');},0,3.2,-2.2,{glow:.3});
  // elevator with a floor counter that never quite arrives
  const el=elevator(room,2.2,'#8d97a3',M('#c4ccd6',{metalness:.7,roughness:.2}));
  const ind={n:40};const indT=tex(160,64,(c,W,H)=>{c.fillStyle='#1c1f33';c.fillRect(0,0,W,H);fit(c,'▼ '+ind.n,W/2,H/2+2,W*.8,800,H*.7,NUN,'#7ce0ff');});
  bx(el,.5,.2,.04,'#8d97a3',0,2.8,0);plane(el,.42,.16,indT,0,2.8,.025,{emissive:'#ffffff',emissiveMap:indT,emissiveIntensity:.6});
  let acc=0;tick.push((dt,t,calm)=>{if(calm)return;acc+=dt;if(acc>.7){acc=0;ind.n=ind.n>3?ind.n-1:40;retex(indT);}});
  // motivational art
  board(room,1.1,1.1,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.fillStyle='#3c7fd1';c.fillRect(W*.12,H*.1,W*.36,H*.42);c.fillStyle='#ffc63d';c.fillRect(W*.52,H*.1,W*.36,H*.2);c.fillStyle='#ff5b3a';c.fillRect(W*.52,H*.34,W*.36,H*.18);fit(c,'SYNERGY',W/2,H*.68,W*.8,800,H*.16,F,'#1c1f33');fit(c,'because "teamwork"',W/2,H*.8,W*.8,800,H*.07,NUN,'#545a72');fit(c,'was already taken',W/2,H*.88,W*.8,800,H*.07,NUN,'#545a72');},-2.2,2.45,-2.22,{frame:'#1c1f33',fw:.06});
  // a fake plant with a confession
  const pot=new T.Group();pot.position.set(-1.5,TOP,-.05);ctr.add(pot);cy(pot,.12,.09,.22,'#ffffff',0,.11,0,16);
  for(let k=0;k<7;k++){const lf=add(pot,new T.SphereGeometry(.09,10,6),M('#2f9a5a',{roughness:.3}),Math.sin(k*2.4)*.09,.3+(k%3)*.08,Math.cos(k*2.4)*.06);lf.scale.set(.5,1.3,.25);lf.rotation.z=Math.sin(k*2.4)*.6;}
  tent(ctr,.3,.15,'DO NOT WATER','it\'s plastic. like us.',-1.5,TOP,.24,.1,40);
  // monitor back, zen garden, sign-in
  bx(ctr,.6,.36,.04,'#2c3150',-.75,TOP+.36,-.26).rotation.y=.25;cy(ctr,.03,.03,.16,'#2c3150',-.75,TOP+.08,-.24,8);bx(ctr,.2,.02,.14,'#2c3150',-.75,TOP+.01,-.24);
  const zg=new T.Group();zg.position.set(1.45,TOP,-.02);ctr.add(zg);bx(zg,.5,.05,.32,'#c9a46a',0,.025,0);
  plane(zg,.46,.28,tex(128,80,(c,W,H)=>{c.fillStyle='#f2e6c8';c.fillRect(0,0,W,H);c.strokeStyle='#d4c39a';c.lineWidth=2;for(let k=0;k<8;k++){c.beginPath();c.moveTo(0,8+k*9);for(let x=0;x<=W;x+=8)c.lineTo(x,8+k*9+Math.sin(x*.08+k)*2);c.stroke();}}),0,.052,0).rotation.x=-Math.PI/2;
  sp(zg,.05,'#6f7882',-.1,.06,0).scale.y=.6;sp(zg,.035,'#8d97a3',.12,.06,.05).scale.y=.6;
  // Skyler
  const npc=makeNPC(room,{x:.1,shirt:'#2b4a8a',legs:'#22263d',skin:'#f2c9a8',lid:'#dda887',brow:'#1c1f33',browLift:.8});
  const R=npc.R,head=npc.head,hairM=M('#1c1f33',{roughness:.45});
  vneck(R,'#ffffff');nameTag(R,'SKYLER','','#ffffff','#1d3557',-.16,1.5,.238,.24);
  hairCap(head,hairM,.12,.44);for(const s of[-1,1])bx(head,.07,.3,.48,hairM,s*.28,.0,-.04);bx(head,.56,.3,.08,hairM,0,0,-.27);
  const hs=M('#2c3150',{roughness:.4});add(head,new T.TorusGeometry(.33,.014,6,24,Math.PI),hs,0,.06,-.02).scale.y=1.12;
  for(const s of[-1,1])cy(head,.07,.07,.05,hs,s*.32,.0,0,14).rotation.z=Math.PI/2;
  const boom=bx(head,.02,.2,.02,hs,.3,-.13,.08);boom.rotation.x=.4;sp(head,.025,'#1c1f33',.3,-.23,.13);
  foldArms(npc);
  return {npc,tick,cam:CAM()};
}

/* ---------- Keystone Realty: Trent, leasing agent ---------- */
function buildRealty(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#e3f2ef',wall:tex(128,128,(c,W)=>{c.fillStyle='#d9efea';c.fillRect(0,0,W,W);c.fillStyle='#c7e5de';c.fillRect(0,0,6,W);},[30,8]),floor:'#8fa3a8',
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#8a5b3a';c.fillRect(0,0,W,H);c.fillStyle='#11a39a';c.fillRect(0,H*.2,W,H*.12);c.strokeStyle='#6b4428';c.lineWidth=6;for(let k=0;k<4;k++)c.strokeRect(k*128+16,H*.42,96,H*.48);},[3,1]),top:M('#e9e4da',{roughness:.3}),light:{sky:0xf0fffb}});
  board(room,2.5,.6,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.fillStyle='#11a39a';c.beginPath();c.moveTo(H*.2,H*.85);c.lineTo(H*.3,H*.15);c.lineTo(H*.8,H*.15);c.lineTo(H*.9,H*.85);c.closePath();c.fill();fit(c,'KEYSTONE REALTY',W*.57,H*.45,W*.72,800,H*.48,F,'#0f6b66');fit(c,'IT\'S NOT SMALL. IT\'S COZY.',W*.57,H*.82,W*.7,800,H*.14,NUN,'#545a72');},0,3.25,-2.2,{frame:'#0f6b66'});
  // listings board
  board(room,1.45,1.05,(c,W,H)=>{c.fillStyle='#c9a46a';c.fillRect(0,0,W,H);const tags=[['COZY!','$300'],['CHARMING','$750'],['AS IS','$90'],['VIEWS*','$1,200'],['RUSTIC','$280'],['QUIET-ISH','$450']];
    tags.forEach(([a,b],i)=>{const x=14+(i%3)*(W-28)/3,y=14+Math.floor(i/3)*(H-28)/2,w=(W-28)/3-12,h=(H-28)/2-12;c.save();c.translate(x+w/2,y+h/2);c.rotate((i%2?.04:-.03));c.fillStyle='#fffdf6';c.fillRect(-w/2,-h/2,w,h);c.fillStyle=['#e8452c','#11a39a','#ffc63d','#2f7de1','#b5523b','#7a4fc9'][i];c.beginPath();c.moveTo(-w*.3,-h*.02);c.lineTo(0,-h*.32);c.lineTo(w*.3,-h*.02);c.fill();c.fillRect(-w*.22,-h*.02,w*.44,h*.22);fit(c,a,0,h*.32,w*.9,800,h*.14,NUN,'#1c1f33');fit(c,b,0,h*.44,w*.9,800,h*.1,NUN,'#545a72');c.fillStyle='#e8452c';c.beginPath();c.arc(0,-h/2+6,5,0,7);c.fill();c.restore();});},-2.05,2.45,-2.22,{frame:'#6b4428',fw:.08});
  // key rack
  const kr=new T.Group();kr.position.set(1.55,2.55,-2.22);room.add(kr);bx(kr,.8,.5,.05,'#6b4428',0,0,0);
  for(let k=0;k<6;k++){const x=-.3+k*.12;cy(kr,.01,.01,.06,'#c4c9d8',x,.12,.04,6).rotation.x=Math.PI/2;bx(kr,.03,.12,.01,M(k%2?'#c9a24a':'#c4c9d8',{metalness:.6,roughness:.3}),x,.02,.05);bx(kr,.06,.08,.005,['#e8452c','#ffc63d','#11a39a','#2f7de1','#ffffff','#e06a9a'][k],x,-.1,.05);}
  // top agent, 2019
  board(room,.6,.76,(c,W,H)=>{c.fillStyle='#ffc63d';c.fillRect(0,0,W,H);c.fillStyle='#9fe0da';c.fillRect(16,16,W-32,H*.62);c.fillStyle='#d9a640';c.beginPath();c.ellipse(W/2,H*.2,W*.26,H*.09,0,0,7);c.fill();c.fillStyle='#e2b089';rr(c,W*.3,H*.2,W*.4,H*.3,20);c.fill();c.fillStyle='#1c1f33';c.beginPath();c.arc(W/2,H*.38,W*.12,0,Math.PI);c.fill();c.fillStyle='#0f8a83';c.beginPath();c.ellipse(W/2,H*.68,W*.34,H*.12,0,Math.PI,0);c.fill();fit(c,'TOP AGENT',W/2,H*.8,W*.85,800,H*.09,NUN,'#1c1f33');fit(c,'2019 (STILL)',W/2,H*.9,W*.85,800,H*.07,NUN,'#1c1f33');},2.5,2.55,-2.22,{frame:'#c9a24a',fw:.06});
  // desk: model house, cards, fee sign
  const mh=new T.Group();mh.position.set(1.45,TOP,-.02);ctr.add(mh);bx(mh,.32,.2,.26,'#ffffff',0,.1,0);
  const rf=add(mh,new T.CylinderGeometry(.2,.2,.32,3),'#e8452c',0,.27,0);rf.rotation.set(0,0,Math.PI/2);rf.scale.set(1,1,.7);bx(mh,.08,.12,.01,'#8a5b3a',0,.06,.131);bx(mh,.07,.06,.01,'#9fd3f0',-.09,.12,.131);
  const ys=new T.Group();ys.position.set(.27,0,.12);ys.rotation.y=-.2;mh.add(ys);cy(ys,.008,.008,.3,'#8a5b3a',0,.15,0,6);
  board(ys,.24,.15,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.fillStyle='#e8452c';c.fillRect(0,0,W,H*.62);fit(c,'SOLD',W/2,H*.33,W*.86,900,H*.5,F,'#ffffff');fit(c,'TO THE BANK',W/2,H*.81,W*.9,900,H*.26,NUN,'#1c1f33');},0,.26,.01,{frame:'#8a5b3a',fw:.02});
  const cards=new T.Group();cards.position.set(-.8,TOP,.06);ctr.add(cards);bx(cards,.22,.06,.1,'#2c3150',0,.03,0);for(let k=0;k<4;k++)bx(cards,.18,.1,.004,'#ffffff',0,.08,-.03+k*.015).rotation.x=-.2;
  // Trent
  const npc=makeNPC(room,{x:.1,shirt:'#0f8a83',legs:'#22263d',skin:'#e2b089',lid:'#c98d63',brow:'#9a6a24',browLift:.9});
  const R=npc.R,head=npc.head,hairM=M('#d9a640',{roughness:.4});
  vneck(R,'#ffffff','#ffc63d');for(const s of[-1,1]){const lp=bx(R,.06,.36,.02,'#0b6e68',s*.13,1.6,.24);lp.rotation.z=s*.35;lp.castShadow=false;}
  sp(R,.035,'#ffc63d',-.24,1.62,.24).castShadow=false;
  hairCap(head,hairM,.12,.5);const sw=sp(head,.2,hairM,-.04,.34,.1);sw.scale.set(1.3,.42,1.05);sw.rotation.z=.18;
  bx(head,.04,.07,.05,'#c4c9d8',.3,-.02,.04);
  leanArm(npc,0);leanArm(npc,1);
  return {npc,tick,cam:CAM()};
}

/* ---------- Parkview Towers: Bernard, the doorman ---------- */
function buildParkview(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#f2e8d4',wall:tex(256,256,(c,W)=>{c.fillStyle='#f4ead6';c.fillRect(0,0,W,W);c.strokeStyle='#c9a24a';c.lineWidth=4;c.strokeRect(24,24,W-48,W-48);c.strokeStyle='#e2d3b2';c.lineWidth=2;c.strokeRect(36,36,W-72,W-72);},[6,3]),
    floor:tex(128,128,(c,W)=>{c.fillStyle='#f4f1ea';c.fillRect(0,0,W,W);c.fillStyle='#1c1f33';c.fillRect(0,0,64,64);c.fillRect(64,64,64,64);},[10,8]),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#4a2418';c.fillRect(0,0,W,H);c.strokeStyle='#c9a24a';c.lineWidth=5;for(let k=0;k<4;k++)c.strokeRect(k*128+14,26,100,H-52);c.fillStyle='#c9a24a';c.fillRect(0,0,W,8);},[3,1]),top:M('#2c2230',{roughness:.2,metalness:.2}),light:{sky:0xfff0d8,hemi:.6}});
  board(room,2.4,.56,(c,W,H)=>{c.fillStyle='#1f3a2c';c.fillRect(0,0,W,H);c.strokeStyle='#c9a24a';c.lineWidth=6;c.strokeRect(10,10,W-20,H-20);fit(c,'PARKVIEW TOWERS',W/2,H*.44,W*.86,800,H*.46,F,'#e8c766');fit(c,'RESIDENTS  ·  GUESTS  ·  NOT YOU',W/2,H*.8,W*.7,800,H*.14,NUN,'#cfe6d8');},0,3.22,-2.2,{frame:'#c9a24a'});
  // brass elevator with a sweeping floor dial
  const brass=M('#c9a24a',{metalness:.65,roughness:.3});const el=elevator(room,2.2,brass,M('#d8b860',{metalness:.7,roughness:.25}));
  const dial=new T.Group();dial.position.set(0,2.72,.02);el.add(dial);add(dial,new T.CircleGeometry(.2,24,0,Math.PI),brass,0,0,0).castShadow=false;add(dial,new T.CircleGeometry(.17,24,0,Math.PI),M('#fff6dc'),0,0,.004).castShadow=false;
  const ndl=new T.Group();ndl.position.z=.01;dial.add(ndl);bx(ndl,.012,.15,.005,'#1c1f33',0,.075,0);
  tick.push((dt,t,calm)=>{ndl.rotation.z=calm?.6:Math.sin(t*.4)*1.2;});
  // sconces
  for(const sx of[-1.25,1.35]){bx(room,.08,.2,.06,brass,sx,2.75,-2.24);const f=new T.MeshStandardMaterial({color:'#fff3c4',emissive:'#ffd98a',emissiveIntensity:1.1});const fl=sp(room,.06,f,sx,2.92,-2.17);fl.scale.y=1.5;fl.castShadow=false;add(room,new T.CylinderGeometry(.07,.11,.14,16,1,true),M('#fff6dc',{side:T.DoubleSide,transparent:true,opacity:.75}),sx,2.92,-2.17).castShadow=false;}
  // a painting of the park, from back when it was nice
  bx(room,1.06,.84,.06,brass,-2.25,2.5,-2.24);
  board(room,.92,.7,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#bfe6ff');g.addColorStop(1,'#fff3d6');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#7fb069';c.beginPath();c.ellipse(W*.3,H*.9,W*.5,H*.35,0,0,7);c.fill();c.fillStyle='#5c9a52';c.beginPath();c.ellipse(W*.8,H*.95,W*.45,H*.3,0,0,7);c.fill();c.fillStyle='#5b8fd1';c.beginPath();c.ellipse(W*.55,H*.82,W*.2,H*.06,0,0,7);c.fill();c.fillStyle='#4f7a3a';c.beginPath();c.arc(W*.22,H*.5,W*.12,0,7);c.fill();c.fillStyle='#7a5232';c.fillRect(W*.21,H*.55,6,H*.2);},-2.25,2.5,-2.2,{frame:false});
  // palm
  const palm=new T.Group();palm.position.set(-1.25,0,-1.75);room.add(palm);cy(palm,.05,.07,1.9,'#8a6a3a',0,.95,0,8);
  for(let k=0;k<7;k++){const fr=new T.Group();fr.position.y=1.9;fr.rotation.y=k*.9;palm.add(fr);const pv=new T.Group();pv.rotation.x=.45+(k%2)*.2;fr.add(pv);bx(pv,.12,.025,.8,M('#3f8f4a',{roughness:.5}),0,0,.38);}sp(palm,.07,'#8a6a3a',0,1.9,0);
  // desk: guest book, bell, single flower
  const gb=new T.Group();gb.position.set(-1.0,TOP,.05);ctr.add(gb);for(const s of[-1,1]){const pg=bx(gb,.2,.012,.28,'#fbfaf5',s*.1,.02,0);pg.rotation.z=-s*.08;}bx(gb,.42,.02,.3,'#7a1f2b',0,.006,0);
  const pn=cy(gb,.008,.008,.18,'#1c1f33',.05,.04,.02,6);pn.rotation.set(Math.PI/2,0,.6);
  const bl=new T.Group();bl.position.set(-1.55,TOP,0);ctr.add(bl);cy(bl,.09,.1,.03,'#2c2230',0,.015,0,20);add(bl,new T.SphereGeometry(.08,20,10,0,Math.PI*2,0,Math.PI/2),M('#e8ecf2',{metalness:.8,roughness:.15}),0,.03,0);sp(bl,.018,'#c9a24a',0,.12,0);
  const vs=new T.Group();vs.position.set(1.5,TOP,-.05);ctr.add(vs);add(vs,new T.CylinderGeometry(.05,.07,.3,16),new T.MeshStandardMaterial({color:'#d8f1ff',transparent:true,opacity:.45,roughness:.05}),0,.15,0).castShadow=false;cy(vs,.006,.006,.45,'#3f8f4a',0,.3,0,6);sp(vs,.05,'#e8452c',0,.53,0);
  // Bernard
  const npc=makeNPC(room,{x:.1,shirt:'#7a1f2b',legs:'#3a1a20',skin:'#c98e66',lid:'#a86f4a',brow:'#c4c9d8',browY:.12,sleeve:true,hx:-.03});
  const R=npc.R,head=npc.head;
  for(let k=0;k<4;k++)for(const s of[-1,1])sp(R,.025,brass,s*.1,1.66-k*.13,.24).castShadow=false;
  for(const s of[-1,1]){bx(R,.2,.04,.2,brass,s*.32,1.78,0);bx(head,.06,.16,.2,'#c4c9d8',s*.28,-.02,-.02);}
  bx(R,.34,.08,.05,'#7a1f2b',0,1.79,.2);
  for(const i of[0,1])handOf(npc,i).material=M('#ffffff',{roughness:.6});
  cy(head,.34,.3,.15,'#7a1f2b',0,.31,0,28);cy(head,.305,.305,.05,brass,0,.24,0,28);
  const vz=add(head,new T.CylinderGeometry(.31,.31,.02,28,1,false,-Math.PI/2,Math.PI),M('#1c1f33',{roughness:.2}),0,.22,.03);vz.scale.z=1.4;vz.rotation.x=.25;
  foldArms(npc);
  return {npc,tick,cam:CAM()};
}

/* ---------- Voltage Electronics: Dev, floor clerk ---------- */
function buildVoltage(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#1f2440',wall:tex(128,128,(c,W)=>{c.fillStyle='#262c4d';c.fillRect(0,0,W,W);c.fillStyle='#2f3660';c.fillRect(0,0,W,3);c.fillRect(0,0,3,W);},[20,12]),floor:M('#8d97a3',{roughness:.3}),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#ffc63d';c.fillRect(0,0,W,H);c.fillStyle='#1c1f33';for(let k=0;k<4;k++){const x=k*128+40;c.beginPath();c.moveTo(x+30,40);c.lineTo(x,130);c.lineTo(x+26,130);c.lineTo(x+10,210);c.lineTo(x+56,110);c.lineTo(x+30,110);c.lineTo(x+46,40);c.fill();}},[3,1]),top:M('#1c1f33',{roughness:.25}),light:{sky:0xdfe6ff,ground:0x2a2a40,hemi:.55}});
  const neon=board(room,2.3,.56,(c,W,H)=>{c.fillStyle='#14182e';c.fillRect(0,0,W,H);c.shadowColor='#ffd23f';c.shadowBlur=26;fit(c,'⚡ VOLTAGE',W/2,H*.46,W*.86,800,H*.62,F,'#ffe07a');c.shadowBlur=0;fit(c,'THE LATEST MODEL (UNTIL THURSDAY)',W/2,H*.86,W*.8,800,H*.13,NUN,'#9aa3c0');},0,3.25,-2.2,{glow:.7});
  tick.push((dt,t,calm)=>{neon.emissiveIntensity=calm?.7:(Math.sin(t*11)>.97?.3:.7);});
  // a wall of TVs, all showing different channels
  const chans=[(c,W,H)=>{['#fff','#ffc63d','#11a39a','#3f9b4f','#e06a9a','#e8452c','#2f7de1'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(i*W/7,0,W/7+1,H);});},
    (c,W,H)=>{c.fillStyle='#9fd3f0';c.fillRect(0,0,W,H);c.fillStyle='#ffc63d';c.beginPath();c.arc(W*.7,H*.35,H*.2,0,7);c.fill();c.fillStyle='#3f9b4f';c.beginPath();c.moveTo(0,H);c.lineTo(W*.35,H*.4);c.lineTo(W*.7,H);c.fill();c.fillStyle='#2f7a3c';c.beginPath();c.moveTo(W*.4,H);c.lineTo(W*.75,H*.55);c.lineTo(W,H);c.fill();},
    (c,W,H)=>{c.fillStyle='#1d3557';c.fillRect(0,0,W,H);c.fillStyle='#e8452c';c.fillRect(0,H*.68,W,H*.18);fit(c,'BREAKING: STUFF',W/2,H*.77,W*.9,800,H*.13,NUN,'#fff');c.fillStyle='#f2c9a8';c.beginPath();c.arc(W/2,H*.36,H*.15,0,7);c.fill();c.fillStyle='#2c3150';c.fillRect(W*.36,H*.5,W*.28,H*.18);},
    (c,W,H)=>{c.fillStyle='#ff5b3a';c.fillRect(0,0,W,H);fit(c,'SALE',W/2,H*.42,W*.8,800,H*.42,F,'#ffe07a');fit(c,'ON EVERYTHING*',W/2,H*.75,W*.8,800,H*.14,NUN,'#fff');}];
  const chT=chans.map(d=>tex(160,100,d));const screens=[];
  for(let r=0;r<2;r++)for(let k=0;k<3;k++){const x=-2.6+k*.62,y=2.0+r*.62;bx(room,.58,.4,.06,'#14182e',x,y,-2.24);const m=new T.MeshStandardMaterial({map:chT[(r*3+k)%4],emissive:'#ffffff',emissiveMap:chT[(r*3+k)%4],emissiveIntensity:.55,roughness:.4});add(room,new T.PlaneGeometry(.52,.34),m,x,y,-2.205).castShadow=false;screens.push(m);}
  let sw=0,ph=0;tick.push((dt,t,calm)=>{if(calm)return;sw+=dt;if(sw>2.2){sw=0;ph++;screens.forEach((m,i)=>{if((i+ph)%2){const tx=chT[(i+ph)%4];m.map=tx;m.emissiveMap=tx;}});}});
  // scooter on a slow turntable, and a fridge
  const tt=new T.Group();tt.position.set(1.45,.9,-1.7);room.add(tt);cy(tt,.62,.66,.12,'#c4c9d8',0,0,0,32);
  const sco=new T.Group();sco.position.y=.06;tt.add(sco);const red=M('#e8452c',{roughness:.3});
  bx(sco,.9,.06,.22,red,0,.18,0);for(const s of[-1,1])cy(sco,.13,.13,.08,'#1c1f33',s*.4,.13,0,18).rotation.x=Math.PI/2;
  const stem=cy(sco,.025,.025,.75,'#c4c9d8',.36,.55,0,8);stem.rotation.z=.18;cy(sco,.02,.02,.42,'#1c1f33',.29,.92,0,8).rotation.x=Math.PI/2;bx(sco,.36,.18,.2,red,-.26,.3,0);
  tick.push((dt,t,calm)=>{if(!calm)tt.rotation.y+=dt*.35;});
  const fr=new T.Group();fr.position.set(2.6,0,-1.85);room.add(fr);bx(fr,.8,2.1,.6,'#f4f7fb',0,1.05,0);bx(fr,.8,.02,.62,'#c4c9d8',0,1.4,0);bx(fr,.04,.5,.06,'#8d97a3',-.32,1.75,.32);bx(fr,.04,.4,.06,'#8d97a3',-.32,1.05,.32);
  paperNote(fr,.3,.2,'$550','it hums',.12,1.7,.305,.05);
  // counter: cable basket, laptop, warranty pitch
  const bs=new T.Group();bs.position.set(-1.45,TOP,-.02);ctr.add(bs);add(bs,new T.CylinderGeometry(.2,.16,.18,16,1,true),M('#8d97a3',{wireframe:true}),0,.09,0);
  for(let k=0;k<6;k++){const ca=add(bs,new T.TorusGeometry(.08+k*.01,.012,6,16),['#1c1f33','#ffffff','#e8452c','#2f7de1','#ffc63d','#1c1f33'][k],(k%3-1)*.06,.16+k*.012,(k%2-.5)*.06);ca.rotation.set(1+k*.5,k,.3);}
  tent(ctr,.34,.19,'CABLES $40','each. yes, each.',-.92,TOP,.22,.12,48);
  const lp=new T.Group();lp.position.set(1.35,TOP,-.02);lp.rotation.y=-.25;ctr.add(lp);bx(lp,.44,.02,.3,'#c4c9d8',0,.01,0);
  const scr=new T.Group();scr.position.set(0,.02,-.15);scr.rotation.x=-.25;lp.add(scr);bx(scr,.44,.3,.015,'#c4c9d8',0,.15,0);
  add(scr,new T.PlaneGeometry(.4,.26),new T.MeshStandardMaterial({map:chT[1],emissive:'#ffffff',emissiveMap:chT[1],emissiveIntensity:.5}),0,.15,.009).castShadow=false;
  // Dev
  const npc=makeNPC(room,{x:.1,shirt:'#e0a800',legs:'#2b3350',skin:'#8d5a3b',lid:'#734528',brow:'#1c1f33',browLift:.8});
  const R=npc.R,head=npc.head,hairM=M('#24170f',{roughness:.8});
  for(const s of[-1,1]){const cl=bx(R,.16,.04,.1,'#c48a00',s*.09,1.79,.18);cl.rotation.z=-s*.35;}
  for(const s of[-1,1]){const ly=bx(R,.025,.32,.01,'#2f7de1',s*.07,1.62,.238);ly.rotation.z=s*.2;ly.castShadow=false;}
  nameTag(R,'DEV','','#ffffff','#1c1f33',0,1.42,.242,.24);
  hairCap(head,hairM,.12,.45);const hr=rng(4);for(let k=0;k<11;k++){const a=k/11*Math.PI*2,rad=.16+hr()*.08;sp(head,.1+hr()*.03,hairM,Math.cos(a)*rad,.32+hr()*.06,Math.sin(a)*rad*.8-.04);}
  leanArm(npc,1);
  return {npc,tick,cam:CAM()};
}

/* ---------- Threadline Outfitters: Margaux, stylist ---------- */
function buildThreads(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#fbe6ee',wall:tex(128,128,(c,W)=>{c.fillStyle='#fbe2ec';c.fillRect(0,0,W,W);c.fillStyle='#f6cddd';c.fillRect(0,0,W/2,W);},[24,1]),floor:tex(256,64,(c,W,H)=>{c.fillStyle='#e9d2b4';c.fillRect(0,0,W,H);c.fillStyle='#dcc3a2';for(let k=0;k<4;k++)c.fillRect(0,k*16,W,2);},[8,30]),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.fillStyle='#e06a9a';c.fillRect(0,0,W,14);c.fillRect(0,H-20,W,20);c.strokeStyle='#1c1f33';c.lineWidth=6;for(let k=0;k<3;k++){const x=k*170+85;c.beginPath();c.arc(x,H*.36,12,Math.PI,0);c.moveTo(x,H*.36+12);c.lineTo(x,H*.45);c.lineTo(x-60,H*.7);c.lineTo(x+60,H*.7);c.closePath();c.stroke();}},[3,1]),top:M('#f6cddd',{roughness:.3}),light:{sky:0xfff0f6}});
  board(room,2.3,.56,(c,W,H)=>{c.fillStyle='#1c1f33';c.fillRect(0,0,W,H);c.shadowColor='#ff9ec4';c.shadowBlur=24;c.save();c.translate(W/2,H*.48);c.fillStyle='#ffd1e3';c.font=`600 ${Math.round(H*.7)}px ${HAND}`;c.textAlign='center';c.textBaseline='middle';c.fillText('Threadline',0,0);c.restore();c.shadowBlur=0;fit(c,'OUTFITTERS · EST. LAST SEASON',W/2,H*.88,W*.8,800,H*.12,NUN,'#c9cede');},0,3.25,-2.2,{glow:.45});
  // clothes rack
  const rk=new T.Group();rk.position.set(-2.05,0,-1.8);room.add(rk);const chrome=M('#c4c9d8',{metalness:.7,roughness:.2});
  cy(rk,.02,.02,1.5,chrome,0,2.6,0,8).rotation.z=Math.PI/2;for(const s of[-1,1])cy(rk,.02,.02,2.6,chrome,s*.75,1.3,0,8);
  ['#e8452c','#2f7de1','#ffc63d','#11a39a','#ffffff','#7a4fc9'].forEach((col,i)=>{const sh=new T.Group();sh.position.set(-.6+i*.24,2.6,-.06+i*.025);rk.add(sh);add(sh,new T.TorusGeometry(.03,.006,6,10,Math.PI*1.3),chrome,0,.03,0).castShadow=false;
    const g=new T.BoxGeometry(.4,.62,.05),pa=g.attributes.position;for(let k=0;k<pa.count;k++)if(pa.getY(k)<0)pa.setX(k,pa.getX(k)*.82);g.computeVertexNormals();add(sh,g,M(col,{roughness:.7}),0,-.34,0);for(const s of[-1,1]){const sl=bx(sh,.1,.26,.045,col,s*.24,-.16,0);sl.rotation.z=s*.35;}});
  // a mannequin dressed better than you
  const mq=new T.Group();mq.position.set(2.05,0,-1.75);room.add(mq);const skinM=M('#efe3cf',{roughness:.35});
  cy(mq,.25,.28,.06,'#1c1f33',0,.03,0,20);cy(mq,.025,.025,1.0,chrome,0,.5,0,8);
  const tg=new T.BoxGeometry(.84,.78,.46),pa=tg.attributes.position;for(let k=0;k<pa.count;k++)if(pa.getY(k)>0)pa.setX(k,pa.getX(k)*.74);tg.computeVertexNormals();add(mq,tg,M('#2c3150',{roughness:.5}),0,1.37,0);
  bx(mq,.82,.16,.48,'#2c3150',0,.94,0);vneck(mq,'#ffffff','#e06a9a');
  for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.4,1.68,0);a.rotation.z=s*.12;mq.add(a);cy(a,.11,.11,.58,'#2c3150',s*.02,-.28,0,10);sp(a,.12,skinM,s*.03,-.62,0);}
  cy(mq,.11,.11,.1,skinM,0,1.81,0,12);cy(mq,.29,.29,.46,skinM,0,2.09,0,28);
  const tagT=tex(128,80,(c,W,H)=>{c.fillStyle='#fbfaf5';c.fillRect(0,0,W,H);fit(c,'$450',W/2,H*.32,W*.8,800,H*.36,F,'#1c1f33');hand(c,'smile not incl.',W/2,H*.74,H*.26);});
  plane(mq,.26,.16,tagT,.5,1.0,.08).rotation.z=.1;cy(mq,.004,.004,.1,'#1c1f33',.47,1.11,.08,4);
  // mirror
  bx(room,.66,1.3,.06,M('#c9a24a',{metalness:.6,roughness:.3}),1.05,2.18,-2.24);
  board(room,.56,1.3,(c,W,H)=>{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#dfe8f2');g.addColorStop(1,'#b8c6d6');c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=10;for(const o of[.2,.38]){c.beginPath();c.moveTo(W*o,H*.1);c.lineTo(W*(o+.3),0);c.stroke();}},1.05,2.18,-2.2,{frame:false,r:.15});
  // counter: folded shirts, pincushion, fitting room sign
  ['#e06a9a','#ffffff','#2f7de1'].forEach((col,i)=>bx(ctr,.36,.06,.28,col,-1.4,TOP+.03+i*.062,-.02).rotation.y=i*.05);
  const pc=new T.Group();pc.position.set(-.78,TOP,.05);ctr.add(pc);sp(pc,.08,'#e8452c',0,.07,0).scale.y=.8;cy(pc,.02,.03,.03,'#3f9b4f',0,.13,0,8);
  for(let k=0;k<5;k++){const pn=cy(pc,.003,.003,.1,'#c4c9d8',Math.sin(k*1.3)*.04,.13,Math.cos(k*1.3)*.04,4);pn.rotation.set(Math.cos(k*1.3)*.5,0,-Math.sin(k*1.3)*.5);sp(pc,.012,['#ffc63d','#2f7de1','#ffffff'][k%3],Math.sin(k*1.3)*.06,.18,Math.cos(k*1.3)*.06);}
  // Margaux
  const npc=makeNPC(room,{x:.1,shirt:'#e06a9a',legs:'#1c1f33',skin:'#f3cfb3',lid:'#dfae90',brow:'#1c1f33',sleeve:true,browLift:.8});
  const R=npc.R,head=npc.head,hairM=M('#1c1f33',{roughness:.35});
  // a tailor's tape measure draped round her neck, one end longer, with markings and metal tips
  const tapeT=tex(32,256,(c,W,H)=>{c.fillStyle='#ffd23f';c.fillRect(0,0,W,H);c.fillStyle='#1c1f33';for(let k=0;k<32;k++)c.fillRect(0,k*8,k%4?10:18,2);for(let k=1;k<8;k++){c.save();c.translate(W*.72,k*32);c.rotate(Math.PI/2);c.font='800 12px Nunito, sans-serif';c.textAlign='center';c.fillText(String(k*4),0,0);c.restore();}},[1,1]);
  const tapeM=new T.MeshStandardMaterial({map:tapeT,roughness:.6});
  [[-.14,.56,1.49,.1],[.15,.4,1.57,-.08]].forEach(([x,len,y,rz])=>{const tp=bx(R,.07,len,.012,tapeM,x,y,.242);tp.rotation.z=rz;tp.castShadow=false;bx(R,.072,.025,.016,M('#c4c9d8',{metalness:.7,roughness:.25}),x+Math.sin(rz)*len/2,y-len/2,.243).castShadow=false;});
  add(R,new T.TorusGeometry(.14,.03,6,20,Math.PI),tapeM,0,1.8,.1).rotation.x=Math.PI/2-.2;
  hairCap(head,hairM,.12,.42);const swp=bx(head,.44,.1,.2,hairM,-.06,.25,.19);swp.rotation.set(.3,0,.25);
  for(const s of[-1,1])sp(head,.025,'#ffffff',s*.3,-.11,.02);
  const shades=M('#1c1f33',{roughness:.2,metalness:.3});for(const s of[-1,1]){const g=sp(head,.07,shades,s*.09,.35,.19);g.scale.set(1.1,.7,.3);g.rotation.x=-.9;}
  nameTag(R,'MARGAUX','STYLIST · NOT A THERAPIST','#1c1f33','#ffd1e3',0,1.38,.238,.32);
  leanArm(npc,0);npc.arms[1].rotation.set(-.4,0,-.2);
  return {npc,tick,cam:CAM()};
}

/* ---------- Northgate College: Dr. Halloway, admissions ---------- */
function buildCollege(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#efe2c8',wall:tex(128,128,(c,W)=>{c.fillStyle='#f1e4c8';c.fillRect(0,0,W,W);c.fillStyle='rgba(160,120,60,.06)';for(let k=0;k<20;k++)c.fillRect((k*37)%W,(k*53)%W,10,10);},[12,7]),floor:'#7a5232',
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#5a3d25';c.fillRect(0,0,W,H);c.strokeStyle='#3f2a17';c.lineWidth=8;for(let k=0;k<4;k++)c.strokeRect(k*128+14,24,100,H-48);c.fillStyle='#7a1f2b';c.beginPath();c.moveTo(256,70);c.lineTo(300,90);c.lineTo(300,150);c.lineTo(256,190);c.lineTo(212,150);c.lineTo(212,90);c.closePath();c.fill();c.fillStyle='#e8c766';fit(c,'N',256,132,60,800,60,F,'#e8c766');},[3,1]),top:M('#4a2f1c',{roughness:.5}),light:{sky:0xfff1d8}});
  // pennant
  board(room,1.8,.5,(c,W,H)=>{c.fillStyle='#7a1f2b';c.beginPath();c.moveTo(0,0);c.lineTo(W,H/2);c.lineTo(0,H);c.closePath();c.fill();c.fillStyle='#e8c766';c.fillRect(0,0,W*.06,H);
    // letters shrink toward the pennant's point, so the word follows the taper
    c.textAlign='left';c.textBaseline='middle';let x=W*.1;for(const ch of 'NORTHGATE'){const room2=H*(1-x/W),fs=Math.max(8,room2*.62);c.font=`800 ${fs}px ${F}`;c.fillText(ch,x,H/2+fs*.04);x+=c.measureText(ch).width*1.02;}},.05,3.28,-2.22,{frame:false,transparent:true,rz:-.04});
  // bookshelf
  const bk=new T.Group();bk.position.set(-2.15,0,-2.0);room.add(bk);bx(bk,1.7,3.0,.06,'#3f2a17',0,1.5,-.2);for(const s of[-1,1])bx(bk,.08,3.0,.42,'#5a3d25',s*.85,1.5,0);
  const r=rng(21),bc=['#7a1f2b','#1f4d3a','#2c3150','#c48a3f','#5a3d25','#8a8240','#2f5f8a'];
  for(const sy of[1.0,1.55,2.1,2.65]){bx(bk,1.66,.05,.42,'#5a3d25',0,sy,0);let px=-.78;while(px<.72){const w=.05+r()*.06,h=.3+r()*.16,lean=r()<.12;const bg=new T.Group();bg.position.set(px+w/2+(lean?h*.12:0),sy+.025+h/2-(lean?h*.015:0),.02);if(lean)bg.rotation.z=-.25;bk.add(bg);bx(bg,w,h,.26,bc[Math.floor(r()*bc.length)],0,0,0);bx(bg,w+.002,.02,.262,'#e8c766',0,h*.3,0).castShadow=false;px+=w+.008+(lean?.07:0);}}
  wallClock(room,tick,-2.15,3.32,-2.24,.2,'#3f2a17','#7a1f2b');
  // chalkboard
  bx(room,1.86,1.12,.06,'#8a6a3a',1.75,2.45,-2.24);
  board(room,1.76,1.02,(c,W,H)=>{c.fillStyle='#2b4a3a';c.fillRect(0,0,W,H);c.fillStyle='rgba(255,255,255,.06)';c.fillRect(20,40,W*.6,30);hand(c,'TUITION ↑',W*.28,H*.18,H*.13,'#f4f1ea',-.04);hand(c,'x + y = $$$',W*.62,H*.38,H*.12,'#f4f1ea',.02);hand(c,'GPA ≠ joy',W*.3,H*.62,H*.12,'#ffe07a',-.02);hand(c,'office hours: ?',W*.68,H*.82,H*.1,'#f4f1ea',.03);c.strokeStyle='#f4f1ea';c.lineWidth=4;c.beginPath();c.arc(W*.8,H*.6,H*.08,0,7);c.stroke();c.beginPath();c.arc(W*.8,H*.66,H*.04,Math.PI*1.1,Math.PI*1.9);c.stroke();},1.75,2.45,-2.2,{frame:false,r:.9});
  // counter: globe, forms, books
  const gl=new T.Group();gl.position.set(-1.45,TOP,-.02);ctr.add(gl);cy(gl,.1,.12,.04,'#3f2a17',0,.02,0,16);cy(gl,.015,.015,.12,'#c9a24a',0,.1,0,6);
  const globeT=tex(256,128,(c,W,H)=>{c.fillStyle='#5b8fd1';c.fillRect(0,0,W,H);c.fillStyle='#7fb069';const r2=rng(8);for(let k=0;k<9;k++){c.beginPath();c.ellipse(r2()*W,20+r2()*(H-40),12+r2()*26,8+r2()*18,r2()*3,0,7);c.fill();}});
  const globe=add(gl,new T.SphereGeometry(.17,24,16),new T.MeshStandardMaterial({map:globeT,roughness:.4}),0,.33,0);globe.rotation.z=.4;
  add(gl,new T.TorusGeometry(.19,.008,6,30,Math.PI),M('#c9a24a',{metalness:.6,roughness:.3}),0,.33,0).rotation.z=Math.PI/2+.4;
  tick.push((dt,t,calm)=>{if(!calm)globe.rotation.y+=dt*.3;});
  for(let k=0;k<4;k++){const b=bx(ctr,.4-k*.03,.07,.28,['#7a1f2b','#1f4d3a','#2c3150','#c48a3f'][k],1.45,TOP+.035+k*.07,-.02);b.rotation.y=(k%2?.1:-.08);}
  // a skull on the book stack, for reasons nobody on staff will explain
  const sk=new T.Group();sk.position.set(1.45,TOP+.315,-.02);sk.rotation.y=-.15;ctr.add(sk);const bone=M('#f4f1ea',{roughness:.6}),ink=M('#1c1f33',{roughness:.5});
  cy(sk,.1,.1,.15,bone,0,.075,0,24);sp(sk,.1,bone,0,.15,0).scale.y=.55;cy(sk,.065,.065,.05,bone,0,.0,.02,20);
  for(const s of[-1,1])add(sk,new T.CircleGeometry(.025,14),ink,s*.037,.095,.1).castShadow=false;
  const ns=new T.Shape();ns.moveTo(0,.02);ns.lineTo(.013,-.008);ns.lineTo(-.013,-.008);ns.closePath();add(sk,new T.ShapeGeometry(ns),ink,0,.052,.1).castShadow=false;
  for(let k=0;k<5;k++)bx(sk,.006,.026,.004,ink,-.024+k*.012,.012,.086).castShadow=false;bx(sk,.07,.005,.004,ink,0,.012,.086).castShadow=false;
  // Dr. Halloway
  const npc=makeNPC(room,{x:.1,shirt:'#7b5a3a',legs:'#3f2a17',skin:'#e8b892',lid:'#cf9670',brow:'#f4f1ea',browY:.11,sleeve:true,browLift:.9});
  const R=npc.R,head=npc.head,white=M('#f4f1ea',{roughness:.7});
  vneck(R,'#ffffff');bowtie(R,'#7a1f2b');
  npc.brows.forEach(b=>{b.scale.set(1.25,1.7,1);});
  for(const s of[-1,1]){bx(head,.07,.2,.34,white,s*.28,.02,-.06);const tf=sp(head,.08,white,s*.27,.15,-.06);tf.scale.set(.7,1,1.4);}
  bx(head,.5,.18,.08,white,0,.02,-.27);
  const gt=bx(head,.1,.07,.04,white,.01,-.215,.27);gt.castShadow=false;
  leanArm(npc,1);npc.arms[0].rotation.z=-.08;
  return {npc,tick,cam:CAM()};
}

/* ---------- Ironworks Plant: Gus, foreman ---------- */
function buildIron(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#c9ccd2',wall:tex(64,64,(c,W)=>{const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#7d8794');g.addColorStop(.5,'#a3adb9');g.addColorStop(1,'#7d8794');c.fillStyle=g;c.fillRect(0,0,W,W);},[40,1]),wallR:.5,floor:'#9a9a94',
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#4a525c';c.fillRect(0,0,W,H);for(let k=-2;k<20;k++){c.fillStyle=k%2?'#1c1f33':'#ffc63d';c.beginPath();c.moveTo(k*32,0);c.lineTo(k*32+32,0);c.lineTo(k*32+12,46);c.lineTo(k*32-20,46);c.fill();}c.fillStyle='#3a4048';for(let k=0;k<8;k++){c.beginPath();c.arc(32+k*64,H-40,6,0,7);c.fill();}},[3,1]),top:M('#b8c0ca',{roughness:.3,metalness:.6}),light:{sky:0xeef2ff,ground:0x5a5a55,hemi:.6}});
  const pipeM=M('#c0603a',{roughness:.4,metalness:.4}),steelM=M('#8d97a3',{roughness:.3,metalness:.6});
  cy(room,.12,.12,14,pipeM,0,3.62,-2.05,16).rotation.z=Math.PI/2;for(let k=-3;k<4;k++)cy(room,.15,.15,.08,steelM,k*1.4,3.62,-2.05,16).rotation.z=Math.PI/2;
  cy(room,.1,.1,4,pipeM,-2.75,1.8,-2.08,14);cy(room,.13,.13,.08,steelM,-2.75,2.4,-2.08,14);
  const valve=new T.Group();valve.position.set(-2.75,2.4,-1.92);room.add(valve);add(valve,new T.TorusGeometry(.18,.025,8,24),'#e8452c',0,0,0);for(let k=0;k<3;k++)bx(valve,.36,.03,.03,'#e8452c',0,0,0).rotation.z=k*Math.PI/3;
  // pressure gauge, a little nervous
  const gg=new T.Group();gg.position.set(-2.0,2.9,-2.2);room.add(gg);cy(gg,.24,.24,.08,steelM,0,0,0,28).rotation.x=Math.PI/2;
  add(gg,new T.CircleGeometry(.2,28),new T.MeshStandardMaterial({map:tex(128,128,(c,W)=>{c.fillStyle='#fff';c.fillRect(0,0,W,W);c.lineWidth=10;c.strokeStyle='#3f9b4f';c.beginPath();c.arc(64,64,50,Math.PI*.75,Math.PI*1.4);c.stroke();c.strokeStyle='#ffc63d';c.beginPath();c.arc(64,64,50,Math.PI*1.4,Math.PI*1.9);c.stroke();c.strokeStyle='#e8452c';c.beginPath();c.arc(64,64,50,Math.PI*1.9,Math.PI*2.25);c.stroke();fit(c,'PSI',64,92,60,800,18,NUN,'#1c1f33');}),roughness:.5}),0,0,.045).castShadow=false;
  const nd=new T.Group();nd.position.z=.05;gg.add(nd);bx(nd,.012,.16,.006,'#c62f2a',0,.07,0);
  tick.push((dt,t,calm)=>{nd.rotation.z=calm?-.4:-.5+Math.sin(t*1.3)*.25+Math.sin(t*17)*.04;});
  // the safety board
  board(room,2.3,.7,(c,W,H)=>{c.fillStyle='#ffffff';c.fillRect(0,0,W,H);c.fillStyle='#3f9b4f';c.fillRect(0,0,W,H*.22);fit(c,'SAFETY FIRST',W/2,H*.11,W*.6,800,H*.15,NUN,'#ffffff');fit(c,'DAYS WITHOUT AN ACCIDENT',W*.36,H*.6,W*.64,800,H*.17,F,'#1c1f33');c.fillStyle='#1c1f33';c.fillRect(W*.71,H*.3,W*.15,H*.6);hand(c,'3',W*.785,H*.6,H*.5,'#f4f1ea',0);hand(c,'(ish)',W*.93,H*.66,H*.2,'#2a4bb5',-.08);},.05,3.15,-2.2,{frame:'#3f9b4f'});
  // punch clock with time cards
  const pc=new T.Group();pc.position.set(1.65,2.3,-2.2);room.add(pc);bx(pc,.6,.8,.24,'#c48a3f',0,0,.06);bx(pc,.3,.06,.1,'#1c1f33',0,-.28,.2);
  const pT=[];wallClock(pc,pT,0,.12,.19,.2,'#8a6a3a','#e8452c');tick.push(...pT);
  const rack=new T.Group();rack.position.set(2.4,2.3,-2.22);room.add(rack);bx(rack,.4,.9,.04,'#6f7882',0,0,0);for(let k=0;k<5;k++){bx(rack,.36,.03,.06,'#4a525c',0,-.38+k*.19,.04);bx(rack,.12,.22,.005,'#fbfaf5',-.08+(k%3)*.08,-.28+k*.19,.065);}
  // a gear that just keeps going
  const gr=new T.Group();gr.position.set(2.65,3.2,-2.15);room.add(gr);cy(gr,.3,.3,.1,steelM,0,0,0,24).rotation.x=Math.PI/2;cy(gr,.08,.08,.14,'#4a525c',0,0,0,12).rotation.x=Math.PI/2;for(let k=0;k<10;k++){const tth=bx(gr,.1,.12,.1,steelM,Math.cos(k*Math.PI/5)*.34,Math.sin(k*Math.PI/5)*.34,0);tth.rotation.z=k*Math.PI/5;}
  tick.push((dt,t,calm)=>{if(!calm)gr.rotation.z+=dt*.5;});
  // bench: lunchbox, thermos, wrench, clipboard
  const lb=new T.Group();lb.position.set(-1.45,TOP,-.02);ctr.add(lb);bx(lb,.4,.22,.22,'#e8452c',0,.11,0);add(lb,new T.TorusGeometry(.08,.015,6,14,Math.PI),'#1c1f33',0,.22,0);bx(lb,.41,.02,.23,'#c62f2a',0,.16,0);
  cy(ctr,.07,.07,.34,'#2f7a3c',-1.0,TOP+.17,-.05,16);cy(ctr,.075,.075,.06,'#c4c9d8',-1.0,TOP+.36,-.05,16);
  const wr=new T.Group();wr.position.set(1.0,TOP+.012,.12);wr.rotation.y=.5;ctr.add(wr);bx(wr,.36,.02,.05,steelM,0,0,0);cy(wr,.06,.06,.02,steelM,.2,0,0,12);cy(wr,.05,.05,.02,steelM,-.2,0,0,12);
  // Gus
  const npc=makeNPC(room,{x:.1,shirt:'#6f7882',legs:'#2b3350',skin:'#b8764f',lid:'#9a5f3c',brow:'#2a1a12',browLift:.7});
  const R=npc.R,head=npc.head,hv=M('#ff7a1a',{roughness:.5}),refl=M('#e8ecf2',{roughness:.2,metalness:.5});
  for(const s of[-1,1]){const vp=bx(R,.26,.66,.02,hv,s*.18,1.42,.238);vp.castShadow=false;for(const yy of[1.3,1.5])bx(R,.26,.04,.01,refl,s*.18,yy,.25).castShadow=false;bx(R,.1,.24,.02,hv,s*.2,1.68,.236).rotation.z=-s*.3;}
  nameTag(R,'GUS','FOREMAN · 30 YEARS','#ffc63d','#1c1f33',.18,1.62,.252,.2);
  const hat=M('#ffc63d',{roughness:.35});add(head,new T.SphereGeometry(.32,24,12,0,Math.PI*2,0,Math.PI/2),hat,0,.15,0).scale.y=.78;cy(head,.4,.4,.025,hat,0,.15,.03,28);bx(head,.06,.12,.5,hat,0,.32,0);
  const beard=M('#2a1a12',{roughness:.8});bx(head,.46,.07,.3,beard,0,-.24,.12).castShadow=false;for(const s of[-1,1])bx(head,.05,.16,.18,beard,s*.27,-.12,.05);
  leanArm(npc,0);npc.arms[1].rotation.z=.12;
  const cb=new T.Group();cb.position.set(-.45,TOP+.01,-.12);cb.rotation.y=.2;ctr.add(cb);bx(cb,.26,.012,.34,'#8a6a3a',0,0,0);bx(cb,.22,.004,.26,'#fbfaf5',0,.008,.02);bx(cb,.1,.02,.04,'#c4c9d8',0,.012,-.15);
  return {npc,tick,cam:CAM()};
}

/* ---------- Second Chance Pawn: Vinnie, owner and appraiser ---------- */
function buildPawn(sc){
  const {room,ctr,tick,TOP}=shop(sc,{bg:'#e9dfc4',wall:tex(128,64,(c,W,H)=>{c.fillStyle='#a39a6a';c.fillRect(0,0,W,H);c.fillStyle='#8f8658';c.fillRect(0,0,W,3);c.fillRect(0,H/2,W,3);c.fillRect(0,0,3,H/2);c.fillRect(W/2,H/2,3,H/2);},[18,14]),floor:tex(128,128,(c,W)=>{c.fillStyle='#6b5a3a';c.fillRect(0,0,W,W);c.fillStyle='#5a4a2e';c.fillRect(0,0,64,64);c.fillRect(64,64,64,64);},[14,10]),
    front:tex(512,256,(c,W,H)=>{c.fillStyle='#3f2a17';c.fillRect(0,0,W,H);c.fillStyle='#5a1f2b';c.fillRect(18,22,W-36,H-60);for(let k=0;k<9;k++){const x=50+k*52,y=60+(k%3)*42;if(k%2){c.strokeStyle='#e8c766';c.lineWidth=5;c.beginPath();c.arc(x,y,12,0,7);c.stroke();c.fillStyle='#9fe0ff';c.beginPath();c.arc(x,y-14,6,0,7);c.fill();}else{c.fillStyle='#c4c9d8';c.beginPath();c.arc(x,y,14,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(x,y,10,0,7);c.fill();c.fillStyle='#1c1f33';c.fillRect(x-1,y-8,2,8);c.fillRect(x,y-1,6,2);c.fillStyle='#8a6a3a';c.fillRect(x-5,y+13,10,14);}}c.fillStyle='rgba(255,255,255,.15)';c.beginPath();c.moveTo(60,22);c.lineTo(110,22);c.lineTo(50,H-38);c.lineTo(18,H-38);c.fill();},[3,1]),
    top:new T.MeshStandardMaterial({color:'#d8f1ff',transparent:true,opacity:.55,roughness:.05}),light:{hemi:.58}});
  // neon that can't spell
  const nT=[0,1].map(i=>tex(512,140,(c,W,H)=>{c.fillStyle='#22263d';c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.font=`800 ${Math.round(H*.6)}px ${F}`;const L=['P','A','W','N'],xs=[.2,.4,.6,.8];L.forEach((l,j)=>{const on=!(i&&j===2);c.shadowColor=on?'#ff5b9a':'transparent';c.shadowBlur=on?24:0;c.fillStyle=on?'#ffb3cf':'#4a3a50';c.fillText(l,W*xs[j],H*.48);});c.shadowBlur=0;}));
  bx(room,2.0,.62,.08,'#1c1f33',0,3.3,-2.24);const nm=new T.MeshStandardMaterial({map:nT[0],emissive:'#ffffff',emissiveMap:nT[0],emissiveIntensity:.7,roughness:.5});add(room,new T.PlaneGeometry(1.9,.52),nm,0,3.3,-2.19).castShadow=false;
  let nOff=false;tick.push((dt,t,calm)=>{const off=!calm&&Math.sin(t*1.7)>.55&&Math.sin(t*23)>-.2;if(off!==nOff){nOff=off;nm.map=nm.emissiveMap=nT[off?1:0];}});
  board(room,1.7,.22,(c,W,H)=>{c.fillStyle='#22263d';c.fillRect(0,0,W,H);fit(c,'SECOND CHANCE · WE BUY ANYTHING ONCE',W/2,H/2+1,W*.92,800,H*.6,NUN,'#e8c766');},0,2.88,-2.2,{frame:false});
  // pegboard of other people's hobbies
  const pb=new T.Group();pb.position.set(-2.1,2.4,-2.22);room.add(pb);
  plane(pb,1.6,1.4,tex(256,224,(c,W,H)=>{c.fillStyle='#c9a46a';c.fillRect(0,0,W,H);c.fillStyle='#8a6a3a';for(let y=12;y<H;y+=22)for(let x=12;x<W;x+=22){c.beginPath();c.arc(x,y,3,0,7);c.fill();}}),0,0,0);
  const gtr=new T.Group();gtr.position.set(-.35,0,.08);gtr.rotation.z=-.35;pb.add(gtr);const wood=M('#c0603a',{roughness:.35});
  const b1=sp(gtr,.22,wood,0,-.3,0);b1.scale.z=.3;const b2=sp(gtr,.17,wood,0,-.02,0);b2.scale.z=.3;add(gtr,new T.CircleGeometry(.06,16),'#1c1f33',0,-.12,.07).castShadow=false;bx(gtr,.07,.6,.04,'#5a3d25',0,.38,.02);bx(gtr,.1,.14,.04,'#3f2a17',0,.74,.02);
  const tr=new T.Group();tr.position.set(.38,.3,.1);tr.rotation.z=.2;pb.add(tr);const gold=M('#e0a800',{metalness:.6,roughness:.25});cy(tr,.025,.025,.5,gold,0,0,0,10).rotation.z=Math.PI/2;add(tr,new T.CylinderGeometry(.14,.04,.18,18,1,true),M('#e0a800',{metalness:.6,roughness:.25,side:T.DoubleSide}),.32,0,0).rotation.z=-Math.PI/2;for(let k=0;k<3;k++)cy(tr,.015,.015,.08,gold,-.05+k*.06,.06,0,6);
  paperNote(pb,.3,.19,'$40','BARELY PLAYED',-.1,-.5,.06,-.06,{print:true});paperNote(pb,.3,.19,'$65','ONE OWNER. KIND OF',.42,.02,.06,.05,{print:true});
  // shelf with a TV that only gets static, and a trophy
  const sh=new T.Group();sh.position.set(2.1,0,-2.0);room.add(sh);bx(sh,1.5,.05,.45,'#5a3d25',0,1.85,0);bx(sh,1.5,.05,.45,'#5a3d25',0,2.65,0);
  bx(sh,.6,.46,.4,'#6b5a3a',-.25,2.11,0);const stT=[0,1].map(i=>tex(64,48,(c,W,H)=>{const r2=rng(3+i*7);for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const v=Math.floor(r2()*200+40);c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(x,y,2,2);}}));
  const tvM=new T.MeshStandardMaterial({map:stT[0],emissive:'#ffffff',emissiveMap:stT[0],emissiveIntensity:.45});add(sh,new T.PlaneGeometry(.44,.32),tvM,-.28,2.12,.205).castShadow=false;
  let sT=0;tick.push((dt,t,calm)=>{if(calm)return;sT+=dt;if(sT>.12){sT=0;const k=tvM.map===stT[0]?1:0;tvM.map=tvM.emissiveMap=stT[k];}});
  cy(sh,.02,.02,.2,'#c4c9d8',-.4,2.42,0,6).rotation.z=.4;cy(sh,.02,.02,.2,'#c4c9d8',-.15,2.42,0,6).rotation.z=-.4;
  const tp=new T.Group();tp.position.set(.42,1.88,0);sh.add(tp);bx(tp,.2,.12,.16,'#3f2a17',0,.06,0);cy(tp,.02,.02,.14,gold,0,.19,0,8);add(tp,new T.CylinderGeometry(.11,.05,.18,16,1,true),M('#e0a800',{metalness:.6,roughness:.25,side:T.DoubleSide}),0,.35,0);
  paperNote(tp,.3,.15,'2ND PLACE','SOMEONE\'S PROUDEST DAY',0,.07,.085,0,{print:true});
  const lamp=new T.Group();lamp.position.set(-.35,2.68,0);sh.add(lamp);cy(lamp,.08,.1,.04,'#2c3150',0,.02,0,14);cy(lamp,.015,.015,.3,'#c4c9d8',0,.18,0,6);add(lamp,new T.CylinderGeometry(.08,.16,.18,16,1,true),M('#e06a9a',{side:T.DoubleSide}),0,.38,0);
  // a security camera that is obviously real
  const cam=new T.Group();cam.position.set(2.65,3.45,-2.1);cam.rotation.set(.35,-.5,0);room.add(cam);bx(cam,.12,.06,.06,'#c4c9d8',0,.04,-.08);bx(cam,.16,.14,.3,'#e8ecf2',0,0,.1);cy(cam,.05,.05,.04,'#1c1f33',0,0,.27,12).rotation.x=Math.PI/2;
  const rl=new T.MeshStandardMaterial({color:'#ff3b30',emissive:'#ff3b30',emissiveIntensity:1});sp(cam,.015,rl,.05,.05,.26).castShadow=false;
  tick.push((dt,t,calm)=>{rl.emissiveIntensity=calm||Math.sin(t*3)>0?1:.05;});
  paperNote(room,.36,.2,'SMILE!','it works. probably',2.5,3.05,-2.2,.08);
  // counter: scratch cards, a watch on velvet, no refunds
  const sd=new T.Group();sd.position.set(-1.45,TOP,-.05);ctr.add(sd);add(sd,new T.BoxGeometry(.34,.3,.24),new T.MeshStandardMaterial({color:'#e8f6ff',transparent:true,opacity:.3,roughness:.05}),0,.15,0).castShadow=false;
  const scT=tex(128,192,(c,W,H)=>{c.fillStyle='#ffc63d';c.fillRect(0,0,W,H);c.fillStyle='#e8452c';fit(c,'LUCKY',W/2,30,W*.8,800,32,F,'#e8452c');for(let k=0;k<3;k++){c.fillStyle='#9aa3b0';c.fillRect(14+k*36,58,30,30);}fit(c,'$1,000',W/2,118,W*.8,800,34,F,'#1c1f33');fit(c,'ODDS: NO',W/2,162,W*.84,900,24,NUN,'#1c1f33');});
  cy(sd,.06,.06,.3,'#ffc63d',0,.2,0,14).rotation.z=Math.PI/2;
  for(let k=0;k<2;k++){const tk=plane(sd,.16,.24,scT,-.04+k*.1,.08-k*.02,.13+k*.004);tk.rotation.z=(k?-.06:.04);}
  const vp=new T.Group();vp.position.set(.85,TOP,.05);ctr.add(vp);bx(vp,.3,.03,.22,'#5a1f2b',0,.015,0);const wt=add(vp,new T.TorusGeometry(.055,.015,8,20),gold,0,.045,0);wt.rotation.x=Math.PI/2;add(vp,new T.CircleGeometry(.045,18),M('#ffffff'),0,.056,0).rotation.x=-Math.PI/2;
  tent(ctr,.36,.19,'NO REFUNDS','no feelings either',1.4,TOP,.2,-.12,44);
  // Vinnie
  const npc=makeNPC(room,{x:.1,shirt:'#8a8240',legs:'#2b3350',skin:'#dba57c',lid:'#bd8660',brow:'#1c1f33',browLift:.8});
  const R=npc.R,head=npc.head,hairM=M('#1c1f33',{roughness:.15,metalness:.1});
  for(const s of[-1,1])bx(R,.08,.74,.01,'#e9dfc4',s*.15,1.37,.236).castShadow=false;
  for(const s of[-1,1]){const cl=bx(R,.18,.04,.1,'#6b652f',s*.1,1.79,.18);cl.rotation.z=-s*.35;}
  add(R,new T.TorusGeometry(.12,.012,6,24),gold,0,1.72,.16).rotation.x=Math.PI/2-.9;
  hairCap(head,hairM,.12,.38);bx(head,.56,.26,.08,hairM,0,.02,-.26);
  cy(head,.312,.312,.035,'#1c1f33',0,.2,0,28);const lp=cy(head,.055,.06,.1,'#1c1f33',.1,.24,.33,14);lp.rotation.x=Math.PI/2-.3;add(head,new T.CircleGeometry(.045,14),M('#9fd3f0',{roughness:.05,metalness:.4}),.1,.256,.381).rotation.x=-.3;
  // toothpick parked in the corner of his mouth
  const tg=new T.Group();tg.position.set(.068,-.128,.3);tg.rotation.set(0,-.5,-.3);head.add(tg);const tpk=cy(tg,.006,.006,.13,'#e9c896',.06,0,0,5);tpk.rotation.z=Math.PI/2;tpk.castShadow=false;
  foldArms(npc);
  return {npc,tick,cam:CAM()};
}

/* ---------- Willow Park: Ranger Fern ---------- */
function buildPark(sc){
  sc.background=new T.Color('#bfe6ff');
  sc.add(new T.HemisphereLight(0xdff2ff,0x6a9a50,.7));
  const key=new T.DirectionalLight(0xfff4dc,.95);key.position.set(4,8,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-4,near:1,far:40});key.shadow.bias=-.0008;sc.add(key);
  const room=new T.Group();sc.add(room);const tick=[];
  const sky=tex(64,256,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#8fcdf2');g.addColorStop(1,'#e8f6ff');c.fillStyle=g;c.fillRect(0,0,W,H);});
  add(room,new T.PlaneGeometry(80,30),new T.MeshBasicMaterial({map:sky}),0,10,-30).castShadow=false;
  for(const [hx,hr,c] of [[-14,9,'#8cc47a'],[6,12,'#7fb069'],[22,8,'#8cc47a']]){const h=add(room,new T.SphereGeometry(hr,24,12,0,Math.PI*2,0,Math.PI/2),M(c,{roughness:.9}),hx,-1,-26);h.scale.y=.45;h.castShadow=false;}
  add(room,new T.PlaneGeometry(80,60),M('#86c06c',{roughness:.9}),0,0,-15).rotation.x=-Math.PI/2;
  const path=add(room,new T.RingGeometry(4.2,5.0,48),M('#e2cf9c',{roughness:.9}),.6,.01,-9.5);path.rotation.x=-Math.PI/2;path.castShadow=false;
  const pond=add(room,new T.CircleGeometry(3.4,48),M('#5b9fd8',{roughness:.15,metalness:.2}),.6,.03,-9.5);pond.rotation.x=-Math.PI/2;pond.castShadow=false;
  const rim=add(room,new T.RingGeometry(3.4,3.7,48),M('#b0a080',{roughness:.9}),.6,.025,-9.5);rim.rotation.x=-Math.PI/2;rim.castShadow=false;
  // ducks gliding in a lazy loop
  const duck=(c)=>{const d=new T.Group();bx(d,.5,.24,.3,c,0,.12,0);sp(d,.14,c==='#ffffff'?'#ffffff':'#3f8f4a',.24,.34,0);const bk=bx(d,.14,.05,.1,'#ff9a1a',.38,.32,0);bk.castShadow=false;bx(d,.14,.12,.24,c,-.26,.2,0).rotation.z=.5;return d;};
  const ducks=[0,1,2,3].map(k=>{const d=duck(k%2?'#ffffff':'#c48a3f');room.add(d);d.userData.a=k*Math.PI/2;return d;});
  tick.push((dt,t,calm)=>ducks.forEach((d,k)=>{if(!calm)d.userData.a+=dt*.12;const a=d.userData.a;d.position.set(.6+Math.cos(a)*2.1,.03,-9.5+Math.sin(a)*1.6);d.rotation.y=Math.atan2(-1.6*Math.cos(a),-2.1*Math.sin(a));}));
  // Gerald, a goose, staring at you
  const gz=new T.Group();gz.position.set(-1.7,0,-5.6);gz.rotation.y=.3;room.add(gz);const gw=M('#e8ecf2',{roughness:.7});
  for(const s of[-1,1])cy(gz,.025,.025,.3,'#ff9a1a',s*.08,.15,0,6);bx(gz,.34,.3,.56,gw,0,.45,0);cy(gz,.06,.07,.5,'#2c3150',0,.85,.18,10).rotation.x=-.15;sp(gz,.1,'#2c3150',0,1.12,.22);
  const gb=bx(gz,.07,.05,.14,'#ff9a1a',0,1.1,.35);gb.castShadow=false;for(const s of[-1,1])sp(gz,.018,'#ffffff',s*.06,1.15,.3).castShadow=false;bx(gz,.14,.05,.03,'#ffffff',0,1.06,.29).castShadow=false;
  // willows
  const willow=(x,z,s)=>{const w=new T.Group();w.position.set(x,0,z);w.scale.setScalar(s);room.add(w);cy(w,.22,.34,2.6,'#7a5232',0,1.3,0,10);const cp=sp(w,1.5,M('#6aa84f',{roughness:.8}),0,3.0,0);cp.scale.y=.6;
    const strands=new T.Group();strands.position.y=2.9;w.add(strands);const sm=M('#7fb85e',{roughness:.8});for(let k=0;k<26;k++){const a=k/26*Math.PI*2,r2=1.0+(k%3)*.12,L=1.6+(k%4)*.25;const st=bx(strands,.12,L,.12,sm,Math.cos(a)*r2,-.15-L/2,Math.sin(a)*r2);st.castShadow=false;}
    tick.push((dt,t,calm)=>{strands.rotation.z=calm?0:Math.sin(t*.8+x)*.025;});};
  willow(-4.6,-8.5,1.1);willow(5.4,-10.5,1.2);
  // a bench with a plaque
  const bn=new T.Group();bn.position.set(3.1,0,-5.4);bn.rotation.y=-.3;room.add(bn);for(let k=0;k<3;k++)bx(bn,1.5,.06,.14,'#a0683a',0,.5,-.18+k*.17);for(let k=0;k<2;k++)bx(bn,1.5,.12,.05,'#a0683a',0,.75+k*.18,-.26);for(const s of[-1,1])bx(bn,.06,.5,.5,'#2c3150',s*.68,.25,-.05);
  bx(bn,.22,.08,.01,'#c9a24a',0,.84,-.23);
  const sg=new T.Group();sg.position.set(-3.0,0,-3.4);sg.rotation.y=.25;room.add(sg);cy(sg,.05,.05,1.4,'#7a5232',-.5,.7,0,8);cy(sg,.05,.05,1.4,'#7a5232',.5,.7,0,8);
  board(sg,1.2,.5,(c,W,H)=>{c.fillStyle='#4a6a3a';c.fillRect(0,0,W,H);fit(c,'WILLOW PARK',W/2,H*.38,W*.86,800,H*.4,F,'#f4f1ea');fit(c,'EST. 1952 · BEWARE OF GERALD',W/2,H*.78,W*.86,800,H*.14,NUN,'#dfe8c8');},0,1.25,.05,{frame:'#5a3d25'});
  // the ranger station counter
  const ctr=new T.Group();ctr.position.set(0,0,.25);room.add(ctr);
  bx(ctr,8.4,1.12,.7,mat(tex(512,256,(c,W,H)=>{c.fillStyle='#8a5b3a';c.fillRect(0,0,W,H);for(let k=0;k<5;k++){c.fillStyle=k%2?'#7a4f30':'#946240';c.fillRect(0,k*51,W,49);c.fillStyle='#5e3a22';c.fillRect(0,k*51+47,W,4);}c.fillStyle='#4a6a3a';rr(c,170,70,172,110,12);c.fill();fit(c,'RANGER',256,108,150,800,36,F,'#f4f1ea');fit(c,'STATION',256,148,150,800,28,F,'#f4f1ea');},[3,1])),0,.56,0);
  bx(ctr,8.5,.07,.8,M('#a0683a',{roughness:.6}),0,1.155,0);const TOP=1.19;
  for(const s of[-1,1])cy(ctr,.09,.09,3.4,'#7a5232',s*2.3,1.7,-.2,10);
  const gm=new T.Group();gm.position.set(-1.45,TOP,-.02);ctr.add(gm);bx(gm,.24,.22,.22,'#e8452c',0,.11,0);add(gm,new T.SphereGeometry(.16,20,14),new T.MeshStandardMaterial({color:'#e8f6ff',transparent:true,opacity:.3,roughness:.05}),0,.37,0).castShadow=false;
  const pr=rng(5);for(let k=0;k<26;k++)sp(gm,.025,'#a0683a',(pr()-.5)*.2,.26+pr()*.1,(pr()-.5)*.2).castShadow=false;cy(gm,.04,.04,.04,'#e8452c',0,.54,0,10);
  paperNote(gm,.2,.1,'DUCK FOOD $2','they know the price',0,.12,.115,0,{noTape:true});
  const mt=new T.Group();mt.position.set(.03,.3,.02);mt.rotation.set(.3,.4,1.2);gm.add(mt);cy(mt,.022,.022,.11,'#2f5fb0',0,0,0,12).castShadow=false;cy(mt,.0225,.0225,.03,'#ffffff',0,.02,0,12).castShadow=false;cy(mt,.0225,.0225,.012,'#c4c9d8',0,.055,0,12).castShadow=false;
  tent(ctr,.38,.19,'DO NOT FEED THE GEESE','Gerald,\nthis means you',-.85,TOP,.22,.12,40);
  const bin=new T.Group();bin.position.set(1.45,TOP,0);bin.rotation.y=-.3;ctr.add(bin);for(const s of[-1,1]){cy(bin,.05,.05,.16,'#2c3150',s*.06,.09,0,12).rotation.x=Math.PI/2;cy(bin,.055,.055,.02,'#9fd3f0',s*.06,.09,.09,12).rotation.x=Math.PI/2;}bx(bin,.04,.04,.06,'#2c3150',0,.09,0);
  for(let k=0;k<3;k++){const br=bx(ctr,.2,.01,.28,'#fbfaf5',.85+k*.02,TOP+.006+k*.011,.05-k*.01);br.rotation.y=k*.08;}
  plane(ctr,.18,.24,tex(96,128,(c,W,H)=>{c.fillStyle='#e8f2d8';c.fillRect(0,0,W,H);c.fillStyle='#5b9fd8';c.beginPath();c.ellipse(W/2,H*.5,W*.3,H*.16,0,0,7);c.fill();c.strokeStyle='#c48a3f';c.lineWidth=4;c.beginPath();c.ellipse(W/2,H*.5,W*.4,H*.26,0,0,7);c.stroke();fit(c,'YOU ARE HERE',W/2,H*.88,W*.9,800,12,NUN,'#1c1f33');}),.87,TOP+.04,.05).rotation.x=-Math.PI/2;
  // Fern
  const npc=makeNPC(room,{x:.1,shirt:'#7c8f4a',legs:'#5a4a30',skin:'#e7b48f',lid:'#cc9670',brow:'#5a3a22',browLift:.6});
  const R=npc.R,head=npc.head,hairM=M('#6b4428',{roughness:.6});
  for(const s of[-1,1]){const cl=bx(R,.16,.04,.1,'#64753a',s*.09,1.79,.18);cl.rotation.z=-s*.35;bx(R,.16,.12,.01,'#64753a',s*.15,1.45,.236).castShadow=false;}
  const star=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5,rr2=i%2?.03:.07;star[i?'lineTo':'moveTo'](Math.sin(a)*rr2,Math.cos(a)*rr2);}add(R,new T.ShapeGeometry(star),M('#e0a800',{metalness:.5,roughness:.3}),-.15,1.6,.242).castShadow=false;
  nameTag(R,'FERN','RANGER · DUCK LIAISON','#f4f1ea','#3f5a2a',.15,1.62,.244,.22);
  hairCap(head,hairM,.12,.4);bx(head,.56,.22,.08,hairM,0,.02,-.26);const pt=sp(head,.1,hairM,0,.05,-.33);pt.scale.set(1,1.2,1);cy(head,.06,.03,.28,hairM,0,-.15,-.36,10).rotation.x=.25;
  const hatM=M('#b08850',{roughness:.6});cy(head,.5,.5,.025,hatM,0,.2,0,32);cy(head,.25,.33,.26,hatM,0,.34,0,10);cy(head,.335,.335,.05,'#5a3d25',0,.235,0,28);
  leanArm(npc,0);leanArm(npc,1);
  return {npc,tick,cam:CAM()};
}

/* ---------- who works where, and what they say ----------
   lines: key -> [text, expression]. enter(p,G) picks the walk-in line; on maps an action id (or its prefix before ':') to a line.
   apply:* says 'hired', a work shift says 'worked'. */
const any=(...k)=>k[Math.floor(Math.random()*k.length)];
const SHOPS={
  diner:{who:['Rhonda','shift lead, 14 years at the fryer'],alt:'Inside Sizzle Shack: Rhonda leans on the counter with a spatula, under a glowing menu board',build:buildDiner,
    lines:{walkin:["Welcome to Sizzle Shack. The grease is fresh, even when the lettuce isn't.",'unimpressed'],
      menu:["Combo or Feast? My manager says I have to smile at you. This is me smiling.",'ironic'],
      combo:["One Combo. It comes with a drink, a side, and a mild sense of regret.",'dry'],
      feast:["Extra fries. Your arteries just filed a complaint. I'll lose it in the paperwork.",'disdain'],
      fed:["You already ate. I admire the ambition, but the fryer needs a break. So do I.",'weary'],
      broke:["It's fourteen dollars, not twelve-fifty. I don't set the prices, I just stand next to them.",'annoyed'],
      prices:["Prices went up again. The burger stayed the same size. The burger has never been the same size.",'disdain'],
      shift:["Back for your shift? The mop missed you. Nobody else did.",'pleased'],
      hired:["You're hired. Hairnet's in the back. Your dreams go in the locker next to it.",'ironic'],
      worked:["Shift's over. You smell like fries now. Forever. Welcome to the family.",'weary']},
    enter:(p,G)=>p.fed?'fed':p.cash<shopPrice(G,14,'diner')?'broke':G.jobLoc==='diner'&&Math.random()<.6?'shift':shopMul(G,'diner')>1.07&&Math.random()<.5?'prices':any('walkin','menu'),
    on:{eat_combo:'combo',eat_feast:'feast'}},
  bank:{who:['Mr. Pell','senior teller, very senior'],alt:'Inside Granite Trust Bank: Mr. Pell stands at the teller window in front of a round vault door, hands folded',build:buildBank,
    lines:{walkin:["Welcome to Granite Trust. Please keep your voice down. The money is sleeping.",'disdain'],
      deposit:["A deposit! We'll keep it very safe, and pay you almost nothing for the privilege.",'ironic'],
      withdraw:["Of course. I'll just pretend this doesn't hurt me personally.",'weary'],
      tiny:["Your balance is what we in the industry call aspirational.",'disdain'],
      shares:["The City Index goes up, the City Index goes down. Our fees only go up. Comforting, isn't it?",'pleased'],
      sold:["Selling everything? Bold. The market will miss you. It won't, but it's polite to say so.",'dry'],
      crash:["The market is correcting. That's banker for oops.",'unimpressed'],
      rich:["Ah, a valued customer. I'd offer you a mint, but those are for customers with more zeros.",'ironic'],
      pen:["The pen is chained to the counter. That's not personal. Well. It's a little personal.",'annoyed'],
      shift:["Punctual for once. The vault door and I are both impressed. The vault door hides it better.",'unimpressed'],
      hired:["Welcome aboard. Your desk is the one with the wobble. We don't fix it. It builds character.",'dry'],
      worked:["Shift complete. You counted other people's money all day. How did it feel? Don't answer.",'disdain']},
    enter:(p,G)=>G.stockCh<-.04?'crash':p.bank>3000?'rich':G.jobLoc==='bank'&&Math.random()<.6?'shift':p.bank<50&&Math.random()<.5?'tiny':any('walkin','pen'),
    on:{dep100:'deposit',dep500:'deposit',dep_keep:'deposit',wd100:'withdraw',wd500:'withdraw',wdall:'withdraw',buy1:'shares',buy10:'shares',sellall:'sold'}},
  brick:{who:['Sal','building super, fixes things eventually'],alt:'The Brickside lobby: Sal leans on a scuffed desk beside a plunger, with a bucket catching a ceiling drip and an elevator marked out of order',build:buildBrick,
    lines:{walkin:["Welcome home. Mind the bucket. The ceiling's been crying since March.",'unimpressed'],
      rest:["Relax all you want. The walls are thin, so your neighbor's relaxing too. Loudly.",'dry'],
      study:["Studying? Good for you. The Wi-Fi is shared. So is your browser history.",'ironic'],
      sleep:["Sleep tight. Lock the door. Lock it twice. It's more of a suggestion than a lock.",'weary'],
      rent:["Rent's due. I don't make the rules. I just knock on doors until someone sighs.",'disdain'],
      leak:["I put in a ticket about the leak. The ticket's in the drawer. The drawer's also broken.",'dry'],
      visitor:["You don't live here. Which, honestly, is the smart move.",'pleased']},
    enter:(p,G)=>p.home!=='brick'?'visitor':p.rentOwed>0?'rent':any('walkin','leak'),
    on:{relax:'rest',study_home:'study',end:'sleep'}},
  grocer:{who:['Tyler','cashier, third energy drink'],alt:'Inside Corner Grocer: Tyler slouches at the register in a green apron, between stocked shelves and a crate of apples',build:buildGrocer,
    lines:{walkin:["Welcome to Corner Grocer. If you need help, that's rough.",'unimpressed'],
      groceries:["Twenty-two dollars of food. It'll last a week, or until the fridge breaks. Whichever comes first.",'dry'],
      treat:["A bakery treat. Baked fresh this morning. Or some morning. It was definitely a morning.",'ironic'],
      fridge:["Oh, you've got a fridge? Fancy. Some of us keep our milk on the windowsill.",'disdain'],
      nofridge:["No fridge? Then this is a this-week problem. Eat fast, friend.",'weary'],
      broke:["Card declined. The machine does that to everybody. Mostly to you, though.",'annoyed'],
      prices:["Prices went up. The cereal box shrank. Corporate calls that right-sizing. I call it Tuesday.",'disdain'],
      shift:["You're on shelves. Face the cans forward. Yes, all of them. Yes, again.",'pleased'],
      hired:["Congrats, you work here now. The apron's itchy. The pay is also itchy.",'ironic'],
      worked:["Shift done. You stared at cans for six hours. The cans stared back. Respect.",'weary']},
    enter:(p,G)=>p.cash<shopPrice(G,6,'grocer')?'broke':G.jobLoc==='grocer'&&Math.random()<.6?'shift':shopMul(G,'grocer')>1.07&&Math.random()<.5?'prices':p.items.fridge?any('walkin','fridge'):any('walkin','nofridge'),
    on:{groceries:'groceries',treat:'treat'}},
  cinema:{who:['Desmond','concessions, aspiring film critic'],alt:'Inside Starlight Cinema: Desmond in a bow tie and paper hat stands at the concession stand, under a marquee of chasing bulbs, beside a popping popcorn machine',build:buildCinema,
    lines:{walkin:["Welcome to Starlight. Every seat has a great view of someone's tall head.",'dry'],
      matinee:["One matinee. It's the sequel nobody asked for. The third one, actually. Nobody asked three times.",'unimpressed'],
      show:["Live show tickets. Real actors, real singing, real people coughing behind you.",'ironic'],
      popcorn:["Small popcorn is nine dollars. Large is ten. That's not a deal, that's a trap. Enjoy.",'disdain'],
      again:["Another movie? You're having more fun than me. That's not hard, but still.",'weary'],
      critic:["What's good? Nothing. Two stars, all of it. The air conditioning gets four.",'pleased'],
      broke:["The ticket's twelve dollars. I can't let you in for exposure. I've tried. It doesn't work.",'annoyed'],
      shift:["Your shift. Sweep row F. Don't look under the seats. Just sweep. Don't look.",'unimpressed'],
      hired:["Welcome to the team. You get free popcorn. You'll never want popcorn again.",'ironic'],
      worked:["Shift's done. You've now seen the same trailer forty times. It doesn't get better. I checked.",'weary']},
    enter:(p,G)=>p.cash<shopPrice(G,12,'cinema')?'broke':G.jobLoc==='cinema'&&Math.random()<.6?'shift':p.fun>=2?'again':any('walkin','popcorn','critic'),
    on:{matinee:'matinee',show:'show'}},
  tower:{who:['Skyler','reception, sees you in a calendar'],alt:'The Meridian Tower lobby: Skyler stands at a white reception desk in a headset, beside an elevator whose floor counter never arrives',build:buildTower,
    lines:{walkin:["Welcome to Meridian Tower. Do you have an appointment? No. I could tell.",'disdain'],
      mixer:["The networking mixer is on twelve. Name tags are mandatory. Personalities are optional.",'dry'],
      hired:["Congratulations, you're one of us now. Your soul goes in the lanyard.",'pleased'],
      suit:["We have a dress code. You're... adjacent to it.",'disdain'],
      degree:["Most jobs up there need a degree. Not a vibe. A degree.",'unimpressed'],
      elevator:["The elevator's coming. It's on forty. It enjoys making people wait. We relate.",'weary'],
      shift:["Badge in. Smile. Pretend the quarterly numbers are your fault. Easy.",'ironic'],
      worked:["Another productive day of meetings about meetings. Leadership is thrilled. Probably.",'annoyed']},
    enter:(p,G)=>G.jobLoc==='tower'&&Math.random()<.6?'shift':G.cl<2?'suit':!p.degrees.length&&Math.random()<.5?'degree':any('walkin','elevator'),
    on:{mixer:'mixer'}},
  realty:{who:['Trent','leasing agent, top agent 2019'],alt:'Inside Keystone Realty: Trent in a teal blazer grins over his desk, under a board of listings and a framed Top Agent photo',build:buildRealty,
    lines:{walkin:["Welcome to Keystone Realty, where every closet is a cozy bonus room.",'ironic'],
      rent:["Rent received! You're paid up for four weeks. Feels great, right? It'll pass.",'pleased'],
      lease:["Parkview Towers! A doorman, a balcony, and a rent that'll make your bank weep. Sign here, here, and here.",'ironic'],
      brick:["Back to Brickside. Rustic. Charming. Structurally... present.",'dry'],
      late:["You're behind on rent. I'm not mad. The landlord's lawyer is a little mad.",'annoyed'],
      view:["The listing says partial lake view. If you lean out the bathroom window. And squint. And it's raining.",'disdain'],
      deposit:["Your deposit is fully refundable. Historically, nobody has managed it. But you could be the first!",'unimpressed'],
      shift:["Leasing agent today? It's not small, it's efficient. It's not loud, it's vibrant. Go get 'em.",'pleased'],
      hired:["Welcome to the team! Here's your blazer. It's teal. It's always teal.",'ironic'],
      worked:["Six hours of saying 'cozy' with a straight face. You're a natural. That's not a compliment.",'weary']},
    enter:(p,G)=>p.late?'late':G.jobLoc==='realty'&&Math.random()<.6?'shift':p.rentOwed>0?any('walkin','deposit'):any('walkin','view'),
    on:{pay_rent:'rent',lease_parkview:'lease',lease_brick:'brick'}},
  parkview:{who:['Bernard','doorman, judges your shoes'],alt:'The Parkview Towers lobby: Bernard the doorman in a maroon coat and peaked cap stands at a mahogany desk, between brass sconces and a brass elevator',build:buildParkview,
    lines:{walkin:["Good evening. Wipe your feet. Then wipe them again. These floors are Italian.",'disdain'],
      rest:["Feet up? Certainly. On your own furniture, preferably.",'dry'],
      study:["Studying at home. How industrious. The Wi-Fi here is private, unlike some buildings.",'ironic'],
      sleep:["Sleep well. Nobody gets robbed here. We simply don't allow it.",'pleased'],
      visitor:["Are you a resident? No? Then you're a guest. Of no one. The door is that way.",'unimpressed'],
      rent:["Rent is due at the leasing office. I'd mention the amount, but it's vulgar.",'weary'],
      lift:["The elevator plays jazz. The residents requested it. I did not.",'annoyed']},
    enter:(p,G)=>p.home!=='parkview'?'visitor':p.rentOwed>0?'rent':any('walkin','lift'),
    on:{relax:'rest',study_home:'study',end:'sleep'}},
  voltage:{who:['Dev','floor clerk, has opinions about cables'],alt:'Inside Voltage Electronics: Dev in a yellow polo leans on the counter in front of a wall of TVs, a scooter on a turntable and a fridge',build:buildVoltage,
    lines:{walkin:["Welcome to Voltage. Everything here is the latest model until about Thursday.",'dry'],
      tv:["A widescreen TV. Now you can watch other people live exciting lives in high definition.",'ironic'],
      pc:["A home computer! It does homework, and two hundred things that aren't homework.",'pleased'],
      fridge:["A fridge. Keeps food fresh for weeks. Keeps you from coming back here. Bittersweet.",'weary'],
      scooter:["The scooter. Zero to fifteen in a while. Helmet's extra. Dignity was never included.",'disdain'],
      warranty:["Extended warranty? It covers everything except the thing that breaks.",'unimpressed'],
      broke:["Declined. Have you tried turning your bank account off and on again?",'annoyed'],
      shift:["You're on the floor today. If anyone asks, every cable is gold-plated. Spiritually.",'ironic'],
      hired:["You're hired. Here's your lanyard. You are now legally required to say 'great question.'",'pleased'],
      worked:["Shift's over. You sold three warranties and one dream. Good numbers.",'dry']},
    enter:(p,G)=>p.cash<shopPrice(G,450,'voltage')&&Math.random()<.6?'broke':G.jobLoc==='voltage'&&Math.random()<.6?'shift':any('walkin','warranty'),
    on:{'buy:tv':'tv','buy:pc':'pc','buy:fridge':'fridge','buy:scooter':'scooter'}},
  threads:{who:['Margaux','stylist, has seen your outfit'],alt:'Inside Threadline Outfitters: Margaux, with a measuring tape round her neck, stands between a clothes rack and a faceless mannequin in a suit',build:buildThreads,
    lines:{walkin:["Welcome to Threadline. I see you dressed yourself today. Bold.",'disdain'],
      casual:["Casual wear. For when you want to look like you tried, but not too hard. You'll nail the second part.",'ironic'],
      suit:["A business suit. Instantly forty percent more trustworthy. Fifty if you stop slouching.",'dry'],
      formal:["Formal attire. Now you're dressed for the job you can't afford. Stunning, honestly.",'pleased'],
      worn:["Those clothes are wearing thin. Like my patience. Like the knees.",'unimpressed'],
      mirror:["Our mirrors are very flattering. That one's just a mirror. I'm sorry.",'weary'],
      broke:["Window shopping is also free. The window is right there.",'annoyed'],
      shift:["Sales floor today. Fold everything. Compliment everyone. Mean about half of it.",'ironic'],
      hired:["You're hired. Our dress code is 'better than that.' You'll get there.",'disdain'],
      worked:["Shift's over. You folded the same sweater nine times. It's still not right. That's fashion.",'weary']},
    enter:(p,G)=>p.cash<shopPrice(G,CLOTHES[1].price,'threads')?'broke':G.cl===0?'worn':G.jobLoc==='threads'&&Math.random()<.6?'shift':any('walkin','mirror'),
    on:{clothes1:'casual',clothes2:'suit',clothes3:'formal'}},
  college:{who:['Dr. Halloway','admissions, tenured since forever'],alt:'Inside Northgate College: Dr. Halloway in a tweed jacket and bow tie leans on a desk with a spinning globe, between a bookshelf and a chalkboard',build:buildCollege,
    lines:{walkin:["Welcome to Northgate. Knowledge is priceless. Tuition, however, is not.",'dry'],
      enroll:["Enrolled! Your future is bright. Your bank balance, less so.",'ironic'],
      cs:["Computer Science. Excellent. You'll be fixing your family's printer for the rest of your life.",'disdain'],
      trade:["Trade Skills. Useful, practical, employable. We barely know what to do with you.",'unimpressed'],
      cls:["Off to class. Sit near the front. The back row is for people who've given up. And me.",'pleased'],
      grad:["A graduate! Here's your diploma. The frame costs extra. So does the paper.",'ironic'],
      broke:["We do offer scholarships. For other people, specifically. But they exist!",'weary'],
      skip:["Skipping class again? The syllabus misses you. It's a very long syllabus.",'annoyed'],
      shift:["On duty today? Do mind the lecture halls. Some of the professors haven't moved since 1987.",'dry'],
      hired:["Welcome to the faculty, broadly speaking. The coffee is free. The coffee is also a crime.",'pleased'],
      worked:["Another day in academia. You've aged visibly. That's how we know it's working.",'weary']},
    enter:(p,G)=>G.jobLoc==='college'&&Math.random()<.5?'shift':Object.keys(p.enrolled).length&&p.classes===0&&Math.random()<.6?'skip':p.cash<shopPrice(G,DEGREES[0].cost,'college')&&!Object.keys(p.enrolled).length?'broke':'walkin',
    on:{'enroll:cs':'cs','enroll:trade':'trade',enroll:'enroll',attend:'cls'},
    after:(k,msg)=>/Graduated/.test(msg)?'grad':k},
  iron:{who:['Gus','foreman, thirty years on the line'],alt:'Inside Ironworks Plant: Gus in a hard hat and hi-vis vest leans on a steel workbench under a safety board, a nervous pressure gauge and a turning gear',build:buildIron,
    lines:{walkin:["Ironworks. Hard hats on. Feelings off.",'unimpressed'],
      apply:["You want a job? Can you lift things? Can you put them down again? You're overqualified.",'ironic'],
      shift:["Clock in. Card goes in the slot, the slot goes ka-chunk, your weekend goes away.",'dry'],
      safety:["That sign says three days without an accident. Don't you dare make it zero.",'annoyed'],
      lunch:["Lunch is thirty minutes. Sandwich, coffee, ten minutes staring at a wall. Best part of the day.",'pleased'],
      hired:["Welcome to the plant. Your locker's the one that doesn't close. They all don't close.",'disdain'],
      worked:["Six hours of honest work. Your back will remember every one of them.",'weary']},
    enter:(p,G)=>G.jobLoc==='iron'?any('shift','safety','lunch'):any('walkin','apply'),
    on:{}},
  pawn:{who:['Vinnie','owner, appraises everything at four bucks'],alt:'Inside Second Chance Pawn: Vinnie, a loupe on his forehead, stands behind a glass case of watches, under a neon sign with a flickering W',build:buildPawn,
    lines:{walkin:["Welcome to Second Chance. Everything here had a first chance. It didn't go great.",'dry'],
      sell:["I'll give you a fair price. Fair for me. That's the business model.",'pleased'],
      used:["Used, not abused. Mostly. I didn't ask, and neither should you.",'ironic'],
      scratch:["A scratch card! Top prize is a thousand bucks. The odds are roughly 'no.'",'unimpressed'],
      win:["You won? Huh. Don't tell anyone. They'll all want to.",'annoyed'],
      lose:["Nothing? Shocking. Want to try again? The answer is always yes. Ask me how I know.",'disdain'],
      haggle:["Haggling? Cute. My price is my price. It's also negotiable. Upward.",'weary'],
      shift:["You're on the counter. Smile, nod, offer them forty bucks. For anything. A car. Forty.",'ironic'],
      hired:["You're hired. Rule one: everything's 'vintage.' Rule two: there's no rule two.",'pleased'],
      worked:["Shift's done. You bought a sad guitar and sold a sadder trumpet. That's a good day.",'dry']},
    enter:(p,G)=>G.jobLoc==='pawn'&&Math.random()<.6?'shift':any('walkin','haggle'),
    on:{sell:'sell',used:'used',scratch:'scratch'},
    after:(k,msg)=>k==='scratch'?(/win|Winner|JACKPOT/i.test(msg)?'win':'lose'):k},
  park:{who:['Fern','park ranger, duck liaison'],alt:'Willow Park from the ranger station: Fern in a ranger hat leans on the counter, with willows, a duck pond and a staring goose behind her',build:buildPark,
    lines:{walkin:["Welcome to Willow Park. Entry is free, which makes it the only thing in this town that is.",'pleased'],
      stroll:["Enjoy your stroll. Stay on the path. The path is the only thing here with a plan.",'dry'],
      ducks:["Duck food is two dollars. The ducks know the price. The ducks have always known.",'ironic'],
      bread:["Not bread. They'll eat it, and then they'll judge you. I've seen it. It's chilling.",'annoyed'],
      bench:["That bench is dedicated to someone who loved this view. Me too. On my days off.",'weary'],
      goose:["That's not a duck. That's Gerald. Back away slowly. Do not make eye contact.",'unimpressed'],
      rain:["Nature's free, but you'll pay for it in mosquito bites. Spray's two dollars. Kidding. We're out.",'disdain']},
    enter:()=>any('walkin','goose','bench','bread'),
    on:{stroll:'stroll',ducks:'ducks'}}
};

/* ---------- runtime: one renderer, one scene at a time ---------- */
let renderer=null,scene=null,camera=null,world=null,builtId=null,curId=null,typeTxt='',typeIdx=0,typeAcc=0,talkLeft=0,last=0,clk=0,running=false,rafId=0;
let root,host,lineEl,whoEl;
// the last line each clerk said: a clerk never says the same line twice in a row (Sir's rule)
const lastKey={};
function setWho(el,who){
  el.replaceChildren();
  if(Array.isArray(who)){
    el.append(document.createTextNode(who[0]+' '));
    const sp=document.createElement('span');
    sp.textContent='· '+who[1];
    el.append(sp);
    return;
  }
  const m=String(who||'').match(/^([\s\S]*?)<span>([\s\S]*?)<\/span>$/);
  if(m){
    el.append(document.createTextNode(m[1]));
    const sp=document.createElement('span');
    sp.textContent=m[2];
    el.append(sp);
  }else{
    el.textContent=String(who||'');
  }
}
function dom(){
  if(root)return;
  root=document.createElement('section');root.id='scene';root.className='card';root.hidden=true;root.setAttribute('aria-label','Shop scene');
  host=document.createElement('div');host.className='sv';host.setAttribute('role','img');
  const xBtn=document.createElement('button');xBtn.className='btn x sx';xBtn.type='button';xBtn.setAttribute('aria-label','Hide the scene');xBtn.textContent='✕';
  whoEl=document.createElement('div');whoEl.className='swho';
  host.append(xBtn,whoEl);
  lineEl=document.createElement('div');lineEl.className='sline';lineEl.setAttribute('aria-live','polite');
  root.append(host,lineEl);
  const pn=document.getElementById('panel');pn.parentNode.insertBefore(root,pn);
  xBtn.addEventListener('click',()=>{hide();root.dispatchEvent(new CustomEvent('scenehide',{bubbles:true}));});
}
function setupGL(){
  renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  host.prepend(renderer.domElement);
  camera=new T.PerspectiveCamera(27,1.6,.1,80);
  new ResizeObserver(size).observe(host);
  if(document.fonts)document.fonts.load('600 40px Caveat').then(redrawTexs).catch(()=>{});
}
function size(){
  if(!world||!renderer)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);const a=w/h,c=world.cam;camera.aspect=a;
  // keep the shop's width in view on narrow or tall tiles
  const base=c.fov*Math.PI/180,ref=1.75;camera.fov=a<ref?2*Math.atan(Math.tan(base/2)*ref/a)*180/Math.PI:c.fov;
  camera.updateProjectionMatrix();
}
function dispose(sc){
  const geos=new Set(),mats=new Set(),seenTexs=new Set(texs);
  if(sc){
    sc.traverse(o=>{
      if(o.geometry)geos.add(o.geometry);
      const m=o.material;
      if(m)(Array.isArray(m)?m:[m]).forEach(mm=>{
        if(!mm)return;
        mats.add(mm);
        for(const k in mm){const v=mm[k];if(v&&v.isTexture)seenTexs.add(v);}
        if(mm.userData&&mm.userData.t&&mm.userData.t.isTexture)seenTexs.add(mm.userData.t);
      });
    });
  }
  geos.forEach(g=>g.dispose());
  seenTexs.forEach(t=>t.dispose());
  mats.forEach(m=>m.dispose());
  texs.length=0;
}
function build(id){
  if(scene){dispose(scene);}
  else if(texs.length){texs.forEach(t=>t.dispose());texs.length=0;}
  scene=new T.Scene();
  world=SHOPS[id].build(scene);builtId=id;
  const c=world.cam;camera.position.set(...c.pos);camera.lookAt(...c.look);size();
}
function stopTyping(){typeTxt='';typeIdx=0;typeAcc=0;talkLeft=0;}
function say(key){
  const L=SHOPS[curId],ln=L&&L.lines[key];if(!ln)return 0;const [txt,ex]=ln;
  lastKey[curId]=key;
  stopTyping();if(world)world.npc.setExpr(ex);
  if(reduce.matches){lineEl.textContent='“'+txt+'”';talkLeft=1.2;return 1200;}
  typeTxt=txt;typeIdx=0;typeAcc=0;lineEl.textContent='“';
  const dur=txt.length*14+250;
  talkLeft=dur/1000;
  return dur+550;
}
function scheduleFrame(){
  if(!running||rafId||typeof document==='undefined'||document.hidden)return;
  last=performance.now();
  rafId=requestAnimationFrame(frame);
}
function frame(now){
  rafId=0;
  if(!running||document.hidden)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;clk+=dt;
  if(talkLeft>0)talkLeft=Math.max(0,talkLeft-dt);
  if(typeTxt){
    typeAcc+=dt*1000;
    const step=Math.floor(typeAcc/28);
    if(step>0){
      typeAcc-=step*28;
      typeIdx=Math.min(typeTxt.length,typeIdx+step*2);
      lineEl.textContent='“'+typeTxt.slice(0,typeIdx)+(typeIdx>=typeTxt.length?'”':'');
      if(typeIdx>=typeTxt.length)typeTxt='';
    }
  }
  if(world&&!root.hidden){const calm=reduce.matches,talking=!calm&&talkLeft>0;world.npc.update(dt,clk,talking);world.tick.forEach(f=>f(dt,clk,calm));renderer.render(scene,camera);}
  rafId=requestAnimationFrame(frame);
}
function hide(){
  if(!root)return;
  root.hidden=true;running=false;
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
  stopTyping();curId=null;
}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(rafId){cancelAnimationFrame(rafId);rafId=0;}}
    else if(running&&root&&!root.hidden){scheduleFrame();}
  });
}
function fits(){return innerWidth>700?innerWidth-444>=300:innerHeight*.56-(document.getElementById('hud').getBoundingClientRect().bottom||140)>=140;}

export const ShopScenes={
  // show the scene for a location and say its walk-in line; returns whether the scene is showing
  enter(id,p,G){
    T=globalThis.THREE||T;if(!T)return false;
    dom();const L=SHOPS[id];if(!L||!fits()){hide();return false;}
    hoursFn=G.hours;curId=id;
    setWho(whoEl,L.who);host.setAttribute('aria-label',L.alt);
    root.hidden=false;
    try{if(!renderer)setupGL();if(builtId!==id)build(id);else size();}catch(e){hide();return false;}
    // walking in starts a new conversation: pick a different line from last time when there is one to pick
    let k=L.enter(p,G);for(let i=0;i<8&&k===lastKey[id];i++)k=L.enter(p,G);
    // no other line fits (say, you already ate): the last line stays up, but the clerk doesn't say it again
    if(k===lastKey[id]&&L.lines[k]){stopTyping();lineEl.textContent='“'+L.lines[k][0]+'”';if(world)world.npc.setExpr(L.lines[k][1]);}
    else say(k);
    if(!running){running=true;scheduleFrame();}
    return true;
  },
  // react to an action the player just took here; returns speaking duration in ms (0 if silent)
  react(id,aid,p,G,msg){
    if(curId!==id||!root||root.hidden)return 0;const L=SHOPS[id];hoursFn=G.hours;
    let k=L.on[aid]||L.on[aid.split(':')[0]];
    if(!k&&/^apply:/.test(aid))k='hired';
    if(!k&&/^work/.test(aid))k='worked';
    if(k&&L.after)k=L.after(k,msg||'');
    // repeat clicks (a second shift, another deposit) get no new line: the clerk already said it
    if(k&&k!==lastKey[id])return say(k);
    return 0;
  },
  hide,
  showing:()=>!!root&&!root.hidden
};
export { SHOPS, shopPrice, shopMul };
if(typeof window!=='undefined')window.ShopScenes=ShopScenes;

