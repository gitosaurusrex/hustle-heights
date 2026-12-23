/* Hustle Heights audio engine.
   Zero-dependency Web Audio synthesizer: mellow lo-fi town soundtrack + tactile SFX.
   Exposes window.GameAudio. */
(function(){
'use strict';

const STORE_KEY='hustle-heights-audio-v1';
const AudioCtx=window.AudioContext||window.webkitAudioContext;

// MIDI note -> Hz
const m2f=m=>440*Math.pow(2,(m-69)/12);

// Persisted user preferences
function loadPrefs(){
  try{
    const d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
    if(d&&typeof d==='object'){
      return {
        muted:!!d.muted,
        musicVol:typeof d.musicVol==='number'?Math.max(0,Math.min(1,d.musicVol)):0.55,
        sfxVol:typeof d.sfxVol==='number'?Math.max(0,Math.min(1,d.sfxVol)):0.75,
      };
    }
  }catch(e){}
  return {muted:false,musicVol:0.55,sfxVol:0.75};
}
function savePrefs(){
  try{localStorage.setItem(STORE_KEY,JSON.stringify(prefs));}catch(e){}
}

const prefs=loadPrefs();
const listeners=new Set();
function emit(){listeners.forEach(fn=>{try{fn(getState());}catch(e){}});}

// Audio graph nodes (created lazily on first gesture)
let ctx=null, masterGain=null, comp=null;
let musicBus=null, musicLPF=null, musicGain=null;
let delayNode=null, delayFB=null, delayLPF=null, delayWet=null;
let sfxBus=null, sfxGain=null;
let noiseBuf=null, vinylBuf=null, vinylSrc=null, vinylGain=null;

// Runtime context (updated from game loop & UI)
let mode='title';   // 'title' | 'play' | 'win'
let dayT=0.1;       // 0 morning .. 1 night
let inShop=false;
let eco=1;
let unlocked=false;
let tabHidden=document.hidden;

// Music scheduler state
let schedTimer=0;
let nextNoteTime=0;
let stepIdx=0;      // 0..255 (16 bars * 16 sixteenth-notes)
let loopPass=0;     // increments every 16 bars for subtle variation

/* ================= LO-FI HARMONY & PATTERNS ================= */
// 16 bars in warm F major / D minor (MIDI notes)
// Each bar: { bass: root, fifth: alt bass, chord: [...], scale: [...] }
const BARS=[
  // Section A: sunny cozy town
  {b:41,f:48,c:[53,57,60,64,67],s:[65,67,69,72,74,76]}, // Fmaj9
  {b:38,f:45,c:[53,57,60,64,67],s:[62,65,69,72,74,76]}, // Dm9
  {b:43,f:50,c:[55,58,62,65,69],s:[65,67,69,70,74,77]}, // Gm9
  {b:48,f:43,c:[52,58,62,64,69],s:[64,67,69,70,74,76]}, // C13
  {b:41,f:48,c:[53,57,60,64,67],s:[65,67,69,72,74,77]}, // Fmaj9
  {b:45,f:52,c:[55,60,64,67,71],s:[64,67,69,72,74,76]}, // Am9
  {b:46,f:53,c:[53,57,60,62,65],s:[65,67,69,70,74,77]}, // Bbmaj9
  {b:48,f:43,c:[53,55,58,62,67],s:[65,67,69,70,72,74]}, // C9sus4

  // Section B: thoughtful afternoon drift
  {b:46,f:53,c:[53,57,60,62,69],s:[65,67,69,72,74,77]}, // Bbmaj9
  {b:45,f:52,c:[55,60,64,67,69],s:[64,67,69,72,76,79]}, // Am7
  {b:43,f:50,c:[53,58,62,65,69],s:[62,65,67,69,70,74]}, // Gm9
  {b:41,f:48,c:[53,57,60,64,69],s:[65,67,69,72,74,76]}, // Fmaj7
  {b:38,f:45,c:[53,57,60,64,69],s:[62,65,69,72,74,77]}, // Dm9
  {b:43,f:50,c:[53,57,59,62,67],s:[62,64,67,69,71,74]}, // G9
  {b:43,f:50,c:[53,58,62,65,67],s:[62,65,67,69,70,74]}, // Gm9
  {b:48,f:43,c:[52,58,62,64,69],s:[64,67,69,70,72,76]}, // C13
];

// Sparse, lyrical lo-fi melody templates (16th-note step -> scale index or null)
// Three gentle variations cycled/blended across passes so it stays fresh
const MEL_A=[
  // bar 0..3
  [null,null,4,null,null,null,3,null,null,null,2,null,null,null,null,null],
  [null,null,null,null,3,null,2,null,null,null,null,null,1,null,null,null],
  [null,null,4,null,null,null,5,null,null,null,3,null,2,null,null,null],
  [null,null,null,null,2,null,null,null,1,null,null,null,null,null,null,null],
  // bar 4..7
  [null,null,5,null,null,null,4,null,3,null,null,null,2,null,null,null],
  [null,null,null,null,4,null,null,null,3,null,2,null,null,null,null,null],
  [null,null,3,null,null,null,4,null,null,null,2,null,null,null,null,null],
  [null,null,null,null,1,null,2,null,null,null,null,null,null,null,null,null],
  // bar 8..11
  [null,null,4,null,null,null,5,null,4,null,null,null,3,null,null,null],
  [null,null,null,null,2,null,3,null,null,null,1,null,null,null,null,null],
  [null,null,3,null,null,null,2,null,null,null,4,null,3,null,null,null],
  [null,null,null,null,2,null,null,null,null,null,null,null,null,null,null,null],
  // bar 12..15
  [null,null,5,null,null,null,3,null,4,null,null,null,2,null,null,null],
  [null,null,null,null,3,null,4,null,null,null,5,null,null,null,null,null],
  [null,null,4,null,null,null,2,null,null,null,3,null,1,null,null,null],
  [null,null,null,null,2,null,null,null,1,null,null,null,null,null,null,null],
];

/* ================= GRAPH INITIALIZATION ================= */
function makeNoiseBuffer(c,secs){
  const len=Math.floor(c.sampleRate*secs);
  const buf=c.createBuffer(1,len,c.sampleRate);
  const data=buf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
  return buf;
}

function makeVinylBuffer(c){
  // 4 seconds of soft warm pink air + very sparse gentle vinyl dust ticks
  const secs=4, len=Math.floor(c.sampleRate*secs);
  const buf=c.createBuffer(1,len,c.sampleRate);
  const d=buf.getChannelData(0);
  let b0=0,b1=0,b2=0;
  for(let i=0;i<len;i++){
    const w=Math.random()*2-1;
    b0=0.997*b0+w*0.029;
    b1=0.985*b1+w*0.032;
    b2=0.950*b2+w*0.048;
    let s=(b0+b1+b2)*0.18;
    // very rare, soft dust pop
    if(Math.random()<0.00014){
      s+=(Math.random()*2-1)*0.55;
    }
    d[i]=s;
  }
  return buf;
}

function ensureCtx(){
  if(ctx)return ctx;
  if(!AudioCtx)return null;
  try{
    ctx=new AudioCtx();
  }catch(e){return null;}

  masterGain=ctx.createGain();
  masterGain.gain.value=prefs.muted?0:1;

  comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-14;
  comp.knee.value=18;
  comp.ratio.value=4;
  comp.attack.value=0.008;
  comp.release.value=0.22;

  // Music chain
  musicBus=ctx.createGain();
  musicLPF=ctx.createBiquadFilter();
  musicLPF.type='lowpass';
  musicLPF.frequency.value=2600;
  musicLPF.Q.value=0.65;

  musicGain=ctx.createGain();
  musicGain.gain.value=prefs.musicVol*0.62;

  // Warm tape echo send on music bus
  delayNode=ctx.createDelay(1.0);
  delayNode.delayTime.value=0.295; // dotted-eighth feel at ~76bpm
  delayLPF=ctx.createBiquadFilter();
  delayLPF.type='lowpass';
  delayLPF.frequency.value=1550;
  delayFB=ctx.createGain();
  delayFB.gain.value=0.28;
  delayWet=ctx.createGain();
  delayWet.gain.value=0.19;

  delayNode.connect(delayLPF);
  delayLPF.connect(delayFB);
  delayFB.connect(delayNode);
  delayLPF.connect(delayWet);
  delayWet.connect(musicLPF);

  musicBus.connect(musicLPF);
  musicLPF.connect(musicGain);
  musicGain.connect(comp);

  // SFX chain
  sfxBus=ctx.createGain();
  sfxGain=ctx.createGain();
  sfxGain.gain.value=prefs.sfxVol*0.78;
  sfxBus.connect(sfxGain);
  sfxGain.connect(comp);

  comp.connect(masterGain);
  masterGain.connect(ctx.destination);

  noiseBuf=makeNoiseBuffer(ctx,1.5);
  vinylBuf=makeVinylBuffer(ctx);

  startVinyl();
  applyMix(true);
  return ctx;
}

function startVinyl(){
  if(!ctx||vinylSrc||!vinylBuf)return;
  const src=ctx.createBufferSource();
  src.buffer=vinylBuf;
  src.loop=true;
  const bp=ctx.createBiquadFilter();
  bp.type='bandpass';
  bp.frequency.value=1800;
  bp.Q.value=0.7;
  vinylGain=ctx.createGain();
  vinylGain.gain.value=0.032;
  src.connect(bp);
  bp.connect(vinylGain);
  vinylGain.connect(musicGain);
  src.start();
  vinylSrc=src;
}

function targetFilterHz(){
  // Morning: warm bright 3300Hz -> Dusk/night: cozy muffled 1150Hz
  let hz=3300 - Math.max(0,Math.min(1,dayT))*2150;
  if(mode==='title')hz=2500;
  if(mode==='win')hz=3600;
  if(inShop)hz*=0.66;
  return Math.max(780,hz);
}

function targetMusicGain(){
  if(prefs.muted||tabHidden)return 0;
  let g=prefs.musicVol*0.62;
  if(mode==='title')g*=0.82;
  if(inShop)g*=0.72;
  return g;
}

function applyMix(immediate){
  if(!ctx)return;
  const t=ctx.currentTime;
  const tau=immediate?0.01:0.25;
  masterGain.gain.cancelScheduledValues(t);
  masterGain.gain.setTargetAtTime(prefs.muted||tabHidden?0:1,t,immediate?0.01:0.06);

  musicGain.gain.cancelScheduledValues(t);
  musicGain.gain.setTargetAtTime(targetMusicGain(),t,tau);

  sfxGain.gain.cancelScheduledValues(t);
  sfxGain.gain.setTargetAtTime(prefs.muted||tabHidden?0:prefs.sfxVol*0.78,t,immediate?0.01:0.05);

  musicLPF.frequency.cancelScheduledValues(t);
  musicLPF.frequency.setTargetAtTime(targetFilterHz(),t,immediate?0.01:0.45);
}

/* ================= LO-FI INSTRUMENTS ================= */
// Electric piano / Rhodes voice with warm tine harmonic & vintage detune
function playRhodes(midi,time,dur,vel,sendDelay){
  const freq=m2f(midi);
  const detune=(Math.random()*2-1)*5.5; // gentle tape pitch drift

  const osc1=ctx.createOscillator();
  osc1.type='sine';
  osc1.frequency.setValueAtTime(freq,time);
  osc1.detune.setValueAtTime(detune,time);

  // Subtle 2nd harmonic tine attack
  const osc2=ctx.createOscillator();
  osc2.type='triangle';
  osc2.frequency.setValueAtTime(freq*2,time);
  osc2.detune.setValueAtTime(detune*1.4,time);

  const g1=ctx.createGain();
  const g2=ctx.createGain();

  g1.gain.setValueAtTime(0.0001,time);
  g1.gain.linearRampToValueAtTime(vel,time+0.018);
  g1.gain.exponentialRampToValueAtTime(vel*0.58,time+Math.min(0.45,dur*0.45));
  g1.gain.exponentialRampToValueAtTime(0.0001,time+dur+0.25);

  g2.gain.setValueAtTime(0.0001,time);
  g2.gain.linearRampToValueAtTime(vel*0.22,time+0.009);
  g2.gain.exponentialRampToValueAtTime(0.0001,time+Math.min(0.26,dur*0.35));

  osc1.connect(g1);
  osc2.connect(g2);
  g1.connect(musicBus);
  g2.connect(musicBus);
  if(sendDelay){
    g1.connect(delayNode);
  }

  const stopAt=time+dur+0.32;
  osc1.start(time);osc2.start(time);
  osc1.stop(stopAt);osc2.stop(stopAt);
}

// Strummed Rhodes chord
function playChord(notes,time,dur,vel){
  const baseVel=vel/Math.sqrt(notes.length);
  for(let i=0;i<notes.length;i++){
    // Slightly staggered upward strum for natural human hand feel
    const t=time+i*0.017+(Math.random()*0.006);
    const v=baseVel*(0.88+Math.random()*0.22)*(i===0?1.08:1);
    playRhodes(notes[i],t,dur,v,i>=2);
  }
}

// Warm round lo-fi upright/sub bass
function playBass(midi,time,dur,vel){
  const freq=m2f(midi);
  const osc=ctx.createOscillator();
  osc.type='triangle';
  osc.frequency.setValueAtTime(freq,time);

  const lpf=ctx.createBiquadFilter();
  lpf.type='lowpass';
  lpf.frequency.setValueAtTime(340,time);
  lpf.frequency.exponentialRampToValueAtTime(175,time+dur);

  const g=ctx.createGain();
  g.gain.setValueAtTime(0.0001,time);
  g.gain.linearRampToValueAtTime(vel,time+0.022);
  g.gain.exponentialRampToValueAtTime(vel*0.62,time+dur*0.6);
  g.gain.exponentialRampToValueAtTime(0.0001,time+dur+0.12);

  osc.connect(lpf);
  lpf.connect(g);
  g.connect(musicBus);
  osc.start(time);
  osc.stop(time+dur+0.16);
}

// Soft mellow plucked melody bell/guitar
function playLead(midi,time,dur,vel){
  const freq=m2f(midi);
  const osc=ctx.createOscillator();
  osc.type='sine';
  osc.frequency.setValueAtTime(freq,time);
  osc.detune.setValueAtTime((Math.random()*2-1)*4,time);

  const over=ctx.createOscillator();
  over.type='triangle';
  over.frequency.setValueAtTime(freq*2,time);

  const og=ctx.createGain();
  og.gain.setValueAtTime(vel*0.14,time);
  og.gain.exponentialRampToValueAtTime(0.0001,time+0.12);

  const g=ctx.createGain();
  g.gain.setValueAtTime(0.0001,time);
  g.gain.linearRampToValueAtTime(vel,time+0.015);
  g.gain.exponentialRampToValueAtTime(0.0001,time+dur+0.35);

  osc.connect(g);
  over.connect(og);
  og.connect(g);
  g.connect(musicBus);
  g.connect(delayNode);

  osc.start(time);over.start(time);
  osc.stop(time+dur+0.4);over.stop(time+dur+0.15);
}

// Pillowy lo-fi boom-bap kick
function playKick(time,vel){
  const osc=ctx.createOscillator();
  osc.type='sine';
  osc.frequency.setValueAtTime(112,time);
  osc.frequency.exponentialRampToValueAtTime(43,time+0.095);

  const lpf=ctx.createBiquadFilter();
  lpf.type='lowpass';
  lpf.frequency.value=185;

  const g=ctx.createGain();
  g.gain.setValueAtTime(0.0001,time);
  g.gain.linearRampToValueAtTime(vel,time+0.006);
  g.gain.exponentialRampToValueAtTime(0.0001,time+0.24);

  osc.connect(lpf);lpf.connect(g);g.connect(musicBus);
  osc.start(time);osc.stop(time+0.28);
}

// Soft brushed lo-fi snare + woody rim tap
function playSnare(time,vel){
  // Filtered brush noise
  const src=ctx.createBufferSource();
  src.buffer=noiseBuf;
  const bp=ctx.createBiquadFilter();
  bp.type='bandpass';
  bp.frequency.value=1650;
  bp.Q.value=0.9;

  const ng=ctx.createGain();
  ng.gain.setValueAtTime(0.0001,time);
  ng.gain.linearRampToValueAtTime(vel*0.42,time+0.005);
  ng.gain.exponentialRampToValueAtTime(0.0001,time+0.13);

  src.connect(bp);bp.connect(ng);ng.connect(musicBus);
  src.start(time,Math.random()*0.6,0.16);

  // Soft muted wood rim body
  const rim=ctx.createOscillator();
  rim.type='triangle';
  rim.frequency.setValueAtTime(290,time);
  rim.frequency.exponentialRampToValueAtTime(150,time+0.035);
  const rg=ctx.createGain();
  rg.gain.setValueAtTime(vel*0.26,time);
  rg.gain.exponentialRampToValueAtTime(0.0001,time+0.048);
  rim.connect(rg);rg.connect(musicBus);
  rim.start(time);rim.stop(time+0.06);
}

// Brushed lo-fi hi-hat / shaker
function playHat(time,vel,open){
  const src=ctx.createBufferSource();
  src.buffer=noiseBuf;
  const hp=ctx.createBiquadFilter();
  hp.type='highpass';
  hp.frequency.value=5200;
  const lp=ctx.createBiquadFilter();
  lp.type='lowpass';
  lp.frequency.value=9500;

  const g=ctx.createGain();
  const dur=open?0.14:0.042;
  g.gain.setValueAtTime(0.0001,time);
  g.gain.linearRampToValueAtTime(vel,time+0.004);
  g.gain.exponentialRampToValueAtTime(0.0001,time+dur);

  src.connect(hp);hp.connect(lp);lp.connect(g);g.connect(musicBus);
  src.start(time,Math.random()*0.8,dur+0.02);
}

/* ================= MUSIC SCHEDULER ================= */
function currentBpm(){
  if(mode==='title')return 72;
  if(mode==='win')return 78;
  // Subtle economic feel: slump 74, steady 76, boom 78.5
  return Math.max(73,Math.min(79,76+(eco-1)*14));
}

function scheduleStep(idx,time){
  const barIdx=Math.floor(idx/16)%BARS.length;
  const step=idx%16;
  const bar=BARS[barIdx];
  const spb=60/currentBpm();
  const beatDur=spb;

  // Laid-back swing on odd 16th notes
  const swing=(step%2===1)?spb*0.032:0;
  const t=time+swing;

  // 1) Warm Rhodes chords: downbeat + soft syncopated breath on step 10 (beat 3.5)
  if(step===0){
    playChord(bar.c,t,beatDur*2.6,0.23);
  } else if(step===10&&(barIdx%2===1||loopPass%2===1)){
    // Gentle syncopated re-voicing (upper 3 notes)
    playChord(bar.c.slice(1,4),t,beatDur*1.45,0.13);
  }

  // 2) Warm bass: root on 0, lazy syncopated fifth/root on 6 or 10, walk-up on 14
  if(step===0){
    playBass(bar.b,t,beatDur*1.5,0.29);
  } else if(step===6&&mode!=='title'){
    playBass(bar.f,t,beatDur*0.8,0.2);
  } else if(step===10){
    playBass(bar.b+12,t,beatDur*0.95,0.18);
  } else if(step===14&&(barIdx%2===1)){
    const nextBar=BARS[(barIdx+1)%BARS.length];
    const leadIn=nextBar.b+(nextBar.b>bar.b?-1:1);
    playBass(leadIn,t,beatDur*0.42,0.16);
  }

  // 3) Soft mellow lo-fi beat (omitted on title screen so title feels dreamy & airy;
  //    lightly softened late at night)
  if(mode==='play'){
    const nightSoft=1-Math.max(0,dayT-0.55)*0.45;
    if(step===0||step===10)playKick(t,0.30*nightSoft);
    else if(step===7&&barIdx%4===3)playKick(t,0.18*nightSoft);

    // Snare on beats 2 and 4 with slight lazy human lag (+12ms)
    if(step===4||step===12)playSnare(t+0.012,0.21*nightSoft);

    // Gentle brushed 8th-note hats + occasional ghost 16th
    if(step%2===0){
      const accent=(step%4===0)?0.055:0.032;
      playHat(t,accent*nightSoft,step===14&&barIdx%4===3);
    } else if(step===15&&barIdx%2===0){
      playHat(t,0.022*nightSoft,false);
    }
  } else if(mode==='title'){
    // Ultra-gentle shaker pulse only on offbeats
    if(step===4||step===12)playHat(t,0.018,false);
  }

  // 4) Sparse lo-fi bell/guitar melody (plays on even passes or gently varied on odd passes;
  //    thins out late at night for calm focus)
  const melRow=MEL_A[barIdx];
  const deg=melRow?melRow[step]:null;
  if(deg!==null&&deg!==undefined){
    const skipChance=(mode==='title'?0.42:0.15)+Math.max(0,dayT-0.5)*0.35;
    if(Math.random()>skipChance){
      // Slight octave/degree drift on alternating passes to keep the loop organic
      let n=bar.s[deg%bar.s.length];
      if(loopPass%3===1&&step>=8&&deg>0)n=bar.s[(deg-1)%bar.s.length];
      else if(loopPass%3===2&&step===2)n=bar.s[(deg+1)%bar.s.length];
      playLead(n,t+0.008,beatDur*1.25,mode==='title'?0.085:0.11);
    }
  }
}

function schedulerTick(){
  if(!ctx||ctx.state!=='running'||prefs.muted||tabHidden||prefs.musicVol<=0.001)return;
  const lookAhead=0.14;
  if(nextNoteTime<ctx.currentTime-0.2)nextNoteTime=ctx.currentTime+0.05;
  while(nextNoteTime<ctx.currentTime+lookAhead){
    scheduleStep(stepIdx,nextNoteTime);
    const sixteenth=60/currentBpm()/4;
    nextNoteTime+=sixteenth;
    stepIdx=(stepIdx+1)%256;
    if(stepIdx===0)loopPass++;
  }
}

function startScheduler(){
  if(schedTimer)return;
  if(ctx)nextNoteTime=ctx.currentTime+0.06;
  schedTimer=setInterval(schedulerTick,40);
}

/* ================= TACTILE LO-FI SOUND EFFECTS ================= */
// Helper: play a single warm tone on the SFX bus
function sfxTone(freq,t,dur,vol,type,endFreq){
  const osc=ctx.createOscillator();
  osc.type=type||'sine';
  osc.frequency.setValueAtTime(freq,t);
  if(endFreq)osc.frequency.exponentialRampToValueAtTime(endFreq,t+dur);

  const g=ctx.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+0.007);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);

  osc.connect(g);g.connect(sfxBus);
  osc.start(t);osc.stop(t+dur+0.03);
}

