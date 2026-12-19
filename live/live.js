/* =====================================================================
   PhygitalBeatSliert LIVE — een machine die doordendert tot je op finish drukt.
   Klanken en vormen komen uit ../bouwer.js (BOUWER.kit); hier staat alleen het live-deel:
   1. toestand   2. geluid per vorm   3. sequencer   4. opname en mp3
   5. indeling   6. beeld             7. bediening
   Alles is gesynthetiseerd; er wordt nooit bestaande audio gebruikt.
   ===================================================================== */
(() => {
'use strict';
const K = BOUWER.kit, { INST, DIRS, DIR_ORDER, TYPES, SWEET, STYLE, C, W3, K3, vis, rgba, mixc, clamp, lerp } = K;
const TAU = Math.PI * 2, $ = id => document.getElementById(id);

/* ================= 1. toestand ================= */
const ROLES = ['kick', 'bas', 'tik', 'klap', 'perc', 'akkoord', 'melodie'];
const SOLO = { kick: 1, bas: 1 };                                   // hiervan klinkt er één tegelijk
const DRUMS = { kick: 1, bas: 1, tik: 1, klap: 1, perc: 1 };
const START = { kick: .62, bas: .62, tik: .5, klap: .55, perc: .5, akkoord: .5, melodie: .5 };
const BPMS = [90, 95, 100, 105, 120, 125, 130, 140, 142, 145, 150, 155];
const T = { v: 1, dir: 'downtempo', bpm: 100, raw: .5, sections: [] };   // de vorm die de bouwer verwacht
K.setT(T);
const shapes = [], genres = {};
for (const g of DIR_ORDER) {
  genres[g] = { vol: .7, cell: { id: 'live-' + g } };
  for (const type of ROLES) shapes.push({ id: 'live-' + g + '-' + type, g, type, size: START[type], edge: .35, pitch: 0, seed: null, vr: 0, on: g === 'downtempo',
    pat: DIRS[g].pat[type] ? DIRS[g].pat[type][1].split('') : DIRS[g].mel[1].split(''), filt: .5, room: 0 });
}
let sel = shapes[0], key = 'downtempo', pending = null, run = null, state = 'stil';   // stil · speelt · sluit · klaar
const pads = { bouw: 0, hak: 0, gat: 0, mond: 0 };                  // ingedrukt?
let strip = [];                                                     // het spoor van de jam: per maat één kraal
const seeds = [];
{
  const own = (() => { try { const a = JSON.parse(localStorage.getItem('bp-zaden') || '[]'); return Array.isArray(a) ? a.slice(-1) : []; } catch (e) { return []; } })();
  for (const z of [...own, ...(window.BP_ZADEN || []).filter(x => !x.data.familyOf)].slice(0, 3)) {
    const kind = (z.data.source && z.data.source.kind) || 'analysis', st = K.seedFromPattern(z.data.pattern, z.data.bpm, kind).steps;
    seeds.push({ id: z.id, steps: new Set(st.filter(n => n < 16)), L: K.seedLook(z.id) });
  }
}
const byId = (g, type) => shapes.find(s => s.g === g && s.type === type);
const hitChar = s => s.type === 'perc' ? DIRS[s.g].perc : s.type === 'akkoord' ? 's' : s.type === 'melodie' ? '0' : 'x';

/* ================= 2. geluid per vorm ================= */
const chan = new Map(); let master = null;
function now() { return K.ac ? K.ac.currentTime : 0; }
function wake() {
  K.audio(); const ac = K.ac; if (ac.state !== 'running') ac.resume();
  if (master) return;
  const real = K.buses(), gate = k => { const g = ac.createGain(); g.connect(real[k]); return g; };
  master = { drum: gate('drum'), music: gate('music'), rev: gate('rev'), dly: gate('dly') }; master.at = () => master;
  for (const s of shapes) {          // elke vorm: eigen volume, filter en ruimte, dus draaien hoor je meteen
    const mk = dest => { const i = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(), e = ac.createGain(), r = ac.createGain(); f.Q.value = 1.1; g.gain.value = 0; e.gain.value = r.gain.value = 0;
      p.pan.value = { tik: .25, perc: -.35, melodie: .12 }[s.type] || 0; i.connect(f); f.connect(g); g.connect(p); p.connect(dest); g.connect(e); e.connect(master.dly); g.connect(r); r.connect(master.rev); return { i, f, g, e, r }; };
    const a = mk(master.drum), b = mk(master.music), rv = ac.createGain(), dl = ac.createGain(); rv.gain.value = dl.gain.value = 0; rv.connect(master.rev); dl.connect(master.dly);
    const B = { drum: a.i, music: b.i, rev: rv, dly: dl }; B.at = () => B;
    chan.set(s, { a, b, rv, dl, B }); apply(s, 0);
  }
  delays(); initRec();
}
const loud = s => s.on && !(pads.gat && DRUMS[s.type]) ? Math.pow(s.size / .6, 1.35) * Math.pow(genres[s.g].vol / .7, 1.4) : 0;
function apply(s, t, tau = .012) {   // knoppen → geluid
  const c = chan.get(s); if (!c) return; t = Math.max(t || 0, now()); const v = loud(s);
  for (const x of [c.a, c.b]) {
    x.g.gain.setTargetAtTime(v, t, tau); x.e.gain.setTargetAtTime(s.room * .7, t, .03); x.r.gain.setTargetAtTime(s.room * .9, t, .03);
    const u = s.filt; x.f.type = u <= .5 ? 'lowpass' : 'highpass';   // links dicht, midden open, rechts dun
    x.f.frequency.setTargetAtTime(u <= .5 ? 160 * Math.pow(125, u * 2) : 20 * Math.pow(200, (u - .5) * 2), t, .02);
  }
  c.rv.gain.setTargetAtTime(v, t, tau); c.dl.gain.setTargetAtTime(v, t, tau);
}
const applyAll = (t, tau) => shapes.forEach(s => apply(s, t, tau));
function delays() { const a = K.audio, t = now(); if (!a.dl) return; const sd = 15 / T.bpm; a.dl.delayTime.setTargetAtTime(sd * 3, t, .05); a.dl2.delayTime.setTargetAtTime(sd, t, .05); }
function setOn(s, on, t) {
  s.on = on;
  if (on && SOLO[s.type]) for (const o of shapes) if (o !== s && o.type === s.type && o.on) { o.on = false; apply(o, t); }
  apply(s, t); findKey();
}
function findKey() {                 // de bas bepaalt de toonsoort en het hele gezicht
  const b = shapes.find(s => s.type === 'bas' && s.on); let k = b && b.g;
  if (!k) { let m = 0; for (const g of DIR_ORDER) { const n = shapes.filter(s => s.g === g && s.on).length; if (n > m) { m = n; k = g; } } }
  if (k && k !== key) { const q = G.cells && G.cells[k]; K.bgState.from = key; K.bgState.t = performance.now() / 1000; K.bgState.x = q ? q.x : W / 2; K.bgState.y = q ? q.y : H / 2; key = k; T.dir = k; }
}
function takeover(g, t) {
  for (const s of shapes) { s.on = s.g === g; apply(s, t); }
  T.bpm = DIRS[g].bpm; delays(); findKey();
}
function setRaw(r) { T.raw = clamp(r, 0, 1); if (K.ac) K.applyRaw(); }

/* ================= 3. sequencer ================= */
const LOOK = .16;
function beat(s, t, v) { const q = vis.layer(s).pq; if (q.length < 24) q.push([t, v]); }
// één slag van één vorm; toonsoort en akkoordgang komen van het leidende genre, de klank van de vorm zelf
function fire(s, ch, st, bar, t, sd) {
  const A = DIRS[s.g], KD = DIRS[key], B = chan.get(s).B, v = TYPES[s.type].gain * .8, c = clamp(s.edge + (T.raw - .5) * .7, 0, 1), p = s.pitch;
  const root = KD.root + KD.prog[bar % KD.prog.length];
  switch (s.type) {
    case 'kick': INST.kick(B, t, v * (ch === 'o' ? .55 : 1), c, p, A); break;
    case 'klap': INST[A.snare](B, t, v * (ch === 'o' ? .35 : 1), c); break;
    case 'tik': { const vel = v * (ch === 'o' ? .45 : ch === 'X' ? 1.2 : .85) * (.85 + Math.random() * .25), D = p ? { ...A, hatF: A.hatF * Math.pow(2, p / 12) } : A;
      if (A.rolls && bar % 2 && (st === 6 || st === 14)) INST.hatRoll(B, t, sd, vel, c, D, 3); else INST.hat(B, t, vel, c, ch === 'O', D); break; }
    case 'perc': INST.perc(B, t, v, c, p, ch); break;
    case 'bas': { const n = root + (ch === 'u' ? 12 : ch === 'n' ? 1 : ch === 'b' ? -1 : 0) + (bar % 2 && st >= 12 && A.bass !== 'rumble' ? 12 : 0) + p, slide = A.bass === '808' || A.bass === 'round';
      s.hz = INST.bass(B, t, n, v * (ch === 'X' ? 1.05 : .9), c, A, sd, ch === 'X', slide ? s.hz : 0); break; }
    case 'akkoord': { const notes = (T.raw < .7 ? SWEET[s.g] : A.chord).map(x => root + 24 + x + p);
      if (ch === 'p') INST.chord(B, t, notes, sd * 16, v * .55, c, A.pad === 'stab' ? 'pad' : A.pad);
      else { const k = A.stab || 'stab'; INST.chord(B, t, notes.map(x => x + 12), sd * (k === 'stab' ? 1.6 : 3), v * (k === 'stab' ? .5 : .7), c, k); } break; }
    case 'melodie': { const sc = KD.scale, d = (+ch || 0) + (bar % 2 && st >= 8 ? 1 : 0), n = root + 48 + sc[d % sc.length] + 12 * Math.floor(d / sc.length) + p;
      let len = 1; while (len < 4 && s.pat[(st + len) % 16] === '.') len++; s.hz = INST.lead(B, t, n, len * sd * .85, v, c, A, s.hz); break; }
  }
  beat(s, t, ch === 'o' ? .35 : s.type === 'tik' ? .6 : 1);
}
function step(abs, t, sd) {
  const s = abs % 16, bar = (abs / 16) | 0;
  if (s === 0) {
    if (pending) { const g = pending; pending = null; takeover(g, t); INST.impact(master, t, .6); flash(t, .5); sd = 15 / T.bpm; }
    const live = shapes.filter(x => x.on); run.bars.push([t, key, clamp(live.reduce((a, x) => a + x.size * genres[x.g].vol, 0) / 3.2, .12, 1), 0]);
  }
  const D = DIRS[key], tt = t + (s % 2 ? sd * D.swing * .45 : 0);
  // opbouwen zolang de kegel vast is; loslaten = de klap op de eerstvolgende tel
  const bu = run.build;
  if (pads.bouw && !bu) startBuild(abs, t);
  else if (bu && !pads.bouw && s % 4 === 0) { endBuild(t, true); if (run.bars.length) run.bars[run.bars.length - 1][3] = 1; }
  const b = run.build, u = b ? clamp((abs - b.abs) / 64, 0, 1) : 0;
  if (b) {
    K.audio.ten.frequency.setTargetAtTime(10 * Math.pow(60, u) + u * 200, t, .05);
    const every = abs - b.abs < 16 ? 4 : abs - b.abs < 32 ? 2 : 1; if (s % every === 0) INST[D.snare](master, tt, .16 + u * .3, .5);
  }
  if (pads.hak && !run.hak) run.hak = { abs }; if (!pads.hak) run.hak = null;
  let ps = s; if (run.hak) { const n = abs - run.hak.abs, len = n < 8 ? 4 : n < 16 ? 2 : 1; ps = (run.hak.abs + n % len) % 16; }   // hakken: steeds kleinere stukjes op herhaling
  if (pads.mond === 1 && s % 2 === 0) { pads.mond = 2; const vc = D.voice; INST.word(master, t, D.root + D.prog[bar % D.prog.length] + ({ zing: 24, grom: 12, roep: 24, fluister: 31 }[vc] || 24), .6, vc); run.mouthAt = t; }
  if (run.gatOut && !pads.gat) { run.gatOut = 0; INST.impact(master, t, .7); flash(t, .6); }
  if (pads.gat) run.gatOut = 1;
  const fill = bar % 4 === 3 && s >= 12 && !b && !run.hak ? K.FILLS[key][(K.rngFrom('f' + bar)() * 4) | 0] : '';   // elke vierde maat een afsluiter
  if (fill === 'tom' && shapes.some(x => x.type === 'kick' && x.on) && !pads.gat) INST.tom(master, tt, .6, [230, 190, 155, 120][s - 12] * (key === 'downtempo' ? .55 : 1));
  for (const x of shapes) {
    if (!x.on) continue;
    if (x.skip === abs) { x.skip = -1; continue; }                                  // net met de hand gespeeld
    if (b && x.type === 'kick' && abs - b.abs >= 16) continue;                        // opbouw: na een maat valt de kick weg
    if (pads.gat && DRUMS[x.type]) continue;
    if (fill === 'gap' && s >= 14 && DRUMS[x.type]) continue;
    let ch = x.pat[ps]; if (fill === 'hatroll' && x.type === 'tik' && ch === '.') ch = 'x';
    if (fill === 'roll' && x.type === 'klap') ch = 'x';
    if (ch !== '.') fire(x, ch, ps, bar, tt, sd);
  }
}
function startBuild(abs, t) {        // ruis en toon die blijven klimmen zolang je vasthoudt
  const ac = K.ac, g = ac.createGain(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), o = ac.createOscillator(), og = ac.createGain(), bar4 = 240 / T.bpm * 4;
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = buf; n.loop = true; f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(8500, t + bar4);
  o.type = 'sawtooth'; const r = 440 * Math.pow(2, (DIRS[key].root + 12 - 69) / 12); o.frequency.setValueAtTime(r, t); o.frequency.exponentialRampToValueAtTime(r * 8, t + bar4); og.gain.value = .22;
  g.gain.setValueAtTime(.02, t); g.gain.linearRampToValueAtTime(.34, t + bar4); n.connect(f); f.connect(g); o.connect(og); og.connect(f); g.connect(master.music); g.connect(master.rev); n.start(t); o.start(t);
  run.build = { abs, t, g, stop: [n, o] };
}
function endBuild(t, drop) {
  const b = run.build; if (!b) return; run.build = null;
  b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, .008); b.stop.forEach(x => x.stop(t + .1));
  const f = K.audio.ten.frequency; f.cancelScheduledValues(t); f.setValueAtTime(10, t);
  if (drop) { INST.drop(master, t, clamp((t - b.t) / 8, .3, 1)); flash(t, 1); }
}
const flashes = []; const flash = (t, v) => flashes.push([t, v]);
function tick() {
  if (!run || run.over) return;
  if (now() - run.nextT > .4) run.nextT = now() + .05;                                 // lag het tabblad stil: niet alles tegelijk inhalen
  while (run.nextT < now() + LOOK) {
    if (state === 'sluit' && run.step % 16 === 0 && run.step > 0) { close(run.nextT); return; }
    const sd = 15 / T.bpm; step(run.step, run.nextT, sd); run.times.push([run.nextT, run.step]); if (run.times.length > 64) run.times.shift();
    run.step++; run.nextT += 15 / T.bpm;
  }
}
function begin() {
  wake(); const ac = K.ac, t = ac.currentTime + .12;
  for (const k of ['drum', 'music', 'rev', 'dly']) { const g = master[k].gain; g.cancelScheduledValues(0); g.setValueAtTime(1, ac.currentTime); }
  const f = K.audio.sweep.frequency; f.cancelScheduledValues(0); f.setValueAtTime(20000, ac.currentTime); K.audio.ten.frequency.cancelScheduledValues(0); K.audio.ten.frequency.setValueAtTime(10, ac.currentTime);
  run = { step: 0, nextT: t, t0: t, bars: [], times: [], build: null, hak: null }; strip = run.bars; state = 'speelt'; $('klaar').hidden = true; $('band').pause();
  applyAll(0); recStart(t);
}
function finish() { if (state === 'speelt') { state = 'sluit'; for (const k in pads) pads[k] = 0; } }
function close(t) {                  // het slot: laatste klap, akkoord dat uitklinkt, geluid gaat dicht
  endBuild(t, false); run.over = true; run.endT = t; const ac = K.ac;
  for (const s of shapes) { const c = chan.get(s); for (const g of [c.a.g, c.b.g, c.rv, c.dl]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .05); } }
  INST.ending(master, t); flash(t, 1); recStop(t + 4.2);
}

