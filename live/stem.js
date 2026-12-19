/* PhygitalBeatSliert Live · de mond: een kleine spraakmaker die zingt, roept en brabbelt.
   De reggaeton-zanger is een vrije AI-stem uit zanger.js, hier op toon en op de maat gezet; al het andere is uitgerekend.
   Daar geen opnames en geen voorbeelden: een zaagtand (de stembanden) en ruis (de adem) gaan door vijf
   meebewegende filters (de mondholte). Per halve maat wordt één stukje uitgerekend.

   Een lettergreep: [tel, lengte, 'begin|klinkers|eind', hoogtes]
   tel en lengte in zestienden, hoogte in halve tonen boven de grondtoon; meer hoogtes = een loopje op één klank.
   Elke klinker begint precies op de tel; de medeklinkers komen er vlak voor, zoals bij echte zang. */
'use strict';
const STEM = (() => {
  // klinkers en klinkende medeklinkers: de eerste drie resonanties van de mond
  const V = { a: [760, 1300, 2550], e: [470, 1950, 2600], E: [580, 1800, 2550], i: [290, 2270, 3000], I: [400, 1980, 2600], o: [460, 850, 2500], O: [600, 930, 2500], u: [310, 800, 2300], '@': [500, 1450, 2500], A: [660, 1230, 2500], Y: [390, 1600, 2300] };
  // waar de mond dichtgaat; daar buigen de klinkers naartoe en dat maakt een p een p en een k een k
  const LIP = f => [230, f[1] * .35 + 560, f[2] * .4 + 1300], TIP = f => [240, f[1] * .35 + 1170, f[2] * .3 + 1900], BACK = f => [240, Math.min(2350, f[1] * .75 + 620), Math.min(2700, f[1] * .75 + 1000)];
  // dur = seconden, f = resonanties, av = stem, ah = adem, fric = [luidheid, midden, breedte], clo = eerst zo lang dicht (deel)
  const P = {
    p: { dur: .105, clo: .42, ah: .6, loc: LIP, fric: [.45, 1100, 1500] }, t: { dur: .1, clo: .42, ah: .3, loc: TIP, fric: [.8, 4600, 3000] }, k: { dur: .115, clo: .42, ah: .5, loc: BACK, fric: [.75, 2100, 1300] },
    b: { dur: .055, clo: .8, av: .25, loc: LIP, fric: [.2, 900, 1200] }, d: { dur: .05, clo: .75, av: .22, loc: TIP, fric: [.35, 3800, 2600] }, g: { dur: .06, clo: .72, av: .22, loc: BACK, fric: [.35, 1900, 1200] },
    m: { dur: .075, f: [260, 1050, 2200], av: .4, nas: 1 }, n: { dur: .065, f: [270, 1600, 2600], av: .4, nas: 1 },
    J: { dur: .08, f: [260, 2050, 2850], av: .42, nas: 1 },                                                        // de ñ
    l: { dur: .06, f: [360, 1200, 2800], av: .55 }, L: { dur: .085, f: [470, 820, 2650], av: .65 }, r: { dur: .032, f: [420, 1450, 2350], av: .25 }, R: { dur: .065, f: [340, 1120, 1550], av: .6 },
    w: { dur: .07, f: [300, 620, 2200], av: .5 }, j: { dur: .06, f: [270, 2250, 3050], av: .6 },
    X: { dur: .34, f: [430, 1400, 2300], av: .75, ah: .25, trill: 1 },                                       // prrrr: een rollende tong
    s: { dur: .095, loc: TIP, fric: [.95, 6600, 3200] }, z: { dur: .075, av: .35, loc: TIP, fric: [.55, 6400, 3200] }, c: { dur: .11, clo: .35, loc: TIP, fric: [.95, 3300, 1800] },
    h: { dur: .06, ah: .9 }, T: { dur: .075, loc: TIP, fric: [.35, 5600, 5000] }, v: { dur: .065, av: .45, loc: LIP, fric: [.15, 5000, 6000] }, f: { dur: .08, loc: LIP, fric: [.4, 5000, 6000] },
  };
  const CODA = 1.35, PRE = .3, STEP = .002;                                       // ruimte voor de medeklinkers vóór de eerste tel
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;

  /* o: sd = duur van een zestiende, sr, size = grootte van de mond (1 = gewoon), breath, drive,
        tone(hoogte, sterk) → midinoot, fall = hoeveel halve tonen elke lettergreep zakt, glide = seconden */
  function render(syl, o) {
    const sr = o.sr, sd = o.sd, total = PRE + 8 * sd + .12, N = Math.ceil(total / STEP), n = Math.ceil(total * sr);
    const tr = {}; for (const k of ['tril', 'f1', 'f2', 'f3', 'av', 'ah', 'fa', 'ff', 'fb', 'nas', 'hz', 'size']) tr[k] = new Float32Array(N);
    const tight = Math.min(1, Math.max(.62, sd / .13)), onsets = [];
    const parsed = syl.map(s => { const [a, b, c] = s[2].split('|'), sp = x => x ? x.split(' ') : []; return { t: PRE + s[0] * sd, len: s[1] * sd, on: sp(a), vow: sp(b), co: sp(c), h: [].concat(s[3] ?? 0), strong: s[1] >= 2, size: s[4] || 1 }; });
    const durs = l => l.reduce((x, p) => x + P[p].dur * tight, 0);
    const put = (t0, t1, f, set) => { for (let i = Math.max(0, Math.round(t0 / STEP)); i < Math.min(N, Math.round(t1 / STEP)); i++) { if (f) { tr.f1[i] = f[0]; tr.f2[i] = f[1]; tr.f3[i] = f[2]; } for (const k in set) tr[k][i] = set[k]; } };
    const cons = (p, t, near, slow = 1) => {                                    // één medeklinker; zonder eigen stand staat de mond al naar de klinker
      const c = P[p], d = c.dur * tight * slow, f = c.f || (c.loc ? c.loc(near) : near), q = t + d * (c.clo || 0);
      if (c.clo) put(t, q, f, { av: c.av || 0 });
      put(q, t + d, f, { av: c.clo ? (c.av || 0) : c.av || 0, ah: c.ah || 0, fa: c.fric ? c.fric[0] : 0, ff: c.loc === BACK ? Math.max(1300, near[1] * 1.25) : c.fric ? c.fric[1] : 3000, fb: c.fric ? c.fric[2] : 2000, nas: c.nas || 0, tril: c.trill || 0 });
      if (c.clo && c.ah) put(q + .022, t + d, null, { fa: .06 });
      return t + d;
    };
    parsed.forEach((s, i) => {
      const nx = parsed[i + 1], first = V[s.vow[0]], last = V[s.vow[s.vow.length - 1]];
      let t = s.t - durs(s.on); const t0 = t; for (const p of s.on) t = cons(p, t, first);
      const end = Math.min(s.t + s.len, nx ? nx.t - durs(nx.on) : total - .08), ve = Math.max(s.t + (end - s.t) * .42, end - durs(s.co) * CODA), press = Math.min(CODA, (end - ve) / (durs(s.co) || 1));
      for (let q = s.t; q < ve; q += STEP) {                           // tweeklanken glijden, en een klinker zakt aan het eind iets weg
        const u = (q - s.t) / (ve - s.t), m = s.vow.length > 1 ? Math.max(0, Math.min(1, (u - .3) / .55)) : 0; put(q, q + STEP, first.map((x, k) => x + (last[k] - x) * m), { av: 1 - .35 * u * u, ah: .05 });
      }
      t = ve; for (const p of s.co) t = cons(p, t, last, press);
      // toonhoogte: harde stappen; meer hoogtes worden gelijk over de klinker verdeeld
      const hs = s.h, seg = (ve - s.t) / hs.length;
      for (let j = Math.max(0, Math.round(t0 / STEP)); j < Math.min(N, Math.round((t + .03) / STEP)); j++) {
        const x = j * STEP - s.t, k = Math.max(0, Math.min(hs.length - 1, Math.floor(x / seg))), u = Math.max(0, Math.min(1, x / Math.max(.05, ve - s.t)));
        tr.hz[j] = mtof(o.tone(hs[k], s.strong || k === 0 && hs.length > 1) - (o.fall || 0) * u); tr.size[j] = s.size;
      }
      onsets.push(s.t - PRE);
    });
    // stiltes: de mond staat alvast klaar voor wat er komt
    const fill = k => { let last = 0; for (let i = N - 1; i >= 0; i--) { if (tr[k][i]) last = tr[k][i]; else tr[k][i] = last; } last = 0; for (let i = 0; i < N; i++) { if (tr[k][i]) last = tr[k][i]; else tr[k][i] = last || 500; } };
    ['f1', 'f2', 'f3', 'hz', 'size', 'ff', 'fb'].forEach(fill);
    const smooth = (k, sec) => { const w = Math.max(1, Math.round(sec / STEP / 2)), a = tr[k], b = a.slice(); let s = 0; const g = i => b[Math.max(0, Math.min(N - 1, i))]; for (let j = -w; j <= w; j++) s += g(j); for (let i = 0; i < N; i++) { a[i] = s / (2 * w + 1); s += g(i + w + 1) - g(i - w); } };
    ['f1', 'f2', 'f3'].forEach(k => smooth(k, .034)); ['av', 'ah', 'nas'].forEach(k => smooth(k, .014)); smooth('fa', .006); smooth('hz', o.glide || .008); smooth('size', .02);

    const voc = new Float32Array(n), fr = new Float32Array(n), size = o.size || 1, w = STEP * sr, pi = Math.PI;
    let ph = 0, tilt = 0, b1 = 0, b2 = 0, x1 = 0, x2 = 0; const R = [0, 1, 2, 3, 4].map(() => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 })); let fa0 = 0, fb0 = 0, fb1 = 0, hz = 100, av = 0, ah = 0, fa = 0;
    for (let i = 0, j = -1; i < n; i++) {
      const jj = Math.min(N - 1, (i / w) | 0);
      if (jj !== j) {
        j = jj; const z = size * tr.size[j], nas = tr.nas[j], F = [Math.max(tr.f1[j] * z, tr.hz[j] * 1.02), tr.f2[j] * z, tr.f3[j] * z, 3550 * z, 4500 * z], B = [75 + nas * 60, 95 + nas * 160, 140 + nas * 160, 230, 300];
        for (let k = 0; k < 5; k++) { const r = Math.exp(-pi * B[k] / sr), q = R[k]; q.c = -r * r; q.b = 2 * r * Math.cos(2 * pi * F[k] / sr); q.a = 1 - q.b - q.c; }
        const w0 = 2 * pi * Math.min(tr.ff[j], sr * .42) / sr, al = Math.sin(w0) * tr.fb[j] / tr.ff[j] / 2, a0 = 1 + al; fa0 = al / a0; fb0 = -2 * Math.cos(w0) / a0; fb1 = (1 - al) / a0;
        hz = tr.hz[j];
      }
      av += (tr.av[j] * (tr.tril[j] ? .3 + .7 * Math.max(0, Math.sin(i / sr * 163)) : 1) - av) * .01; ah += (tr.ah[j] - ah) * .01; fa += (tr.fa[j] - fa) * .02;
      const dp = hz / sr; ph += dp; if (ph >= 1) ph -= 1;
      let saw = 1 - 2 * ph; if (ph < dp) { const t = ph / dp; saw += t + t - t * t - 1; } else if (ph > 1 - dp) { const t = (ph - 1) / dp; saw += t * t + t + t + 1; }   // afgeronde hoek: geen bijgeluiden
      const ns = rnd(); tilt += (saw - tilt) * (o.tilt || .7);
      let y = tilt * av + ns * (ah * (o.puff || .5) + av * (o.breath || .02));
      for (let k = 0; k < 5; k++) { const q = R[k], v = q.a * y + q.b * q.y1 + q.c * q.y2; q.y2 = q.y1; q.y1 = v; y = v; }
      voc[i] = y;
      const f = fa0 * (ns - x2) - fb0 * b1 - fb1 * b2; x2 = x1; x1 = ns; b2 = b1; b1 = f; fr[i] = f * fa;
    }
    // gelijkmatig hard, zoals een stem in een mix; daarna de sisklanken erbij en eventueel de beuk erin
    const out = new Float32Array(n); let env = 0, pk = 0, pre = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(voc[i])); const at = 1 - Math.exp(-1 / (sr * .004)), re = 1 - Math.exp(-1 / (sr * .07)); pk = pk || 1;
    const dr = o.drive || 0; let top = 0;
    for (let i = 0; i < n; i++) {
      const x = voc[i] / pk, e = Math.abs(x); env += (e - env) * (e > env ? at : re);
      let y = x * Math.pow(Math.max(env, .06), -(o.comp ?? .25)) * .6; const hi = y - pre; pre = y; y = y * .75 + hi * (o.air ?? 1) + fr[i] * (o.hiss || .25) * .9;
      if (dr) y = Math.tanh(y * (1 + dr * 4)) / (1 + dr * .35);
      const edge = Math.min(1, i / (sr * .004), (n - 1 - i) / (sr * .03)); out[i] = y * edge; top = Math.max(top, Math.abs(out[i]));
    }
    for (let i = 0; i < n; i++) out[i] *= .9 / (top || 1);
    return { data: out, pre: PRE, onsets };
  }

  /* ---- de teksten: verzonnen, vreemd en lekker overdreven. Elk stukje is een halve maat: [voorzanger, de rest] ---- */
  const LINES = {
    downtempo: [   // de zweverige ademcoach met zijn koor; derde waarde = gefluisterd 'smegmet'
      [
        [[], [[0, 7.4, '|o|m', 0]]],
        [[[0, 2, '|a|', 3], [2, 2, 'd|@|m', 3], [4, 3, '|I|n', [5, 7]]]],                                                                     // adem in
        [[], [[0, 7.4, '|a|', 3]]],
        [[[0, 2, '|a|', 5], [2, 2, 'd|@|m', 3], [4, 3, '|A Y|t', [2, 0]]]],                                                                   // adem uit
        [[[0, 2, 'f|u|l', 3], [2, 1, 'j|@|', 3], [3, 2, 'l|e|', 7], [5, 2, 'v|@|r', 3]]],                                                      // voel je lever
        [[], [[0, 3, 's m|E|g', 3], [3, 4, 'm|E|t', [5, 3, 0]]], 1],
        [[], [[0, 7.4, '|o|m', 7]]],
        [[], [[0, 4, '|a|', 3], [4, 3.4, '|o|m', 0]], 1] ],
      [
        [[[0, 2, 'l|a|t', 3], [3, 4, 'l|O|s', [5, 3, 0]]]],                                                                                  // laat los
        [[], [[0, 2, 'l|a|t', 3], [3, 4, 'l|O|s', 0]]],
        [[[0, 1, 'd|@|', 3], [1, 2, 'm|a|n', 7], [3, 1, '|I|s', 5], [4, 1, '|@|n', 3], [5, 2, 'k|a|s', [3, 0]]]],                               // de maan is een kaas
        [[], [[0, 7.4, '|o|m', 0]], 1],
        [[[0, 1, '|I|k', 3], [1, 2, 'b|E|n', 3], [3, 1, '|@|n', 3], [4, 3, 'k|a|s', [7, 3]]]],                                                 // ik ben een kaas
        [[], [[0, 1, 'w|@|j', 3], [1, 2, 'z|@ i|n', 3], [3, 4, 'k|a|s', [5, 3, 0]]]],                                                         // wij zijn kaas
        [[[0, 3, 's m|E|g', 3], [3, 4, 'm|E|t', [5, 3, 0]]], [[0, 7.4, '|o|m', 0]]],
        [[], [[0, 7.4, '|a|', 3]], 1] ],
    ],
    reggaeton: [   // ingezongen door een echte (vrije) mannenstem uit zanger.js; achteraan staat welk zinnetje. De lettergrepen hier zijn voor de toon en de tel
      [
        [[[2.5, 1, 'X|a|', 7], [4, 1, '|a i|', 8], [5, 1, '|a i|', 7], [6, 1.9, '|a i|', [5, 3]]], null, 0, 'ay'],                           // prrra, ay ay ay
        [[[0, 2, 'm|a|', 7], [2, 1, 'm|i|', 5], [3, 1, 't|u|', 7], [4, 2, 'k|e|', 8], [6, 1.8, 's|o|', [7, 5]]], null, 0, 'queso'],           // mami, tu queso
        [[[0, 1, 'm|e|', 3], [1, 2, 'k|e|', 8], [3, 1, 'm|a|', 7], [4, 2, 's m|E|g', 8], [6, 1.8, 'm|E|t', [12, 10, 8]]], null, 0, 'quema'],  // me quema, smegmet
        [[[4, 1, '|e|', 8], [5, 1, '|e|', 8], [6, 1.8, '|e i|', [12, 8]]], [[0, 2, 's m|E|g', 8], [2, 1.6, 'm|E|t', 8]], 0, 'eh3', 'k_smegmet'],
        [[[0, 2, 'b|a i|', 7], [2, 1, 'l|a|', 5], [3, 2, 'd|u|', 7], [5, 1, 'r|o|', 5], [6, 1, 'd|u|', 7], [7, .9, 'r|o|', 5]], null, 0, 'baila'],   // baila duro duro
        [[[0, 1, 'k|o|', 3], [1, 1, 'm|o|', 5], [2, 1, '|u|n', 7], [3, 2, 'b|u|', 12], [5, 2.7, 'X|o|', [10, 7, 5]]], null, 0, 'burro'],     // como un burrro
        [[[0, 1, 't|o|', 3], [1, 1, 'd|a|', 5], [2, 1, 'l|a|', 7], [3, 3, 'n|o|', 11], [6, 1.8, 'c|e|', 7]], [[3, 3, '|o|', 7]], 0, 'noche', 'k_oh'],   // toda la noche
        [[[0, 3, 's m|E|g', 7], [3, 4.6, 'm|E|t', [11, 14, 12, 11, 7]]], [[0, 3, 's m|E|g', 7], [3, 3, 'm|E|t', 7]], 0, 'smegmet', 'k_smegmet'] ],
      [
        [[[0, 1, '|u|m', 0], [1, 1, 'p|o|', 0], [2, 1, 'k|i|', 3], [3, 2.4, 't|o|', 3]], [[6, 1.4, '|e|', 7]], 0, 'poquito', 'k_eh'],           // un poquito · eh!
        [[[0, 1, 't|u|', 7], [1, 1.8, 's|i|', 7], [3, 1, 't|u|', 7], [4, 1.8, 's|i|', 5], [6, 1, 't|u|', 3], [7, .9, 's|i|', 3]], null, 0, 'tusi'],
        [[[0, 1, '|u|m', 0], [1, 1, 'p|o|', 0], [2, 1, 'k|i|', 3], [3, 2.6, 't|o|', [5, 3]], [6, 1, 'm|a|', 3], [7, .9, 'm|i|', 0]], null, 0, 'poquitoma'],   // un poquito mami
        [[[0, 1, 'k|o|', 7], [1, 2.6, 'J|o|', [8, 7]], [4, 1, 'k|o|', 5], [5, 2.6, 'J|o|', [7, 5, 3]]], null, 0, 'cono2'],                    // coño coño
        [[[0, 1, 'd|a|', 0], [1, 1, 'm|e|', 0], [2, 1, '|u|m', 3], [3, 1, 'p|o|', 3], [4, 1, 'k|i|', 7], [5, 2.6, 't|o|', [7, 8, 7]]], null, 0, 'dame'],   // dame un poquito
        [[[0, 1, 't|u|', 7], [1, 1.8, 's|i|', 8], [3, 1, 't|u|', 7], [4, 1.8, 's|i|', 5], [6, 1, 't|u|', 3], [7, .9, 's|i|', 3]], [[2, .9, 'b|o|', 7], [5, .9, 'b|o|', 7]], 0, 'tusi', 'k_bobo'],
        [[[0, .9, 't|o|', 0], [1, 1, 'd|a|', 0], [2, 1, 'l|a|', 3], [3, 1.6, 'n|o|', 8], [5, .9, 'c|e|', 7], [6, .9, 'p|a|', 5], [7, .9, 'p|i|', 3]], null, 0, 'nochepapi'],   // toda la noche papi
        [[[0, 1, 'k|o|', 7], [1, 4, 'J|o|', [12, 11, 12, 11, 7, 7]]], [[6, 1, 'X|a|', 7]], 0, 'cono', 'k_prra'] ],                            // coñooooo · prrra!
      [
        [[[0, 1, 'd|i|', 7], [1, 1, 'm|e|', 7], [2, 1, 'l|o|', 8], [3, 2, 's m|E|g', 7], [5, 2.6, 'm|E|t', [12, 10, 7]]], null, 0, 'dimelo'],  // dímelo smegmet
        [[[5, 1, 'X|a|', 8], [6, 1.8, 'p|a|', [7, 3]]], [[0, 2, '|e|', 7], [2, 2, '|o|', 7]], 0, 'rapa', 'k_ehoh'],                          // eh-oh · prrra-pa
        [[[0, 1, 'k|e|', 8], [1, 1, 'k|a|', 8], [2, 1.7, 'l|o|r', 12], [4, 1, 'k|e|', 8], [5, 1, 'd|o|', 8], [6, 1.8, 'l|o|r', [12, 8]]], null, 0, 'calor'],   // qué calor, qué dolor
        [[[4, 1, '|a i|', 12], [5, 1, '|a i|', 10], [6, 1.8, '|a i|', [8, 7, 3]]], [[0, 1, '|a i|', 8], [1, 1, '|a i|', 8], [2, 1.6, '|a i|', 8]], 0, 'ay3', 'k_ay3'],
        [[[0, 1, 'm|i|', 5], [1, 1, '|a|', 5], [2, 2, 'b w|e|', 8], [4, 1, 'l|a|', 7], [5, 2, 'b|a i|', 8], [7, .9, 'l|a|', 5]], null, 0, 'abuela'],   // mi abuela baila
        [[[0, 1, 'k|o|n', 5], [1, 1, 'l|a|', 5], [2, 1, 'p|a|', 7], [3, 3, 'p|a|', [12, 10]], [6, 1.8, 'j|a|', [8, 5]]], null, 0, 'papaya'],    // con la papaya
        [[[0, 1, 's|i|n', 7], [1, 1, 'p|a|n', 7], [2, 1, 't|a|', 7], [3, 4, 'l|o|n', [11, 12, 11, 7]]], [[4, 3, '|o|', 7]], 0, 'pantalon', 'k_oh'],   // sin pantalón
        [[[0, 2, 's m|E|g', 11], [2, 1, 'm|E|t', 11], [3, 1, 'm|i|', 12], [4, 1, '|a|', 14], [5, 2.7, 'm|o|r', [12, 11, 7]]], [[0, 2, 's m|E|g', 7], [2, 1, 'm|E|t', 7]], 0, 'amor', 'k_smegmet'] ],   // smegmet mi amor
    ],
    schranz: [   // de rave-MC roept, de meute brult terug
      [
        [[[0, 3, 'p|I|L s', 5], [4, 3, 'p|I|L s', 7]]],
        [[[0, 2, '|E|s', 3], [2, 2, '|o u|', 3], [4, 2.6, '|E|s', 3]]],
        [[[0, 2, '|I|n', 3], [2, 5, 's|e i|n', [8, 7]]]],
        [[], [[0, 2, '|I|n', 0], [2, 4, 's|e i|n', 3]]],
        [[[0, 2, 'w|A|n', 3], [2, 2, 't|u|', 3], [4, 3, 'T R|i|', 5]]],
        [[], [[0, 2, 'k|o u|', 0], [2, 4, 'k|e i|n', 3]]],
        [[[0, 2, '|a i|n s', 5], [2, 2, 's w|a i|', 5], [4, 3, 'd R|a i|', 7]]],                                                              // eins zwei drei
        [[], [[0, 3, 's m|E|g', 3], [3, 3.6, 'm|E|t', 0]]] ],
      [
        [[[0, 1, '|a|', 3], [1, 2, 'l|@|s', 3], [3, 1, 'k|a|', 5], [4, 3, 'p|u|t', 8]]],                                                       // alles kaputt
        [[], [[0, 2, 'h|e i|', 3], [4, 2, 'h|e i|', 3]]],
        [[[0, 2, 'n|O|k', 3], [2, 1, '|a i|n', 3], [3, 2, 'p|I|L s', 7], [5, 1, 'b|I|', 5], [6, 1.8, 't|@|', 3]]],                              // noch ein pils bitte
        [[], [[0, 2, 'h|e i|', 3], [4, 2, 'h|e i|', 3]]],
        [[[0, 2, '|E|s', 3], [2, 2, '|o u|', 3], [4, 2.6, '|E|s', 5]]],
        [[[0, 2, 'k|o u|', 5], [2, 4, 'k|e i|n', [8, 7]]]],
        [[[0, 2, 'w|A|n', 3], [2, 2, 't|u|', 3], [4, 3, 'T R|i|', 5]]],
        [[], [[0, 3, 'p|I|L s', 3], [4, 3, 'p|I|L s', 3]]] ],
      [
        [[[0, 1, '|I|n', 3], [1, 1, '|I|n', 3], [2, 1, '|I|n', 3], [3, 4.4, 's|e i|n', [8, 7]]]],                                               // in-in-in-insane
        [[], [[0, 2, 'k|o u|', 0], [2, 4, 'k|e i|n', 3]]],
        [[[0, 1, 'm|u|', 5], [1, 1, 't|i|', 3], [2, 1, 'm|u|', 5], [3, 1, 't|i|', 3], [4, 3, '|E|s', 7]]],                                       // mutti mutti
        [[[0, 2, '|o u|', 7], [2, 2, '|E|s', 7]], [[4, 3, 'h|e i|', 3]]],
        [[[0, 3, 's m|E|g', 5], [3, 4, 'm|E|t', [8, 5]]]],
        [[], [[0, 3, 's m|E|g', 3], [3, 3.6, 'm|E|t', 0]]],
        [[[0, 2, 'w|A|n', 3], [2, 2, 't|u|', 3], [4, 3, 'T R|i|', 5]]],
        [[[0, 3, 'p|I|L s', 8]], [[4, 3, 'p|I|L s', 3]]] ],
    ],
    drill: [   // de brabbel-MC; de laatste waarde is de mondgrootte, de rest is geroep vanuit de hoek
      [
        [[[0, 1.3, 'z|I|', 3], [1.33, 1.3, 'b|@|r', 3], [2.67, 1.3, 'd|@|', 3], [4, 1.3, 'z|I|', 7], [5.33, 2.4, 'b|i|t', 7]]],                 // zibberdezibbiet
        [[[0, 2, '|a|', 5], [2, 2, 'l|a|', 3], [4, 1.8, 's m|E|g', 3], [6, 1.8, 'm|E|t', [0, -5]]]],                                            // alla smegmet
        [[[0, 1.3, 'z|I|', 3], [1.33, 1.3, 'b|@|r', 3], [2.67, 1.3, 'd|@|', 3], [4, 1.3, 'z|I|', 7], [5.33, 2.4, 'b|i|t', [7, 12]]]],
        [[[0, 2, 's m|E|g', 3], [2, 2, 'm|E|t', [0, -5]]], [[6.6, 1.2, 'X|a|', 7]]],                                                            // grrra!
        [[[0, 1.3, 'z|a|', 7], [1.33, 1.3, 'b|@|r', 7], [2.67, 1.3, 'd|@|', 5], [4, 2, 'z|u|', 3], [6, 1.8, 'b|i|', 3]]],                        // zabberdezoebie
        [[[0, 1.3, 'b|u|', 0], [1.33, 1.3, 'b|a|', 0], [2.67, 1.3, 'b|u|', 3], [4, 1.8, 'b|a|', 3]], [[6, 1.8, 'w|o u|', [7, 0]]]],             // boebaboeba · woo
        [[[0, 1, 'z|I|', 3], [1, 1, 'b|@|r', 3], [2, 1, 'd|@|', 3], [3, 1, 'z|I|', 5], [4, 1, 'b|@|r', 5], [5, 1, 'd|@|', 5], [6, 1.8, 'b|i|t', 7]]],
        [[[0, 1, '|a|', 7], [1, 1, 'l|a|', 5], [2, 2, 's m|E|g', 3], [4, 3.6, 'm|E|t', [3, 0, -5, -12]]]] ],                                    // alla smegmeeeet
      [
        [[[0, 2, '|a|', 7], [2, 1, 'l|a|', 5], [3, 1, '|a|', 7], [4, 1, 'l|a|', 5], [5, 1, '|a|', 7], [6, 1.8, 'l|a|', [5, 0]]]],                // alla alla alla
        [[[0, 2, 's m|E|g', 3], [2, 2, 'm|E|t', 0]], [[5.4, 1, 's k X|a|', 7]]],                                                                // smegmet · skrrra
        [[[0, 1.3, 'z|I|', 3], [1.33, 1.3, 'b|@|r', 3], [2.67, 1.3, 'd|@|', 3], [4, 1.3, 'z|I|', 7], [5.33, 2.4, 'b|i|t', 7]]],
        [[[0, 1.3, 'z|I|', 7], [1.33, 2.4, 'b|i|t', 7], [4, 1.3, 'z|I|', 3], [5.33, 2.4, 'b|i|t', [3, -5]]]],
        [[[0, 2, 'w|a|', 3], [2, 1, 'd|@|', 3], [3, 1, 'z|I|', 5], [4, 2, 'b|@|r', 5], [6, 1.8, 'l|i|', 7]]],                                    // wadde zibberlie
        [[[0, 2, 'b|o|m', [0, -5]], [4, 2, 'b|o|m', [0, -5]]], [[2, 1.6, 'h|a|', 7], [6, 1.6, 'h|a|', 7]]],                                     // bom (ha!) bom (ha!)
        [[[0, 1, 'z|I|', 3], [1, 1, 'b|@|r', 3], [2, 1, 'd|@|', 3], [3, 1, 'z|I|', 5], [4, 1, 'b|@|r', 5], [5, 1, 'd|@|', 5], [6, 1.8, 'b|i|t', 7]]],
        [[[0, 2, '|a|', 3], [2, 1, 'l|a|', 3], [3, 1.6, 's m|E|g', 0], [5, 2.7, 'm|E|t', [0, -5, -12]]]] ],
    ],
  };
  /* ---- de stemmen: base = boven de grondtoon van het genre, grid = wanneer hij mag inzetten (zestienden) ---- */
  const VOICE = {
    downtempo: { base: 12, grid: 8, size: 1.1, breath: .07, glide: .05, fall: .8, rev: .5, dly: .18, gain: .55 },
    reggaeton: { base: 10, grid: 8, size: 1.04, breath: .035, glide: .003, tilt: .7, drive: .06, hiss: .2, rev: .22, dly: .28, gain: .9 },
    schranz: { base: 19, grid: 4, size: 1.14, breath: .04, glide: .03, fall: 2.5, drive: .1, hiss: .33, rev: .18, dly: .1, gain: .95 },
    drill: { base: 12, grid: 8, size: 1.04, breath: .04, glide: .03, fall: .6, rev: .2, dly: .16, gain: 1 },
  };
  // zet een gewenste hoogte op de dichtstbijzijnde toon die past bij het akkoord van nu
  const fit = (want, root, set) => { want = Math.round(want); let best = want, d = 99; for (let n = want - 7; n <= want + 7; n++) if (set.includes(((n - root) % 12 + 12) % 12) && Math.abs(n - want) < d) { d = Math.abs(n - want); best = n; } return best; };
  const CHORD = [0, 3, 7], WALK = [0, 3, 5, 7, 10];
  const cache = new Map(), name = a => [a[0], a[1], a[2], a[3].toFixed(5), ...a.slice(4)].join();
  /* geeft de lagen van één stukje: [{ data, pan, gain }], alles al in de toon van het akkoord (tonic = grondtoon nummer, root = grondtoon akkoord) */
  /* de echte stem: een zinnetje uit zanger.js wordt in losse stembandtikken geknipt en opnieuw neergelegd. Dichter op elkaar = hoger, vaker herhaald = langer,
     en de mond (en dus de man) blijft dezelfde. Omdat de toon trapjes maakt in plaats van glijdt, hoor je autotune. */
  let pcm = null; const voices = {};
  function unpack(b, n) {            // de opnames staan in 4 bits per monster (IMA-ADPCM), zodat een telefoon weinig hoeft te laden
    const st = [7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767], IX = [-1, -1, -1, -1, 2, 4, 6, 8], out = new Int16Array(n); let p = 0, i = 0;
    for (let k = 0; k < n; k++) { const v = b.charCodeAt(k >> 1), c = k & 1 ? v >> 4 : v & 15, s = st[i], d = (s >> 3) + (c & 4 ? s : 0) + (c & 2 ? s >> 1 : 0) + (c & 1 ? s >> 2 : 0); p = Math.max(-32768, Math.min(32767, c & 8 ? p - d : p + d)); i = Math.max(0, Math.min(88, i + IX[c & 7])); out[k] = p; } return out;
  }
  const zanger = () => { if (typeof ZANGER === 'undefined') return null; if (!pcm) { pcm = unpack(atob(ZANGER.b), ZANGER.n); } return ZANGER; };
  function clip(n) { if (!voices[n]) { const [o, len, syl, dm] = ZANGER.d[n]; let m = 0; const x = Float32Array.from(pcm.subarray(o, o + len), v => v / 32768), ms = dm.map(d => m += d); voices[n] = { x, syl, m: ms, p: ms.map(c => { let q = 1e-7; for (let i = Math.max(0, c - 220); i < Math.min(len, c + 220); i++) q += x[i] * x[i]; return Math.sqrt(q / 440); }) }; } return voices[n]; }
  function tune(n, syl, o) {
    const { x, syl: src, m, p: pw } = clip(n), sr = o.sr, S = ZANGER.sr, out = new Float32Array(Math.ceil((PRE + 8 * o.sd + .12) * sr)), size = o.size || 1, seg = [];
    const T = syl.map(s => PRE + s[0] * o.sd), cons = src.map(([a, b], i) => Math.min((b - a) / S, i && syl[i][0] - syl[i - 1][0] < 1.5 ? o.sd * .48 : .16));
    syl.forEach((s, i) => {                                                      // per lettergreep: medeklinker vlak voor de tel, dan de klinker op maat gerekt
      const [c, v, e] = src[i].map(q => q / S), nx = i + 1 < syl.length ? T[i + 1] - cons[i + 1] : 1e9, end = Math.min(T[i] + s[1] * o.sd, nx), L = end - T[i], l = e - v, hd = Math.min(.035, l * .25, L * .25), tl = Math.min(Math.max(.03, e - (src[i][3] ?? 0) / S + .015), l * .6, L * .38, .15), h = [].concat(s[3] ?? 0).map(q => o.tone(q, s[1] >= 2));
      seg.push({ a: T[i] - cons[i], b: end, map: [[T[i] - cons[i], c], [T[i], v], [T[i] + hd, v + hd], [end - tl, e - tl], [end, e]], h, t: T[i], L, v: src[i][1], ve: src[i][3] ?? e * S, glue: nx - end < .03 });
    });
    const near = (s, a, b) => { let i = at(s); if (m[i] < a) while (i + 1 < m.length && m[i] < a) i++; else if (m[i] > b) while (i > 0 && m[i] > b) i--; return i; }, at = s => { let a = 0, b = m.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (m[c] < s) a = c; else b = c; } return s - m[a] < m[b] - s ? a : b; };
    const grain = (t, c, w, g) => {                                              // één tikje, met een zachte rand
      const N = Math.ceil(w * sr / S / size), o0 = Math.round(t * sr); for (let i = -N; i <= N; i++) { const k = o0 + i, p = c + i * S / sr * size, j = Math.floor(p); if (k < 0 || k >= out.length || j < 1 || j + 2 >= x.length) continue;
        const f = p - j, y0 = x[j - 1], y1 = x[j], y2 = x[j + 1], y3 = x[j + 2], y = y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0))); out[k] += y * g * (.5 + .5 * Math.cos(Math.PI * i / (N + 1))); }
    };
    let hz = 0, r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 1073741824 - 1;
    for (const q of seg) {
      let t = q.a, k = 0; const edge = u => Math.min(1, (u - q.a) / .006 + .2, q.glue ? 1 : Math.max(0, (q.b - u) / .03));
      while (t < q.b) {
        while (k < 3 && t >= q.map[k + 1][0]) k++; const [t0, s0] = q.map[k], [t1, s1] = q.map[k + 1], s = (s0 + (s1 - s0) * (t - t0) / Math.max(1e-4, t1 - t0)) * S, vow = s >= q.v && s < q.ve, i = m.length ? (vow ? near(s, q.v, q.ve) : at(s)) : 0, P = m.length > 1 ? Math.min(i ? m[i] - m[i - 1] : 1e9, i + 1 < m.length ? m[i + 1] - m[i] : 1e9) : 1e9;
        if (Math.abs(m[i] - s) < P * 1.1 || vow && m[i] >= q.v && m[i] <= q.ve) {         // in een klinker altijd op toon, ook waar de echte stem kraakte
          const u = Math.max(0, t - q.t) / q.L, n = q.h[Math.min(q.h.length - 1, u * q.h.length | 0)], want = 440 * Math.pow(2, (n - 69) / 12) * (1 + (q.L > .3 ? .011 * Math.min(1, Math.max(0, t - q.t - .18) * 6) * Math.sin(t * 35 + Math.sin(t * 5)) : 0)) * (1 - (q.L > .2 ? .035 * Math.exp(-Math.max(0, t - q.t) / .03) : 0)) * (1 - (q.glue ? 0 : .06 * Math.pow(u, 8))) * (1 + rnd() * .0025);   // even aanzetten van onderen, een eigen trilling, en aan het eind loslaten
          hz = hz ? hz + (want - hz) * .62 : want; const per = 1 / hz; grain(t, m[i], P, Math.sqrt(Math.min(2, per * S / P)) * edge(t) * Math.pow(Math.min(vow ? 7 : 2, .2 / pw[i]), vow ? .72 : .5) * (1 - .4 * u * u)); t += per;
        } else { grain(t, s + (s1 - s0 > (t1 - t0) * .8 ? 0 : rnd() * 60), 110, edge(t) * .75); t += 110 / S / size; }                        // sissen en ploffen: gewoon verder leggen
      }
    }
    const d = 1 + (o.drive || 0) * 5; let pk = 1e-6; for (const v of out) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] / pk * d) / Math.tanh(d) * .85;
    return { data: out };
  }
  function chunk(g, line, part, sd, sr, tonic, root, pitch = 0, rough = 0) {
    const key = name([g, line, part, sd, sr, tonic, root, pitch, rough]); if (cache.has(key)) return cache.get(key);
    const real = g === 'reggaeton' && zanger(), S = VOICE[g], [L, K] = LINES[g][line][part], base = tonic + S.base + pitch, o = { sr, sd, ...S, drive: (S.drive || 0) + rough * .8 }, out = { pre: PRE, onsets: [...L, ...(K || [])].map(s => s[0] * sd), layers: [] };
    const lead = (h, strong) => fit(base + (real ? h * .75 : h), root, strong ? CHORD : WALK);   // de echte zanger blijft dicht bij zijn eigen hoogte, dat klinkt het menselijkst
    const up = (n, k) => { while (k--) do n++; while (!CHORD.includes(((n - root) % 12 + 12) % 12)); return n; };   // de volgende akkoordtoon erboven
    const add = (syl, opt, pan, gain, late = 0) => { out.layers.push({ data: (real ? tune(LINES[g][line][part][syl === K ? 4 : 3], syl, { ...o, size: 1, ...opt }) : render(syl, { ...o, ...opt })).data, pan, gain, late }); };
    if (L.length) add(L, { tone: lead }, 0, 1);
    if (g === 'downtempo') {
      if (K) [[-.8, 0, 1.02], [.8, 1, 1.15], [-.35, 2, 1.2], [.35, 0, .9]].forEach(([pan, k, size], i) => add(K, { size, breath: .12, hiss: .12, tone: h => up(fit(base + 12 + h - 7, root, CHORD), k) }, pan, .42, i * .02));
    } else if (g === 'reggaeton') {
      add(L, { size: .985, tone: (h, st) => lead(h, st) + .1 }, -.5, .3, .013); add(L, { size: 1.05, tone: (h, st) => up(lead(h, st), 1) }, .55, .2, .007);   // dubbel ingezongen, en een akkoordtoon erboven
      if (K) [[.65, 0, .94], [-.65, 1, 1.06]].forEach(([pan, k, size], i) => add(K, { size, drive: .25, tone: h => up(fit(base + 2 + h * .6, root, CHORD), k) }, pan, .5, i * .012));   // zijn maten
    } else if (g === 'schranz') {
      if (K) [[-.85, 0, .92], [.85, 7, 1.2], [-.4, 3, 1.1], [.4, 12, 1.28], [0, 0, 1]].forEach(([pan, k, size], i) => add(K, { size, breath: .1, drive: .4 + rough * .8, hiss: .22, fall: 3 + i * .4, tone: h => root + 12 + pitch + k + h + [.15, -.2, .25, -.1, 0][i] }, pan, .4, [0, .014, .022, .009, .004][i]));   // de meute, net niet gelijk
    } else {
      if (L.length) add(L, { size: .86, hiss: .1, tone: (h, s) => lead(h, s) - 12 }, 0, .42);                                                        // een dikke schaduw eronder
      if (K) add(K, { size: 1.22, tone: h => fit(root + 24 + pitch + h, root, CHORD) }, part % 2 ? .7 : -.7, .6);
    }
    if (cache.size > 14) cache.delete(cache.keys().next().value); cache.set(key, out); return out;
  }
  // in een eigen draad alvast uitrekenen wat straks nodig is; lukt dat niet, dan gebeurt het ter plekke
  const busy = new Set(); let wk = null;
  if (typeof document !== 'undefined') try { const z = document.createElement('script'); z.src = 'zanger.js?v=4'; z.async = true; z.onload = () => { for (const k of [...cache.keys()]) if (k.startsWith('reggaeton')) cache.delete(k); }; document.head.append(z); wk = new Worker('stem.js?v=12'); wk.onmessage = e => { busy.delete(e.data.k); if (!cache.has(e.data.k)) cache.set(e.data.k, e.data.r); if (cache.size > 14) cache.delete(cache.keys().next().value); }; wk.onerror = () => { wk = null; }; } catch (e) { wk = null; }
  else onmessage = e => { if (e.data[0] === 'reggaeton' && typeof ZANGER === 'undefined') try { importScripts('zanger.js?v=4'); } catch (_) {} const r = chunk(...e.data); postMessage({ k: name(e.data), r }); };
  const warm = (...a) => { const k = name(a); if (wk && !cache.has(k) && !busy.has(k)) { busy.add(k); wk.postMessage(a); } };
  return { render, tune, zanger, chunk, warm, fit, LINES, VOICE, CHORD };
})();