// Helper: short filtered noise burst (paper, footsteps, sizzle, scratch)
function sfxNoise(t,dur,vol,freq,Q,type){
  if(!noiseBuf)return;
  const src=ctx.createBufferSource();
  src.buffer=noiseBuf;
  const f=ctx.createBiquadFilter();
  f.type=type||'bandpass';
  f.frequency.value=freq||1500;
  f.Q.value=Q||1.2;

  const g=ctx.createGain();
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(vol,t+0.006);
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);

  src.connect(f);f.connect(g);g.connect(sfxBus);
  src.start(t,Math.random()*0.7,dur+0.02);
}

let stepFoot=0;

function playSfx(name,opts){
  if(prefs.muted||tabHidden||prefs.sfxVol<=0.001)return;
  const c=ensureCtx();
  if(!c)return;
  if(c.state==='suspended'){
    c.resume().then(()=>{unlocked=true;applyMix(false);startScheduler();playSfxNow(name,opts);}).catch(()=>{});
    return;
  }
  if(c.state!=='running')return;
  playSfxNow(name,opts);
}

function playSfxNow(name,opts){
  if(!ctx||ctx.state!=='running'||prefs.muted||tabHidden||prefs.sfxVol<=0.001)return;
  const t=ctx.currentTime+0.004;
  const quiet=opts&&opts.quiet?0.42:1;

  switch(name){
    case 'click':
      // Soft wooden UI click
      sfxTone(520,t,0.045,0.14*quiet,'triangle',340);
      break;

    case 'hop': {
      // Playful marimba pop (e.g. title logo letter hop / quip)
      const pent=[65,67,69,72,74,77];
      const n=pent[Math.floor(Math.random()*pent.length)];
      sfxTone(m2f(n),t,0.14,0.18*quiet,'sine');
      sfxTone(m2f(n+12),t,0.06,0.06*quiet,'triangle');
      break;
    }

    case 'step': {
      // Soft alternating footsteps on sidewalk
      stepFoot^=1;
      const base=stepFoot?165:190;
      sfxTone(base,t,0.045,0.09*quiet,'triangle',85);
      sfxNoise(t,0.032,0.045*quiet,1100,1.0,'bandpass');
      break;
    }

    case 'scooter': {
      // Cute muted electric/motor scooter purr blip
      sfxTone(125,t,0.12,0.09*quiet,'triangle',148);
      sfxTone(250,t,0.10,0.04*quiet,'sine',296);
      sfxNoise(t,0.11,0.035*quiet,650,1.6,'bandpass');
      break;
    }

    case 'door':
      // Cozy shopkeeper two-note chime (A5 -> F5 warm bell)
      sfxTone(m2f(76),t,0.22,0.13*quiet,'sine');
      sfxTone(m2f(81),t+0.065,0.32,0.14*quiet,'sine');
      sfxTone(m2f(81)*2,t+0.065,0.09,0.035*quiet,'triangle');
      break;

    case 'cash':
      // Warm musical ka-ching (C6 -> F6 bell + light coin shimmer)
      sfxTone(m2f(72),t,0.14,0.16*quiet,'triangle');
      sfxTone(m2f(77),t+0.055,0.34,0.20*quiet,'sine');
      sfxTone(m2f(84),t+0.055,0.24,0.09*quiet,'sine');
      sfxNoise(t+0.04,0.08,0.045*quiet,5600,2.0,'highpass');
      break;

    case 'spend':
      // Soft register tap / paper rustle
      sfxTone(m2f(69),t,0.09,0.13*quiet,'triangle',m2f(65));
      sfxNoise(t+0.015,0.075,0.06*quiet,2400,1.2,'bandpass');
      break;

    case 'eat':
      // Cheerful warm sizzle + happy pop
      sfxNoise(t,0.16,0.07*quiet,3600,0.9,'bandpass');
      sfxTone(m2f(65),t+0.05,0.11,0.14*quiet,'sine',m2f(69));
      sfxTone(m2f(72),t+0.12,0.18,0.15*quiet,'sine');
      break;

    case 'joy': {
      // Warm ascending Fmaj9 sparkle
      const ns=[65,69,72,79];
      ns.forEach((m,i)=>sfxTone(m2f(m),t+i*0.055,0.26,0.13*quiet,'sine'));
      break;
    }

    case 'study':
      // Warm campus chime (A4 -> D5 -> F5)
      sfxTone(m2f(69),t,0.22,0.14*quiet,'sine');
      sfxTone(m2f(74),t+0.09,0.34,0.15*quiet,'sine');
      sfxTone(m2f(74)*2,t+0.09,0.09,0.03*quiet,'triangle');
      break;

    case 'graduate': {
      // Rich celebratory lo-fi arpeggio (graduation, hired, raise, Parkview lease)
      const ns=[65,69,72,76,79,84];
      ns.forEach((m,i)=>{
        sfxTone(m2f(m),t+i*0.065,0.45,0.15*quiet,'sine');
        sfxTone(m2f(m)*2,t+i*0.065,0.12,0.035*quiet,'triangle');
      });
      break;
    }

    case 'scratch_win':
      sfxNoise(t,0.11,0.07*quiet,2800,1.4,'bandpass');
      sfxTone(m2f(72),t+0.11,0.16,0.16*quiet,'sine');
      sfxTone(m2f(77),t+0.18,0.28,0.19*quiet,'sine');
      break;

    case 'scratch_jackpot': {
      sfxNoise(t,0.11,0.07*quiet,2800,1.4,'bandpass');
      const ns=[65,69,72,77,81,84,89];
      ns.forEach((m,i)=>sfxTone(m2f(m),t+0.1+i*0.055,0.42,0.17*quiet,'sine'));
      break;
    }

    case 'scratch_lose':
      sfxNoise(t,0.12,0.07*quiet,2600,1.3,'bandpass');
      sfxTone(m2f(62),t+0.12,0.14,0.12*quiet,'triangle',m2f(58));
      break;

    case 'phone':
      // Friendly double buzz + mellow notification chime
      sfxTone(155,t,0.07,0.09*quiet,'sine');
      sfxTone(155,t+0.11,0.07,0.09*quiet,'sine');
      sfxTone(m2f(74),t+0.05,0.16,0.14*quiet,'sine');
      sfxTone(m2f(79),t+0.13,0.26,0.15*quiet,'sine');
      break;

    case 'phone_tap':
      sfxTone(640,t,0.035,0.10*quiet,'sine',520);
      break;

    case 'bad':
      // Dry, warm comical low descending minor third
      sfxTone(m2f(58),t,0.14,0.16*quiet,'triangle',m2f(56));
      sfxTone(m2f(53),t+0.11,0.24,0.17*quiet,'triangle',m2f(51));
      break;

    case 'week': {
      // Gentle sunrise Fmaj9 strum on new week modal
      const ns=[60,64,67,69,72];
      ns.forEach((m,i)=>sfxTone(m2f(m),t+i*0.042,0.46,0.10*quiet,'sine'));
      break;
    }

    case 'win': {
      // Lush celebratory cadence
      const chord1=[60,64,67,70]; // C7
      const chord2=[65,69,72,76,79,84]; // Fmaj9
      chord1.forEach((m,i)=>sfxTone(m2f(m),t+i*0.035,0.32,0.11,'sine'));
      chord2.forEach((m,i)=>{
        sfxTone(m2f(m),t+0.26+i*0.058,0.85,0.14,'sine');
        sfxTone(m2f(m)*2,t+0.26+i*0.058,0.22,0.03,'triangle');
      });
      break;
    }
  }
}