/* ================= 4. opname en mp3 ================= */
let worker = null, workerOK = false, rec = null, take = null, inline = null;
try { worker = new Worker('mp3-werker.js'); worker.onmessage = e => { if (e.data.pong) workerOK = true; if (e.data.blob) done(e.data.blob); }; worker.onerror = () => { workerOK = false; }; worker.postMessage({ ping: 1 }); } catch (e) { worker = null; }
let recReady = null;
function initRec() {
  const ac = K.ac, mute = ac.createGain(); mute.gain.value = 0; mute.connect(ac.destination);
  const script = () => { const sp = ac.createScriptProcessor(4096, 2, 2); let f = -1;     // oudere browsers
    sp.onaudioprocess = e => { if (f < 0) f = Math.round(ac.currentTime * ac.sampleRate); const L = e.inputBuffer.getChannelData(0).slice(), R = e.inputBuffer.getChannelData(1).slice(); onAudio(f, L, R); f += L.length; };
    K.out.connect(sp); sp.connect(mute); };
  if (!ac.audioWorklet) { script(); return; }
  recReady = ac.audioWorklet.addModule('opname.js').then(() => { const n = new AudioWorkletNode(ac, 'opname', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 2, channelCountMode: 'explicit' }); n.port.onmessage = e => onAudio(...e.data); K.out.connect(n); n.connect(mute); }).catch(script);
}
function recStart(t) {
  const sr = K.ac.sampleRate; let half = sr > 48000 ? Math.ceil(sr / 48000) : 1;              // mp3 kent hooguit 48 kHz
  rec = { from: Math.round((t - .03) * sr), to: Infinity, half, rate: Math.round(sr / half), frames: 0, worker: workerOK, buf: [] };
  if (rec.worker) worker.postMessage({ start: rec.rate });
}
function recStop(t) { rec.to = Math.round(t * K.ac.sampleRate); }
function onAudio(f, L, R) {
  if (!rec || rec.closed) return; const n = L.length, a = clamp(rec.from - f, 0, n), b = clamp(rec.to - f, 0, n);
  if (b > a) {
    L = L.slice(a, b); R = R.slice(a, b);
    if (rec.half > 1) { const h = rec.half, d = x => { const o = new Float32Array(Math.floor(x.length / h)); for (let i = 0; i < o.length; i++) { let s = 0; for (let j = 0; j < h; j++) s += x[i * h + j]; o[i] = s / h; } return o; }; L = d(L); R = d(R); }
    const fi = rec.to - Math.round(.5 * K.ac.sampleRate) - f;                                    // laatste halve seconde zacht weg
    if (fi < n) for (let i = 0; i < L.length; i++) { const g = clamp((rec.to - f - a - i * rec.half) / (.5 * K.ac.sampleRate), 0, 1); L[i] *= g; R[i] *= g; }
    rec.frames += L.length;
    if (rec.worker) worker.postMessage({ L, R }, [L.buffer, R.buffer]); else rec.buf.push([L, R]);
  }
  if (f + n >= rec.to) { rec.closed = true; if (rec.worker) worker.postMessage({ klaar: 1 }); else encodeHere(rec); }
}
async function encodeHere(r) {       // zonder eigen draad: hier, in hapjes
  if (!window.lamejs) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lamejs.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const e = new window.lamejs.Mp3Encoder(2, r.rate, 192), out = [], i16 = f => Int16Array.from(f, v => clamp(v, -1, 1) * 32767); let t = performance.now();
  for (const [L, R] of r.buf) { const b = e.encodeBuffer(i16(L), i16(R)); if (b.length) out.push(new Uint8Array(b)); if (performance.now() - t > 14) { await new Promise(q => setTimeout(q)); t = performance.now(); } }
  const b = e.flush(); if (b.length) out.push(new Uint8Array(b)); done(new Blob(out, { type: 'audio/mpeg' }));
}
function done(blob) {
  if (take) URL.revokeObjectURL(take.url);
  const d = new Date(), z = n => String(n).padStart(2, '0');
  take = { blob, url: URL.createObjectURL(blob), secs: rec.frames / rec.rate, strip, name: `live-${key}-${T.bpm}bpm-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.mp3` };
  $('band').src = take.url; state = 'klaar'; run = null; $('klaar').hidden = false;
}
const band = $('band'), icon = () => $('luisterP').setAttribute('d', band.paused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
band.onplay = band.onpause = band.onended = icon;
$('luister').onclick = () => band.paused ? band.play() : band.pause();
$('opnieuw').onclick = () => { band.pause(); $('klaar').hidden = true; state = 'stil'; strip = []; };   // de laatste opname blijft terug te halen via het schijfje
$('bewaar').onclick = async () => {
  if (!take) return;
  try {
    const f = new File([take.blob], take.name, { type: 'audio/mpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = take.url; a.download = take.name; document.body.appendChild(a); a.click(); a.remove();
};

/* ================= 5. indeling ================= */
const cv = $('cv'), g = cv.getContext('2d'); let W = 1, H = 1, dpr = 1, sharp = 1; const adapt = { f: [], was: 0, off: false }, S = { t: 0, r: 0, b: 0, l: 0 }, G = {};
const SPOT = { kick: [-.6, 0], bas: [0, 0], akkoord: [.6, 0], klap: [-.28, -.56], tik: [.3, -.56], perc: [-.3, .56], melodie: [.3, .56] };
function resize() {
  W = innerWidth; H = innerHeight; const c = getComputedStyle($('safe')); S.t = parseFloat(c.paddingTop) || 0; S.r = parseFloat(c.paddingRight) || 0; S.b = parseFloat(c.paddingBottom) || 0; S.l = parseFloat(c.paddingLeft) || 0;
  dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 2, Math.sqrt(1.9e6 / (W * H))) * sharp; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const tall = W < H * .95, top = S.t + 10, bot = H - S.b - 10; G.tall = tall; G.cells = {};
  const dr = clamp(Math.min(W, H) * .055, 21, 30);
  G.tempo = { x: S.l + dr + 14, y: top + dr + 4, r: dr }; G.raw = { x: W - S.r - dr - 14, y: top + dr + 4, r: dr };
  G.strip = { x0: G.tempo.x + dr + 22, x1: G.raw.x - dr - 22, y: top + dr + 4 };
  const y0 = top + dr * 2 + 16, usable = bot - y0;
  if (tall) {
    const ch = usable * .235, rowH = ch; DIR_ORDER.forEach((k, i) => { G.cells[k] = { x: W * (i % 2 ? .75 : .25), y: y0 + rowH * ((i >> 1) + .5), rx: W * .225, ry: rowH * .44 }; });
    const pR = Math.min(W * .235, usable * .135), cy = y0 + rowH * 2 + pR + 14; G.ring = { x: pR + 24, y: cy, r: pR };
    const sx = G.ring.x + pR + 40, sw = (W - 26 - sx) / 3; G.slid = [0, 1, 2, 3].map(i => ({ x: sx + sw * i, y0: cy - pR * .85, y1: cy + pR * .55 }));
    const yb = bot - Math.min(40, W * .1), sy = (cy + pR + yb - 44) / 2 + 4; G.seeds = seeds.map((_, i) => ({ x: W * (.3 + i * .2), y: sy, r: 15 }));
    const pr = Math.min(29, W * .072), xs = [.11, .29, .71, .89]; G.pads = ['bouw', 'hak', 'gat', 'mond'].map((k, i) => ({ k, x: W * xs[i], y: yb - 4, r: pr })); G.stop = { x: W / 2, y: yb - 6, r: Math.min(37, W * .095) };
  } else {
    const rowH = usable * .53; DIR_ORDER.forEach((k, i) => { G.cells[k] = { x: W * (i + .5) / 4, y: y0 + rowH * .5, rx: Math.min(W * .108, rowH * .62), ry: rowH * .45 }; });
    const py = y0 + rowH + usable * .235, pR = Math.min(usable * .205, W * .12); G.ring = { x: W * .43, y: py, r: pR };
    const sx = G.ring.x + pR + 46, gap = Math.min(52, W * .042); G.slid = [0, 1, 2, 3].map(i => ({ x: sx + gap * i, y0: py - pR * .85, y1: py + pR * .6 }));
    const pr = Math.min(34, usable * .07), px = W * .12; G.pads = ['bouw', 'hak', 'gat', 'mond'].map((k, i) => ({ k, x: px + (i % 2 ? 1 : -1) * pr * 1.35, y: py + (i > 1 ? 1 : -1) * pr * 1.3, r: pr }));
    const zx = (px + pr * 2.4 + G.ring.x - pR) / 2; G.seeds = seeds.map((_, i) => ({ x: zx, y: py + (i - (seeds.length - 1) / 2) * Math.min(58, usable * .13), r: Math.min(20, usable * .045) }));
    G.stop = { x: W * .87, y: py, r: Math.min(58, usable * .125) };
  }
  for (const s of shapes) { const c2 = G.cells[s.g], p = SPOT[s.type], lv = vis.layer(s); s.x = c2.x + p[0] * c2.rx; s.y = c2.y + p[1] * c2.ry; lv.x = s.x; lv.y = s.y; lv.spawn = 1; }
}
const shapeR = s => { const c = G.cells[s.g]; return Math.min(c.rx * .23, c.ry * .25) * (.5 + s.size * .85) * (s.type === 'tik' || s.type === 'melodie' ? .9 : 1); };
const PA = p => -Math.PI / 2 + p / 12 * 2.45;                       // toon → hoek

/* ================= 6. beeld ================= */
let last = 0, dim = 0, shake = 0;
function withDir(k, fn) { const o = T.dir; T.dir = k; try { fn(); } finally { T.dir = o; } }
function arc(x, y, r, a0, a1, lw, col) { g.beginPath(); g.arc(x, y, r, a0, a1); g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'round'; g.stroke(); }
function dot(x, y, r, col) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = col; g.fill(); }
function glow(x, y, r, c, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
function head() {                    // waar in de maat zijn we (0..16)
  if (!run) return null; const t = now(); let h = null; for (const x of run.times) if (x[0] <= t) h = x; return h ? (h[1] % 16) + clamp((t - h[0]) / (15 / T.bpm), 0, 1) : 0;
}
function frame() {
  requestAnimationFrame(frame); tick();
  const pt = performance.now() / 1000, raw = pt - (last || pt), dt = Math.min(.05, raw); last = pt;
  if (raw > 0 && raw < .25 && !adapt.off) {    // te traag? minder scherp tekenen; helpt dat niet, dan ligt het aan het scherm en gaat alles weer op scherp
    adapt.f.push(raw); if (adapt.f.length >= 90) { const m = adapt.f.sort((x, y) => x - y)[45]; adapt.f = [];
      if (adapt.was && m > adapt.was * .88) { adapt.off = true; sharp = 1; resize(); } else if (m > .0225 && sharp > .55) { adapt.was = m; sharp *= .75; resize(); } else adapt.was = 0; }
  }
  const t = now(), k60 = dt * 60;
  for (const s of shapes) { const lv = vis.layer(s);
    while (lv.pq.length && lv.pq[0][0] <= t) { const v = lv.pq.shift()[1]; if (s.on) { lv.pulse = Math.max(lv.pulse, v); lv.hitAt = pt; lv.hits = (lv.hits || 0) + 1; if (s.type === 'kick') { shake = Math.max(shake, .7); vis.sec(genres[s.g].cell).bump = 1; } } }
    lv.pulse *= Math.pow(s.type === 'akkoord' || s.type === 'bas' ? .93 : .82, k60); lv.tt += dt * (s.on && state === 'speelt' ? .25 + lv.pulse * 2.6 : .12); lv.stx *= Math.pow(.8, k60); lv.sty *= Math.pow(.8, k60); }
  shake *= Math.pow(.82, k60); let fl = 0; for (let i = flashes.length - 1; i >= 0; i--) { const e = t - flashes[i][0]; if (e > 1.2) flashes.splice(i, 1); else if (e >= 0) fl = Math.max(fl, flashes[i][1] * Math.pow(1 - e / 1.2, 2)); }
  dim += ((state === 'klaar' ? 1 : 0) - dim) * Math.min(1, dt * 5);
  const hd = head(), L = STYLE[key], zoom = 1 + shake * .008 + fl * .03;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; K.setRim(mixc(L.glow, W3, .35)); K.background(g, W, H, pt, 0, G.tall);
  g.setTransform(dpr * zoom, 0, 0, dpr * zoom, W / 2 * (1 - zoom) * dpr, H / 2 * (1 - zoom) * dpr);
  for (const k of DIR_ORDER) drawGenre(k, hd, pt, t);
  drawStrip(t, pt); drawRing(hd, pt); drawSliders(); drawSeeds(pt); drawDials(pt); drawPads(pt);
  if (dim > .01) { g.fillStyle = `rgba(5,1,12,${dim * .8})`; g.fillRect(-50, -50, W + 100, H + 100); if (state === 'klaar') drawStrip(t, pt, true); }
  drawStop(pt, t);
  for (const d of ptr.values()) if (d.k === 'carry') { d.s ? withDir(d.s.g, () => K.drawElem(g, d.s, d.x, d.y, { r: 30, span: 40 })) : seedAt(d.seed, d.x, d.y, 24, pt); }
  if (fl > .01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(mixc(L.glow, W3, .4), fl * .42); g.fillRect(-50, -50, W + 100, H + 100); g.globalCompositeOperation = 'source-over'; }
}
function drawGenre(k, hd, pt, t) {
  const c = G.cells[k], v = vis.sec(genres[k].cell), mine = shapes.filter(s => s.g === k), n = mine.filter(s => s.on).length, vol = genres[k].vol, act = n > 0;
  const sc = .84 + vol * .23; v.x = 0; v.rx = c.rx * sc; v.ry = c.ry * sc; v.tt = pt * .5 + c.x; v.bump = (v.bump || 0) * .82; v.glow += ((k === key && act ? 1 : act ? .5 : 0) - v.glow) * .1;
  const over = drops().has(k);
  withDir(k, () => {
    g.save(); g.translate(c.x, c.y); const half = G.tall ? W / 4 : W / 8;
    g.globalAlpha = act ? 1 : .3; g.save(); g.beginPath(); g.rect(-half, -c.ry, half * 2, c.ry * 2); g.clip(); K.drawSpine(g, -half - 10, half + 10, act ? pt : 0, 1.25); g.restore();   // de lijn van dit genre
    g.globalAlpha = act ? 1 : .5; K.drawCell(g, v, 1, over ? .5 : pending === k ? .5 + .5 * Math.sin(pt * 14) : 0);
    if (hd !== null) { const x = -v.rx + hd / 16 * v.rx * 2, e = Math.sqrt(Math.max(0, 1 - Math.pow(x / v.rx, 2))) * v.ry; g.globalAlpha = act ? 1 : .35; g.beginPath(); g.ellipse(x, 0, 3, Math.max(4, e * .96), 0, 0, TAU); g.fillStyle = 'rgba(210,235,255,.5)'; g.fill(); if (act) glow(x, 0, 34, STYLE[k].glow, .55); }
    g.restore(); g.globalAlpha = 1;
    for (const s of mine) {
      if ([...ptr.values()].some(d => d.k === 'carry' && d.s === s)) continue;
      const lv = vis.layer(s), r = shapeR(s), col = STYLE[k].col[s.type];
      if (s.on && lv.pulse > .06) glow(s.x, s.y, r * (1.6 + lv.pulse), col, .4 * lv.pulse);
      K.drawElem(g, s, s.x, s.y, { r, span: r * 1.5, n: 1, loops: 1.5, alpha: s.on ? 0 : .27, still: !s.on });
      if (s === sel) { g.save(); g.setLineDash([3, 5]); g.lineDashOffset = -pt * 14; arc(s.x, s.y, r * 1.5 + 4, 0, TAU, 1.6, '#fff'); g.restore(); }
      if (over === false && dropsOn(s)) arc(s.x, s.y, r * 1.6 + 5, 0, TAU, 3, '#fff');
    }
  });
}
function drops() { const o = new Set(); for (const d of ptr.values()) if (d.k === 'carry' && d.to && d.to.k === 'cell') o.add(d.to.g); return o; }
function dropsOn(s) { for (const d of ptr.values()) if (d.k === 'carry' && d.to && d.to.k === 'shape' && d.to.s === s && d.s !== s) return true; return false; }
// het spoor van de jam: elke maat een kraal in de kleur van het genre; het sterretje staat op één minuut
function drawStrip(t, pt, big) {
  const x0 = big ? W * .12 : G.strip.x0, x1 = big ? W * .88 : G.strip.x1, y = big ? H * .4 : G.strip.y, hh = big ? Math.min(70, H * .1) : 14, list = strip.filter(b => b[0] <= t || state === 'klaar');
  const t0 = list.length ? list[0][0] : 0, span = Math.max(60, list.length ? list[list.length - 1][0] - t0 + 240 / T.bpm : 0), px = s => lerp(x0, x1, s / span);
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke();
  list.forEach((b, i) => { const a = px(b[0] - t0), z = px((list[i + 1] ? list[i + 1][0] : Math.min(b[0] + 240 / T.bpm, state === 'speelt' ? t : 1e9)) - t0), c = STYLE[b[1]].glow === C.uv ? C.lilac : STYLE[b[1]].glow, r = Math.max(1, (z - a) / 2 - .5);
    g.beginPath(); g.ellipse((a + z) / 2, y, r, Math.max(2, b[2] * hh), 0, 0, TAU); g.fillStyle = rgba(c, .85); g.fill(); if (b[3]) dot((a + z) / 2, y, big ? 6 : 3, '#fff'); });
  const m = px(60); g.save(); g.translate(Math.min(m, x1), y - hh - (big ? 12 : 5)); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, r = (i % 2 ? .45 : 1) * (big ? 9 : 5); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ffee00'; g.fill(); g.restore();
  if (big && take && band.duration) { const x = px(band.currentTime); g.fillStyle = '#fff'; g.fillRect(Math.min(x, x1) - 1.5, y - hh - 4, 3, hh * 2 + 8); }
}
function drawRing(hd, pt) {          // het hart van de bediening: ritme buitenom, toon binnenin, de vorm in het midden
  const R = G.ring, s = sel, col = mixc(STYLE[s.g].col[s.type], W3, .2), lv = vis.layer(s);
  g.fillStyle = 'rgba(8,2,20,.5)'; g.beginPath(); g.arc(R.x, R.y, R.r * 1.16, 0, TAU); g.fill();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU - Math.PI / 2, on = s.pat[i] !== '.', cur = hd !== null && Math.floor(hd) === i, r = R.r * (on ? .105 : i % 4 ? .045 : .065) * (cur ? 1.35 : 1), x = R.x + Math.cos(a) * R.r, y = R.y + Math.sin(a) * R.r;
    if (cur) glow(x, y, R.r * .3, on ? col : W3, .7);
    on ? K.ball(g, x, y, r * (s.pat[i] === 'o' ? .7 : 1), cur ? mixc(col, W3, .6) : col) : dot(x, y, r, i % 4 ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)');
  }
  const q = R.r * .7; arc(R.x, R.y, q, PA(-12), PA(12), 3, 'rgba(255,255,255,.18)'); if (s.pitch) arc(R.x, R.y, q, Math.min(PA(0), PA(s.pitch)), Math.max(PA(0), PA(s.pitch)), 5, rgba(col));
  dot(R.x, R.y - q, 2.5, '#fff'); K.ball(g, R.x + Math.cos(PA(s.pitch)) * q, R.y + Math.sin(PA(s.pitch)) * q, Math.max(9, R.r * .1), W3);
  withDir(s.g, () => { if (lv.pulse > .05) glow(R.x, R.y, R.r * .6, col, lv.pulse * .5); K.drawElem(g, { ...s, pitch: 0 }, R.x, R.y, { r: R.r * .3, span: R.r * .42, n: 1, loops: 1.5, alpha: s.on ? 0 : .4 }); });
}
const SL = ['size', 'edge', 'filt', 'room'];
function drawSliders() {
  const col = mixc(STYLE[sel.g].col[sel.type], W3, .15);
  G.slid.forEach((b, i) => {
    const v = sel[SL[i]], y = lerp(b.y1, b.y0, v), mid = i === 2 ? (b.y0 + b.y1) / 2 : b.y1;
    g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(b.x, b.y0); g.lineTo(b.x, b.y1); g.stroke();
    g.strokeStyle = rgba(col); g.beginPath(); g.moveTo(b.x, mid); g.lineTo(b.x, y); g.stroke(); K.ball(g, b.x, y, 11, W3);
    const x = b.x, yy = b.y1 + 26; g.save(); g.translate(x, yy); g.strokeStyle = g.fillStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; g.beginPath();
    if (i === 0) { g.moveTo(-9, 6); g.lineTo(9, 6); g.lineTo(9, -7); g.closePath(); g.fill(); }                                                     // harder
    else if (i === 1) { for (let j = 0; j < 16; j++) { const a = j / 16 * TAU, r = j % 2 ? 4.5 : 9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); }   // scherper
    else if (i === 2) { g.moveTo(-10, -4); g.lineTo(0, -4); g.quadraticCurveTo(6, -5, 9, 7); g.stroke(); }                                           // filter
    else { for (const r of [3, 7, 11]) { g.moveTo(-5 + r * .7, -r * .7); g.arc(-5, 0, r, -.8, .8); } g.stroke(); }                                    // ruimte
    g.restore();
  });
}
function seedAt(z, x, y, r, pt) { const lv = vis.layer({ id: 'zaad' + z.id }); lv.tt = pt; g.save(); g.translate(x, y); K.drawSeed(g, r, pt, 0, z.L, lv); g.restore(); }
function drawSeeds(pt) { G.seeds.forEach((b, i) => { arc(b.x, b.y, b.r * 1.45, 0, TAU, 1.2, 'rgba(255,255,255,.28)'); seedAt(seeds[i], b.x, b.y + Math.sin(pt + i) * 2, b.r, pt); }); }
function dial(b, v, col) { dot(b.x, b.y, b.r * 1.15, 'rgba(8,2,20,.55)'); arc(b.x, b.y, b.r, Math.PI * .75, Math.PI * 2.25, 3.5, 'rgba(255,255,255,.2)'); const a = Math.PI * (.75 + 1.5 * v); arc(b.x, b.y, b.r, Math.PI * .75, a, 3.5, rgba(col)); K.ball(g, b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, 6.5, W3); }
function drawDials(pt) {
  const a = G.tempo, b = G.raw, i = BPMS.indexOf(T.bpm); dial(a, i / (BPMS.length - 1), C.lemon); dial(b, T.raw, C.hot);
  const ph = run ? ((now() - run.t0) * T.bpm / 60) : pt * T.bpm / 60, q = Math.sin(ph * Math.PI) * .55; g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(a.x, a.y + a.r * .42); g.lineTo(a.x + Math.sin(q) * a.r * .85, a.y + a.r * .42 - Math.cos(q) * a.r * .85); g.stroke(); dot(a.x, a.y + a.r * .42, 3, '#fff');   // slinger = tempo
  g.beginPath(); for (let j = 0; j < 24; j++) { const u = j / 24 * TAU, r = b.r * (.38 + (j % 2 ? -1 : 1) * T.raw * .14); g.lineTo(b.x + Math.cos(u) * r, b.y + Math.sin(u) * r); } g.closePath(); g.fillStyle = rgba(mixc(C.lilac, C.hot, T.raw)); g.fill();   // rond en zacht → stekelig en rauw
}
const padShape = { bouw: { id: 'pad-bouw', type: 'spanning', size: .6, edge: .4, pitch: 0, seed: null }, mond: { id: 'pad-mond', type: 'stem', size: .6, edge: .3, pitch: 0, seed: null } };
function drawPads(pt) {
  for (const b of G.pads) {
    const on = pads[b.k] > 0 && (b.k !== 'mond' || pads.mond), x = b.x, y = b.y, r = b.r * (on ? .92 : 1), L = STYLE[key]; dot(x, y, r * 1.08, on ? rgba(L.glow, .5) : 'rgba(8,2,20,.6)'); arc(x, y, r * 1.08, 0, TAU, 2, on ? '#fff' : 'rgba(255,255,255,.4)');
    if (padShape[b.k]) { const s = padShape[b.k], lv = vis.layer(s); lv.spawn = 1; lv.tt = pt * (on ? 2 : .4); lv.pulse = b.k === 'mond' && run && run.mouthAt && now() - run.mouthAt < .5 && now() > run.mouthAt ? 1 : lv.pulse * .9; lv.charge = run && run.build ? clamp((now() - run.build.t) / (960 / T.bpm), 0, 1) : (lv.charge || 0) * .8; K.drawElem(g, s, x, y + (b.k === 'bouw' ? r * .12 : 0), { r: r * (b.k === 'bouw' ? .5 : .62) }); }
    else if (b.k === 'hak') { let px = x - r * .62; for (let j = 0; j < 5; j++) { const w = r * (.4 - j * .065); g.fillStyle = rgba(j % 2 ? C.cyan : C.lemon); g.fillRect(px, y - r * .42, w * .72, r * .84); px += w; } }
    else { arc(x, y, r * .5, 0, TAU, r * .16, rgba(C.mint)); dot(x, y, r * .36, '#000'); }
  }
}
function drawStop(pt, t) {           // start, en daarna stop + finish; de ring is na een minuut rond
  const b = G.stop, L = STYLE[key]; if (state === 'klaar') return;
  const e = run ? Math.max(0, (run.over ? run.endT : t) - run.t0) : 0, f = clamp(e / 60, 0, 1), full = f >= 1, pul = run ? Math.pow(1 - (((t - run.t0) * T.bpm / 60) % 1 + 1) % 1, 3) : .5 + .5 * Math.sin(pt * 2.4);
  glow(b.x, b.y, b.r * (1.7 + pul * .3), full ? C.lemon : C.hot, run ? .4 : .35 + pul * .3); dot(b.x, b.y, b.r, 'rgba(8,2,20,.85)'); arc(b.x, b.y, b.r, 0, TAU, 5, 'rgba(255,255,255,.18)');
  if (f > 0) arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + f * TAU, 6, full ? '#ffee00' : rgba(C.hot));
  if (e > 60) { const a = -Math.PI / 2 + (e % 60) / 60 * TAU; K.ball(g, b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, 6, W3); }   // tweede ronde: een kraal
  g.fillStyle = '#fff'; const q = b.r * .34;
  if (state === 'stil') { g.beginPath(); g.moveTo(b.x - q * .75, b.y - q * 1.1); g.lineTo(b.x + q * 1.15, b.y); g.lineTo(b.x - q * .75, b.y + q * 1.1); g.closePath(); g.fill(); }
  else if (state === 'sluit') { const w = q * (run.over ? clamp(1 - (t - run.endT) / 4, 0, 1) : .7 + .3 * Math.sin(pt * 16)); g.fillStyle = '#ffee00'; g.fillRect(b.x - w, b.y - w, w * 2, w * 2); }
  else { const c = q / 2; g.fillRect(b.x - q, b.y - q, q * 2, q * 2); g.fillStyle = 'rgba(8,2,20,.9)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(b.x - q + i * c, b.y - q + j * c, c, c); }   // finishvlag
  if (state === 'stil' && take) { const p = backPos(); K.ball(g, p.x, p.y, p.r, C.hot); dot(p.x, p.y, p.r * .3, '#fff'); }
}
const backPos = () => ({ x: G.stop.x + G.stop.r * 1.02, y: G.stop.y - G.stop.r * 1.02, r: 12 });   // de laatste opname

/* ================= 7. bediening ================= */
const ptr = new Map(), near = (b, x, y, r) => Math.hypot(x - b.x, y - b.y) < r;
function hit(x, y) {
  if (state === 'stil' && take && near(backPos(), x, y, 20)) return { k: 'terug' };
  if (near(G.stop, x, y, G.stop.r * 1.15)) return { k: 'stop' };
  for (const b of G.pads) if (near(b, x, y, b.r * 1.25)) return { k: 'pad', p: b.k };
  if (near(G.tempo, x, y, G.tempo.r * 1.4)) return { k: 'tempo', b: G.tempo }; if (near(G.raw, x, y, G.raw.r * 1.4)) return { k: 'raw', b: G.raw };
  const R = G.ring, d = Math.hypot(x - R.x, y - R.y);
  if (d < R.r * .48) return { k: 'speel' }; if (d < R.r * .84) return { k: 'toon', b: R }; if (d < R.r * 1.22) return { k: 'stap', i: Math.round(((Math.atan2(y - R.y, x - R.x) + Math.PI / 2) / TAU * 16 + 16)) % 16 };
  for (let i = 0; i < 4; i++) { const b = G.slid[i]; if (Math.abs(x - b.x) < 21 && y > b.y0 - 20 && y < b.y1 + 42) return { k: 'schuif', i }; }
  for (let i = 0; i < G.seeds.length; i++) if (near(G.seeds[i], x, y, G.seeds[i].r * 1.6)) return { k: 'zaad', seed: seeds[i] };
  let best = null, bd = 1e9; for (const s of shapes) { const q = Math.hypot(x - s.x, y - s.y); if (q < Math.max(21, shapeR(s) * 1.35) && q < bd) { bd = q; best = s; } } if (best) return { k: 'shape', s: best };
  for (const k of DIR_ORDER) { const c = G.cells[k]; if (Math.pow((x - c.x) / (c.rx * 1.06), 2) + Math.pow((y - c.y) / (c.ry * 1.06), 2) < 1) return { k: 'cell', g: k }; }
  return { k: 'leeg' };
}
function rhythm(to, steps) { const old = to.pat, h = hitChar(to), sc = [0, 2, 4, 2, 1, 3]; let n = 0; to.pat = Array.from({ length: 16 }, (_, i) => !steps(i) ? '.' : old[i] !== '.' && old[i] !== 'p' ? old[i] : to.type === 'melodie' ? String(sc[n++ % 6]) : h); vis.layer(to).pulse = 1; }
function toggleStep(s, i, on) { s.pat[i] = on ? (DIRS[s.g].pat[s.type] ? (DIRS[s.g].pat[s.type][1][i] !== '.' ? DIRS[s.g].pat[s.type][1][i] : hitChar(s)) : (DIRS[s.g].mel[1][i] !== '.' ? DIRS[s.g].mel[1][i] : String([0, 2, 4, 1][i % 4]))) : '.'; }
function playNow() {                 // met de hand meespelen: klinkt meteen en komt in het ritme
  wake(); const s = sel, t = now() + .005; if (!s.on) setOn(s, true);
  if (run && !run.over && run.times.length) {
    const sd = 15 / T.bpm, l = run.times[run.times.length - 1], abs = Math.max(0, Math.round(l[1] + (t - l[0]) / sd)); toggleStep(s, abs % 16, true); if (abs > l[1]) s.skip = abs;
    fire(s, s.pat[abs % 16] === 'p' ? 's' : s.pat[abs % 16], abs % 16, (abs / 16) | 0, t, sd);
  } else fire(s, hitChar(s), 0, 0, t, 15 / T.bpm);
}
const angle = (b, x, y) => Math.atan2(y - b.y, x - b.x);
const setP = (s, key2, v) => { s[key2] = clamp(v, key2 === 'size' ? .05 : 0, 1); apply(s); };
const press = p => { pads[p] = 1; if (p === 'gat' && K.ac) applyAll(); };
let empties = [];
cv.addEventListener('pointerdown', e => {
  if (state === 'klaar' || state === 'sluit') return; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  const x = e.clientX, y = e.clientY, h = hit(x, y), d = { ...h, x, y, sx: x, sy: y, moved: false }; ptr.set(e.pointerId, d);
  if (h.k === 'pad') press(h.p);
  else if (h.k === 'speel') playNow();
  else if (h.k === 'stap') { d.on = sel.pat[h.i] === '.'; toggleStep(sel, h.i, d.on); d.li = h.i; }
  else if (h.k === 'toon') { d.a = angle(h.b, x, y); d.v = sel.pitch; }
  else if (h.k === 'tempo') { d.a = angle(h.b, x, y); d.v = BPMS.indexOf(T.bpm); } else if (h.k === 'raw') { d.a = angle(h.b, x, y); d.v = T.raw; }
  else if (h.k === 'schuif') slide(d, y);
  else if (h.k === 'shape') { d.size = h.s.size; d.edge = h.s.edge; d.was = sel === h.s; sel = h.s; }
  else if (h.k === 'cell') d.vol = genres[h.g].vol;
  else if (h.k === 'leeg') { const n = performance.now(); empties = [...empties.filter(q => n - q < 1600), n]; if (empties.length >= 5) { empties = []; $('hulp').hidden = false; } }
});
function slide(d, y) { const b = G.slid[d.i]; let v = clamp((b.y1 - y) / (b.y1 - b.y0), 0, 1); if (d.i === 2 && Math.abs(v - .5) < .05) v = .5; setP(sel, SL[d.i], v); }
cv.addEventListener('pointermove', e => {
  const d = ptr.get(e.pointerId), x = e.clientX, y = e.clientY;
  if (!d) { const h = state === 'klaar' ? { k: 'leeg' } : hit(x, y); cv.style.cursor = h.k === 'leeg' ? 'default' : ['toon', 'tempo', 'raw', 'shape', 'zaad'].includes(h.k) ? 'grab' : 'pointer'; return; }
  const dx = x - d.sx, dy = y - d.sy, dist = Math.hypot(dx, dy); if (dist > 6) d.moved = true;
  if (d.k === 'stap') { const h = hit(x, y); if (h.k === 'stap' && h.i !== d.li) { d.li = h.i; toggleStep(sel, h.i, d.on); } }
  else if (d.k === 'toon' || d.k === 'tempo' || d.k === 'raw') {
    let a = angle(d.b, x, y), da = a - d.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; d.a = a;
    if (d.k === 'toon') { d.v = clamp(d.v + da / 2.45 * 12, -12, 12); sel.pitch = Math.round(d.v); }
    else if (d.k === 'tempo') { d.v = clamp(d.v + da / (Math.PI * 1.5) * (BPMS.length - 1), 0, BPMS.length - 1); const n = BPMS[Math.round(d.v)]; if (n !== T.bpm) { T.bpm = n; if (K.ac) delays(); } }
    else { d.v = clamp(d.v + da / (Math.PI * 1.5), 0, 1); setRaw(d.v); }
  } else if (d.k === 'schuif') slide(d, y);
  else if (d.k === 'shape' && d.moved) {
    if (dist > Math.max(64, shapeR(d.s) * 2.6)) { d.k = 'carry'; d.home = d.s.g; setP(d.s, 'size', d.size); setP(d.s, 'edge', d.edge); }       // losgescheurd
    else { setP(d.s, 'size', d.size - dy / 95); setP(d.s, 'edge', d.edge + dx / 110); const lv = vis.layer(d.s); lv.stx = dx; lv.sty = dy; }
  } else if (d.k === 'zaad' && d.moved) d.k = 'carry';
  else if (d.k === 'cell' && d.moved) { genres[d.g].vol = clamp(d.vol - dy / 160, 0, 1); shapes.forEach(s => s.g === d.g && apply(s)); }
  d.x = x; d.y = y;
  if (d.k === 'carry') { const h = hit(x, y); d.to = h.k === 'cell' ? h : h.k === 'shape' ? h : ['speel', 'toon', 'stap'].includes(h.k) ? { k: 'ring' } : null; }
});
function up(e) {
  const d = ptr.get(e.pointerId); if (!d) return; ptr.delete(e.pointerId); const gone = e.type === 'pointercancel';
  if (d.k === 'pad') { if (d.p !== 'mond' || pads.mond === 2 || !run) pads[d.p] = 0; else { const w = setInterval(() => { if (pads.mond !== 1) { pads.mond = 0; clearInterval(w); } }, 30); } if (d.p === 'gat' && K.ac) applyAll(); return; }
  if (gone) return;
  if (d.k === 'stop' && !d.moved) { state === 'stil' ? begin() : finish(); }
  else if (d.k === 'terug') { state = 'klaar'; strip = take.strip || strip; $('klaar').hidden = false; }
  else if (d.k === 'shape' && !d.moved) { if (!d.s.on) setOn(d.s, true); else if (d.was) setOn(d.s, false); }
  else if (d.k === 'cell' && !d.moved) { if (run) pending = pending === d.g ? null : d.g; else takeover(d.g); sel = byId(d.g, sel.type); }
  else if (d.k === 'carry') {
    const src = d.s ? i => d.s.pat[i] !== '.' : i => d.seed.steps.has(i), to = d.to;
    if (to && to.k === 'ring') { if (!d.s) rhythm(sel, src); }
    else if (to && to.k === 'shape' && to.s !== d.s) { rhythm(to.s, src); if (!to.s.on) setOn(to.s, true); sel = to.s; }
    else if (to && to.k === 'cell' && d.s && to.g !== d.s.g) { const o = byId(to.g, d.s.type); rhythm(o, src); setOn(o, true); sel = o; }   // dezelfde rol in het andere genre krijgt het ritme
    else if (!to && d.s) setOn(d.s, false);
  }
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
let wheelAcc = 0;
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (state === 'klaar' || state === 'sluit') return; const h = hit(e.clientX, e.clientY), u = -clamp(e.deltaY, -120, 120) / 120; wheelAcc += u; const n = Math.trunc(wheelAcc * 1.01); if (n) wheelAcc = 0;
  if (h.k === 'shape') { sel = h.s; setP(h.s, 'size', h.s.size + u * .06); } else if (h.k === 'cell') { genres[h.g].vol = clamp(genres[h.g].vol + u * .06, 0, 1); shapes.forEach(s => s.g === h.g && apply(s)); }
  else if (h.k === 'schuif') setP(sel, SL[h.i], sel[SL[h.i]] + u * .06); else if (h.k === 'raw') setRaw(T.raw + u * .05);
  else if (n && (h.k === 'toon' || h.k === 'speel')) sel.pitch = clamp(sel.pitch + n, -12, 12);
  else if (n && h.k === 'stap') sel.pat = sel.pat.map((_, i) => sel.pat[(i - n + 16) % 16]);
  else if (n && h.k === 'tempo') { T.bpm = BPMS[clamp(BPMS.indexOf(T.bpm) + n, 0, BPMS.length - 1)]; if (K.ac) delays(); }
}, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
const PADKEY = { q: 'bouw', w: 'hak', e: 'gat', r: 'mond' };
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'escape') { $('hulp').hidden = true; return; }
  if (state === 'klaar' || state === 'sluit') return;
  if (k === ' ') { e.preventDefault(); state === 'stil' ? begin() : finish(); }
  else if (PADKEY[k]) press(PADKEY[k]);
  else if ('1234'.includes(k)) { const x = DIR_ORDER[+k - 1]; run ? pending = x : takeover(x); }
});
addEventListener('keyup', e => { const p = PADKEY[e.key.toLowerCase()]; if (p) { pads[p] = 0; if (p === 'gat' && K.ac) applyAll(); } });
addEventListener('blur', () => { for (const k in pads) pads[k] = 0; if (K.ac) applyAll(); });
$('hulp').onclick = () => { $('hulp').hidden = true; };
addEventListener('resize', resize);
resize(); setInterval(tick, 25); requestAnimationFrame(frame);
window.LIVE = { get state() { return state; }, get take() { return take; }, get run() { return run; }, get key() { return key; }, get sel() { return sel; }, get rec() { return rec; }, T, shapes, G, pads, genres, level: BOUWER.level, begin, finish };   // om te testen
})();