/* ================= LIFECYCLE & PUBLIC API ================= */
function unlock(){
  const c=ensureCtx();
  if(!c)return;
  if(c.state==='suspended'){
    c.resume().then(()=>{
      unlocked=true;
      applyMix(false);
      startScheduler();
    }).catch(()=>{});
  } else {
    unlocked=true;
    applyMix(false);
    startScheduler();
  }
}

// Auto-unlock on first user gesture anywhere in the document
function onFirstGesture(){
  unlock();
  if(ctx&&ctx.state==='running'){
    removeEventListener('pointerdown',onFirstGesture,true);
    removeEventListener('keydown',onFirstGesture,true);
  }
}
addEventListener('pointerdown',onFirstGesture,true);
addEventListener('keydown',onFirstGesture,true);

// Pause cleanly when the browser tab is hidden
document.addEventListener('visibilitychange',()=>{
  tabHidden=document.hidden;
  if(!ctx)return;
  if(tabHidden){
    applyMix(false);
  } else {
    if(ctx.state==='suspended'&&unlocked)ctx.resume().catch(()=>{});
    nextNoteTime=ctx.currentTime+0.06;
    applyMix(false);
  }
});

function getState(){
  return {muted:prefs.muted,musicVol:prefs.musicVol,sfxVol:prefs.sfxVol,unlocked:!!(ctx&&ctx.state==='running')};
}

function setMuted(v){
  prefs.muted=!!v;
  savePrefs();
  if(!prefs.muted)unlock();
  applyMix(false);
  emit();
}

function toggleMute(){
  setMuted(!prefs.muted);
  if(!prefs.muted)playSfx('click');
  return prefs.muted;
}

function setMusicVol(v){
  prefs.musicVol=Math.max(0,Math.min(1,+v||0));
  if(prefs.musicVol>0&&prefs.muted)prefs.muted=false;
  savePrefs();
  unlock();
  applyMix(false);
  emit();
}

function setSfxVol(v){
  prefs.sfxVol=Math.max(0,Math.min(1,+v||0));
  if(prefs.sfxVol>0&&prefs.muted)prefs.muted=false;
  savePrefs();
  unlock();
  applyMix(false);
  emit();
}

function setContext(o){
  if(!o)return;
  let dirty=false;
  if(o.mode!==undefined&&o.mode!==mode){mode=o.mode;dirty=true;}
  if(o.dayT!==undefined&&Math.abs(o.dayT-dayT)>0.015){dayT=o.dayT;dirty=true;}
  if(o.inShop!==undefined&&!!o.inShop!==inShop){inShop=!!o.inShop;dirty=true;}
  if(o.eco!==undefined&&o.eco!==eco){eco=o.eco;dirty=true;}
  if(dirty&&ctx)applyMix(false);
}

function onChange(fn){
  listeners.add(fn);
  return ()=>listeners.delete(fn);
}

window.GameAudio={
  unlock,
  sfx:playSfx,
  setContext,
  getState,
  setMuted,
  toggleMute,
  setMusicVol,
  setSfxVol,
  onChange,
};
})();
