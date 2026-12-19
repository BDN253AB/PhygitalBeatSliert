/* PhygitalBeatSliert Live · de beesten: geen mensen in de mond, maar wezens. Vervangt stem.js op beesten.html.
   Alles wordt uitgerekend, er zit geen enkele opname in. Elk wezen heeft een eigen manier van geluid maken:
   kikkers zijn tikjes in een wangzak, de walvis is een glijdende toon, de papegaai fluit en krast, het monster heeft
   rafelige stembanden, enzovoort. Alles wat een toonhoogte heeft, valt in het akkoord van dat moment.

   Een geluidje: [tel, lengte, wie, hoogte in halve tonen, plek -1..1, grootte] */
'use strict';
const STEM = (() => {
  const TAU = Math.PI * 2, PRE = .3, hzOf = n => 440 * Math.pow(2, (n - 69) / 12), lerp = (a, b, u) => a + (b - a) * u, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  const path = (l, u) => { const x = cl(u) * (l.length - 1), i = Math.min(l.length - 2, x | 0); if (l.length === 1) return l[0]; const f = x - i, s = f * f * (3 - 2 * f); return Array.isArray(l[0]) ? l[i].map((v, k) => lerp(v, l[i + 1][k], s)) : lerp(l[i], l[i + 1], s); };
  const bump = (u, a = .08, r = .25) => cl(u / a) * cl((1 - u) / r);
  // klinkerstanden van een bek
  const M = { a: [780, 1250, 2600], o: [460, 820, 2500], u: [300, 720, 2300], e: [480, 1950, 2650], i: [300, 2350, 3100], y: [290, 1750, 2300] };
  const mond = s => [...s].map(c => M[c]);

  function put(out, sr, t, buf, gain) { let pk = 1e-6; for (const v of buf) pk = Math.max(pk, Math.abs(v)); const o = Math.round(t * sr), k = gain / pk; for (let i = 0; i < buf.length && o + i < out.length; i++) if (o + i >= 0) out[o + i] += buf[i] * k; }

  /* een keel: rafelige trilling door vijf meebewegende holtes */
  function keel(out, sr, t, len, gain, q) {
    const n = Math.round(len * sr), b = new Float32Array(n), R = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0, 0]), size = q.size || 1; let ph = 0, jm = 1, am = 1, alt = 0, lp = 0, env = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, T = i / sr;
      if (i % 48 === 0) { const F = path(q.form, q.fu ? q.fu(u) : u), f = [F[0], F[1], F[2], 3600, 4600], w = q.wide || 1; for (let k = 0; k < 5; k++) { const r = Math.exp(-Math.PI * [85, 110, 160, 260, 340][k] * w / sr), c = 2 * r * Math.cos(TAU * Math.min(sr * .45, f[k] * size) / sr); R[k][0] = 1 - c + r * r; R[k][1] = c; R[k][2] = -r * r; } env = q.env ? q.env(u, T) : bump(u); }
      const vib = q.vib ? 1 + q.vib * Math.sin(TAU * (q.vr || 5.6) * T + (q.vp || 0)) * cl(T * 4) : 1, dp = q.hz(u, T) * vib * jm / sr; ph += dp;
      if (ph >= 1) { ph -= 1; jm = 1 + (q.jit || 0) * rnd(); alt ^= 1; am = (1 - (q.shim || 0) * Math.abs(rnd())) * (alt ? 1 - (q.sub || 0) : 1); }
      let s = 1 - 2 * ph; if (ph < dp) { const x = ph / dp; s += x + x - x * x - 1; } else if (ph > 1 - dp) { const x = (ph - 1) / dp; s += x * x + x + x + 1; }
      const ns = rnd(); lp += (s * am - lp) * (q.tilt || .5); let y = lp + ns * (q.breath || .03) * (.35 + .65 * (1 - ph));
      if (q.rasp) y *= 1 - q.rasp * (.5 + .5 * Math.sin(TAU * (q.rr || 27) * T + 2 * Math.sin(T * 31)));
      for (const r of R) { const v = r[0] * y + r[1] * r[3] + r[2] * r[4]; r[4] = r[3]; r[3] = v; y = v; }
      b[i] = y * env;
    }
    if (q.drive) { let pk = 1e-6; for (const v of b) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < n; i++) b[i] = Math.tanh(b[i] / pk * (1 + q.drive * 7)); }
    put(out, sr, t, b, gain);
  }
  /* een toon zonder keel: fluiten, zingen onder water, druppels */
  function toon(out, sr, t, len, gain, q) {
    const n = Math.round(len * sr), b = new Float32Array(n), H = q.harm || [1]; let ph = 0, n1 = 0, n2 = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, T = i / sr, hz = q.hz(u, T) * (q.vib ? 1 + q.vib * Math.sin(TAU * (q.vr || 5.4) * T) * cl(T * 5) : 1); ph += hz / sr; let y = 0; for (let k = 0; k < H.length; k++) if (hz * (k + 1) < sr * .45) y += H[k] * Math.sin(TAU * ph * (k + 1));
      if (q.breath) { const r = .985, c = 2 * r * Math.cos(TAU * hz / sr), v = rnd() * .03 + c * n1 - r * r * n2; n2 = n1; n1 = v; y += v * q.breath; }
      b[i] = y * (q.env ? q.env(u, T) : bump(u));
    }
    put(out, sr, t, b, gain);
  }
  /* een wangzak: losse tikjes die elk even nagalmen in twee holtes */
  function wang(out, sr, t, len, gain, q) {
    const n = Math.round(len * sr), b = new Float32Array(n); let ph = 1, a1 = 0, a2 = 0, b1 = 0, b2 = 0; const r1 = Math.exp(-Math.PI * (q.bw || 120) / sr), r2 = Math.exp(-Math.PI * (q.bw || 120) * 1.8 / sr); let am = 1;
    for (let i = 0; i < n; i++) {
      const u = i / n; ph += q.rate(u) / sr * am; let x = 0; if (ph >= 1) { ph -= 1; am = 1 + rnd() * .07; x = 1 + rnd() * .2; }
      const f = q.f(u), c1 = 2 * r1 * Math.cos(TAU * f / sr), c2 = 2 * r2 * Math.cos(TAU * Math.min(sr * .4, f * (q.two || 2.6)) / sr), v = x + c1 * a1 - r1 * r1 * a2, w = x + c2 * b1 - r2 * r2 * b2; a2 = a1; a1 = v; b2 = b1; b1 = w; b[i] = (v * .7 + w * .55 + rnd() * .02) * (q.env ? q.env(u) : bump(u, .25, .3));
    }
    put(out, sr, t, b, gain);
  }

  /* ---- wie er allemaal in de mond wonen: (uit, sr, tijd, lengte, midinoot, grootte, rauw) ---- */
  const WIE = {
    // kikkervijver
    kwaak: (o, sr, t, l, n, z) => { const f = hzOf(n + 24); wang(o, sr, t, Math.min(l, .42), .8, { rate: u => lerp(58, 118, Math.sqrt(u)) / z, f: u => f * (.82 + .2 * Math.sin(Math.PI * u)), two: 2.45, bw: 150 }); },
    krrr: (o, sr, t, l, n, z) => { const f = hzOf(n + 24); wang(o, sr, t, l, .6, { rate: u => lerp(17, 34, u) / z, f: () => f, two: 3.1, bw: 210, env: u => bump(u, .4, .12) }); },
    plonk: (o, sr, t, l, n, z) => { const f = hzOf(n + 12); toon(o, sr, t, .32, .85, { hz: (u, T) => f * (1 + .35 * Math.exp(-T * 70)), harm: [1, .28, .5, .06, .12], env: (u, T) => cl(T * 600) * Math.exp(-T * 15) }); },
    piep: (o, sr, t, l, n, z) => { const f = hzOf(n + 48); toon(o, sr, t, .13, .28, { hz: u => f * (.88 + .12 * Math.sqrt(u)), harm: [1, .05], env: u => bump(u, .3, .5) }); },
    // walvis
    walvis: (o, sr, t, l, n, z) => { const f = hzOf(n + 12), w = [.75, 1, 1.02, 1.5, 1.26, 1, .72]; toon(o, sr, t, l, .8, { hz: u => f * path(w, u), harm: [1, .55, .35, .12, .16, .04, .05], vib: .012, vr: 4.1, breath: .5, env: u => bump(u, .22, .4) * (.8 + .2 * Math.sin(u * 40)) }); },
    klik: (o, sr, t, l, n, z) => { wang(o, sr, t, l, .34, { rate: u => lerp(9, 60, u * u), f: u => lerp(1500, 3800, u), two: 1.7, bw: 500, env: u => bump(u, .1, .1) }); },
    // papegaai
    fluit: (o, sr, t, l, n, z) => { const f = hzOf(n + 36); toon(o, sr, t, l, .55, { hz: (u, T) => f * (1 - .16 * Math.exp(-T * 45)) * (u > .86 ? 1 - (u - .86) * .5 : 1), harm: [1, .035, .012], vib: .012, vr: 6, breath: .9, env: u => bump(u, .1, .16) }); },
    lokfluit: (o, sr, t, l, n, z) => { const f = hzOf(n + 36); toon(o, sr, t, l * .42, .6, { hz: u => f * lerp(.62, 1.5, u * u), harm: [1, .03], breath: 1, env: u => bump(u, .15, .12) }); toon(o, sr, t + l * .46, l * .54, .6, { hz: u => f * path([.75, 1.34, .95, .55], u), harm: [1, .03], breath: 1, env: u => bump(u, .1, .3) }); },   // fwiet-fwieuw
    kras: (o, sr, t, l, n, z, d) => keel(o, sr, t, Math.min(l, .5), .62, { hz: (u, T) => 620 * z * path([.8, 1.35, 1.2, .7], u) * (1 + .13 * Math.sin(TAU * 83 * T)), form: [[1100, 2300, 3300], [1500, 2800, 3700], [1000, 2100, 3200]], jit: .12, shim: .5, breath: .5, wide: 1.8, drive: .25 + d, tilt: .8, env: u => bump(u, .06, .3) }),
    ratel: (o, sr, t, l, n, z) => { const f = hzOf(n + 36); toon(o, sr, t, l, .5, { hz: (u, T) => f * (1 + .09 * Math.sin(TAU * 26 * T)), harm: [1, .05], breath: .5, env: (u, T) => bump(u, .05, .1) * (.35 + .65 * cl(Math.sin(TAU * 26 * T) * 2 + .5)) }); },
    // praatbas: een dikke snaar met een mond eromheen
    praat: (o, sr, t, l, n, z, d, m = 'oao') => keel(o, sr, t, l, .85, { hz: (u, T) => hzOf(n) * (1 - .3 * Math.exp(-T * 60)), form: mond(m), size: .95, wide: .55, tilt: .95, breath: 0, drive: .12 + d, env: (u, T) => cl(T * 250) * cl((1 - u) / .12) }),
    // monster en zijn horde
    brul: (o, sr, t, l, n, z, d) => keel(o, sr, t, l, .9, { hz: u => hzOf(n) * path([.8, 1.25, 1.1, .7], u), form: mond('uaao'), size: .68 * z, jit: .16, shim: .55, sub: .6, breath: .8, rasp: .45, rr: 31, wide: 1.5, tilt: .7, drive: .55 + d, env: u => bump(u, .12, .3) }),
    grom: (o, sr, t, l, n, z, d) => keel(o, sr, t, l, .75, { hz: u => hzOf(n) * .5 * path([1, 1.12, .85], u), form: mond('uou'), size: .62 * z, jit: .1, shim: .4, sub: .5, breath: .4, rasp: .85, rr: 22, wide: 1.3, drive: .4 + d, env: u => bump(u, .2, .2) }),
    hap: (o, sr, t, l, n, z, d) => { keel(o, sr, t, Math.min(l, .22), .9, { hz: u => hzOf(n) * lerp(1.5, .7, u), form: mond('ao'), size: .7 * z, jit: .2, shim: .5, sub: .5, breath: 1, wide: 1.6, drive: .6 + d, env: u => bump(u, .04, .5) }); wang(o, sr, t, .05, .6, { rate: () => 70, f: () => 2100, bw: 900, env: u => 1 - u }); },
    // wolf en hyena
    huil: (o, sr, t, l, n, z) => keel(o, sr, t, l, .7, { hz: u => hzOf(n + 12) * path([.6, .98, 1.01, 1, 1, .99, .8], u), form: mond('uoouu'), size: 1.05 * z, jit: .006, breath: .12, vib: .012, vr: 4.6, vp: z * 9, tilt: .22, env: u => bump(u, .14, .35) }),
    lach: (o, sr, t, l, n, z, d) => { const k = Math.max(2, Math.round(l / .105)); for (let i = 0; i < k; i++) keel(o, sr, t + i * l / k, l / k * .72, .6 * (1 - i / k * .25), { hz: u => hzOf(n + 24) * (1 + i * .055) * path([.8, 1.28, .85], u), form: mond('iea'), size: 1.25 * z, jit: .035, shim: .25, breath: .35, wide: 1.2, drive: .1 + d, env: u => bump(u, .12, .4) }); },
    // heliumkoor
    ...Object.fromEntries([['laa', 'ia'], ['wie', 'uii'], ['joe', 'iuu'], ['noo', 'uoo'], ['hee', 'ee']].map(([k, m]) => [k, (o, sr, t, l, n, z) => { for (let i = 0; i < 3; i++) { const late = Math.abs(rnd()) * .022; keel(o, sr, t + late, l, .42, { hz: (u, T) => hzOf(n + 24 + i * 12 * (i === 2 ? 0 : 1)) * (1 + rnd() * .0004 + (i - 1) * .006) * (1 - .12 * Math.exp(-T * 28)), form: mond(m), fu: u => cl(u * 4), size: (1.75 + i * .14) * z, jit: .012, shim: .12, breath: .12, vib: .011, vr: 6.4 + i * .7, vp: i * 2, tilt: .35, env: u => bump(u, .1, .22) }); } }])),
    // boer en bubbels
    boer: (o, sr, t, l, n, z, d) => keel(o, sr, t, l, .95, { hz: u => 74 / z * path([.8, 1.15, 1, 1.2, .75], u), form: mond('uoaaou'), size: .92, jit: .3, shim: .75, sub: .35, breath: .25, rasp: .3, rr: 13, wide: 1.1, tilt: .6, drive: .12 + d, env: (u, T) => bump(u, .05, .25) * (.75 + .25 * Math.sin(T * 47 + 3 * Math.sin(T * 19))) }),
    blub: (o, sr, t, l, n, z) => { const f = hzOf(n + 24); toon(o, sr, t, .11, .7, { hz: u => f * lerp(.6, 1.5, u * u), harm: [1, .12], env: u => cl(u * 12) * Math.pow(1 - u, 1.4) }); },
  };

  /* ---- wat ze doen: twee soorten per genre, acht halve maten lang ---- */
  const praat = (...l) => l.map(([a, b, m, h]) => [a, b, 'praat', h, 0, 1, m]);
  const LINES = (() => {
    const K1 = [[0, 2.4, 'kwaak', 0, -.6, 1.1], [3, 2.2, 'kwaak', 7, .6, .8], [6, 1, 'plonk', 12, 0, 1], [7, 1, 'plonk', 7, 0, 1]], K2 = [[0, 1, 'plonk', 0, 0, 1], [1.5, 1, 'plonk', 7, .6, 1], [3, 1, 'plonk', 12, -.6, 1], [4, 3.6, 'krrr', 3, .6, 1.2]],
      K3 = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i, 1, 'piep', [0, 7, 3, 7][i % 4], i % 2 ? .6 : -.6, 1]).concat([[2, 2, 'kwaak', -5, 0, 1.4], [6, 1.6, 'kwaak', 0, 0, 1.2]]), K4 = [[0, 1.6, 'kwaak', 0, -.6, 1], [2, 1.6, 'kwaak', 3, .6, .9], [4, 1.6, 'kwaak', 7, -.6, .8], [6, 1.8, 'kwaak', 12, .6, .7]];
    const W1 = [[0, 7.6, 'walvis', 0, -.6, 1]], W2 = [[1, 3, 'klik', 0, .6, 1], [4, 3.8, 'walvis', 7, .6, 1]], W3 = [[0, 5, 'walvis', 12, 0, 1], [5, 2.6, 'klik', 0, -.6, 1]];
    const P1 = [[0, 1.4, 'fluit', 7, 0, 1], [1.5, 1.3, 'fluit', 12, 0, 1], [3, 2.6, 'fluit', 15, 0, 1], [6, .9, 'fluit', 12, 0, 1], [7, .9, 'fluit', 7, 0, 1]], P2 = [[0, 2.6, 'kras', 0, -.6, 1], [3, 2, 'kras', 0, .6, 1.25], [5, 2.6, 'ratel', 7, 0, 1]],
      P3 = [[0, 1.4, 'fluit', 12, 0, 1], [1.5, 1.3, 'fluit', 7, 0, 1], [3, 1.4, 'fluit', 3, 0, 1], [4.5, 3, 'fluit', 0, 0, 1]], P4 = [[0, 4, 'lokfluit', 7, .6, 1], [4, 1, 'kras', 0, -.6, 1.4], [5, 1, 'kras', 0, -.6, 1.4], [6, 1.8, 'kras', 0, -.6, 1]];
    const B1 = praat([0, 2.8, 'oao', 0], [3, 2.8, 'uia', 0], [6, 1.8, 'oi', 7]), B2 = praat([0, 1.4, 'ua', 0], [1.5, 1.3, 'ua', 0], [3, 2.8, 'iaio', 12], [6, .9, 'ao', 7], [7, .9, 'ao', 3]), B3 = praat([0, 5.6, 'uoaeiaou', 0], [6, 1.8, 'ia', -5]);
    const R1 = [[0, 6.5, 'brul', 0, 0, 1]], R2 = [[0, 1.6, 'hap', 0, -.6, 1], [2, 1.6, 'hap', 0, .6, 1.1], [4, 1.6, 'hap', 3, -.6, 1], [6, 1.6, 'hap', 7, .6, .9]], R3 = [[0, 7.6, 'grom', 0, 0, 1]], R4 = [[0, 3.6, 'brul', 7, -.6, 1.15], [.2, 3.4, 'brul', 0, .6, .95], [4, 3.8, 'brul', 12, 0, 1.2]];
    const H1 = [[0, 7.7, 'huil', 7, -.6, 1], [.6, 7, 'huil', 0, .6, .9]], H2 = [[0, 5, 'lach', 0, .6, 1], [5, 2.8, 'lach', 7, -.6, 1.15]], H3 = [[0, 3.6, 'lach', 3, -.6, 1.1], [4, 3.7, 'huil', 12, 0, 1.1]];
    const C1 = [[0, 1.2, 'laa', 12, 0, 1], [1.33, 1.2, 'laa', 12, 0, 1], [2.67, 1.2, 'laa', 15, 0, 1], [4, 3.5, 'noo', 19, 0, 1]], C2 = [[0, 2.5, 'wie', 19, -.6, 1], [3, 2.5, 'wie', 15, .6, 1], [6, 1.8, 'joe', 12, 0, 1]], C3 = [0, 1, 2, 3].map(i => [i * 1.33, 1.1, 'hee', [12, 15, 12, 19][i], i % 2 ? .6 : -.6, 1.06]).concat([[5.4, 2.4, 'joe', 24, 0, 1]]), C4 = [[0, 3.8, 'noo', 12, -.6, 1], [0, 3.8, 'laa', 19, .6, 1], [4, 3.7, 'wie', 24, 0, 1]];
    const O1 = [[0, 4.5, 'boer', 0, 0, 1], [5, 1, 'blub', 0, .6, 1], [5.67, 1, 'blub', 3, -.6, 1], [6.33, 1, 'blub', 7, .6, 1], [7, 1, 'blub', 12, -.6, 1]], O2 = [0, 1, 2, 4, 5, 6].map((s, i) => [s, 1, 'blub', [0, 7, 12, 3, 7, 15][i], i % 2 ? .6 : -.6, 1]).concat([[2.8, 1.1, 'boer', 0, 0, .7], [7, 1, 'boer', 0, 0, .6]]), O3 = [[0, 1.6, 'boer', 0, -.6, .8], [2, 1.6, 'boer', 0, .6, .65], [4, 3.7, 'boer', 0, 0, 1.25]];
    const all = { downtempo: [[K1, K2, K1, K3, K4, K2, K3, K4], [W1, W2, W1, W3, W1, W2, W3, W1]], reggaeton: [[P1, P2, P3, P4, P1, P2, P1, P4], [B1, B2, B1, B3, B1, B2, B2, B3]], schranz: [[R1, R2, R3, R2, R1, R2, R3, R4], [H1, H2, H3, H2, H1, H2, H3, H1]], drill: [[C1, C2, C1, C3, C1, C2, C3, C4], [O1, O2, O1, O3, O2, O1, O2, O3]] };
    for (const g in all) all[g] = all[g].map(l => l.map(p => [p]));
    return all;
  })();
  const VOICE = {
    downtempo: { base: 12, grid: 8, rev: .45, dly: .22, gain: .8 },
    reggaeton: { base: 12, grid: 8, rev: .25, dly: .24, gain: .8 },
    schranz: { base: 12, grid: 4, rev: .22, dly: .08, gain: .95 },
    drill: { base: 12, grid: 8, rev: .28, dly: .18, gain: .9 },
  };
  const CHORD = [0, 3, 7], fit = (want, root) => { let best = want, d = 99; for (let n = want - 6; n <= want + 6; n++) if (CHORD.includes(((n - root) % 12 + 12) % 12) && Math.abs(n - want) < d) { d = Math.abs(n - want); best = n; } return best; };
  const cache = new Map(), name = a => [a[0], a[1], a[2], a[3].toFixed(5), ...a.slice(4)].join();
  function chunk(g, line, part, sd, sr, tonic, root, pitch = 0, rough = 0) {
    const key = name([g, line, part, sd, sr, tonic, root, pitch, rough]); if (cache.has(key)) return cache.get(key);
    const L = LINES[g][line][part][0], len = Math.ceil((PRE + 8 * sd + .2) * sr), lay = new Map(), out = { pre: PRE, onsets: L.map(e => e[0] * sd), layers: [] };
    for (const [s, l, who, h, pan, size, extra] of L) {
      if (!lay.has(pan)) lay.set(pan, new Float32Array(len));
      WIE[who](lay.get(pan), sr, PRE + s * sd, l * sd, fit(tonic + VOICE[g].base + pitch + h, root), size, rough * .5, extra);
    }
    for (const [pan, data] of lay) { for (let i = 0; i < data.length; i++) { const x = data[i]; if (Math.abs(x) > .8) data[i] = Math.sign(x) * (.8 + .2 * Math.tanh((Math.abs(x) - .8) * 3)); } const n = Math.round(sr * .02); for (let i = 0; i < n; i++) data[data.length - 1 - i] *= i / n; out.layers.push({ data, pan, gain: 1, late: 0 }); }
    if (cache.size > 14) cache.delete(cache.keys().next().value); cache.set(key, out); return out;
  }
  const busy = new Set(); let wk = null;
  if (typeof document !== 'undefined') try { wk = new Worker('stem-beesten.js?v=1'); wk.onmessage = e => { busy.delete(e.data.k); if (!cache.has(e.data.k)) cache.set(e.data.k, e.data.r); if (cache.size > 14) cache.delete(cache.keys().next().value); }; wk.onerror = () => { wk = null; }; } catch (e) { wk = null; }
  else onmessage = e => { const r = chunk(...e.data); postMessage({ k: name(e.data), r }); };
  const warm = (...a) => { const k = name(a); if (wk && !cache.has(k) && !busy.has(k)) { busy.add(k); wk.postMessage(a); } };

  /* ---- hun bekken in beeld: r = grootte, t = tijd, p = hoe hard hij nu klinkt, alt = het tweede wezen ---- */
  function face(g, genre, x, y, r, t, p, a, alt) {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.sin(t * .9) * .08); g.lineCap = g.lineJoin = 'round';
    const op = .16 + p * .84, B = (cx, cy, rx, ry, col, s = 0) => { g.beginPath(); for (let i = 0; i <= 22; i++) { const q = i / 22 * TAU, w = 1 + .06 * Math.sin(2 * q + s + t) + .05 * Math.sin(3 * q - s * 2 - t * .7); g.lineTo(cx + Math.cos(q) * rx * w, cy + Math.sin(q) * ry * w); } g.closePath(); g.fillStyle = col; g.fill(); };
    const eye = (cx, cy, q, col = '#fff') => { B(cx, cy, q, q, col, cx); B(cx + Math.sin(t * 1.3) * q * .25, cy + q * .1, q * .48, q * .55, '#12041f', cy); };
    const key = genre + (alt ? 2 : 1);
    if (key === 'downtempo1') {                // kikker met een wangzak
      B(0, r * .5, r * (.55 + p * .5), r * (.3 + p * .55), '#d9ff3d', 1); B(0, 0, r * 1.05, r * .66, '#23d45a', 2); eye(-r * .55, -r * .6, r * .3, '#ffee00'); eye(r * .55, -r * .6, r * .3, '#ffee00');
      g.beginPath(); g.moveTo(-r * .85, -r * .02); g.quadraticCurveTo(0, r * (.35 + op * .25), r * .85, -r * .02); g.quadraticCurveTo(0, r * (.28 - op * .35), -r * .85, -r * .02); g.fillStyle = '#3a0030'; g.fill(); g.lineWidth = r * .07; g.strokeStyle = '#0b5a2a'; g.stroke();
    } else if (key === 'downtempo2') {         // walvis
      B(-r * .05, 0, r * 1.15, r * .68, '#2e5bff', 3); B(0, r * .32, r * .9, r * .3, '#bfe6ff', 4); eye(-r * .35, -r * .12, r * .14); g.strokeStyle = '#2e5bff'; g.lineWidth = r * .22; g.beginPath(); g.moveTo(r * .95, 0); g.quadraticCurveTo(r * 1.35, -r * .1, r * 1.45, -r * (.55 + p * .3)); g.stroke();
      g.strokeStyle = '#12041f'; g.lineWidth = r * (.05 + op * .2); g.beginPath(); g.moveTo(-r * 1.02, r * .16); g.quadraticCurveTo(-r * .5, r * .34, -r * .1, r * .2); g.stroke(); for (let i = 0; i < 3; i++) B(-r * .2 + (i - 1) * r * .22, -r * (.85 + p * .45 + i % 2 * .14), r * .09, r * .13, '#8ff', i);
    } else if (key === 'reggaeton1') {         // papegaai
      for (let i = 0; i < 4; i++) { g.strokeStyle = ['#ff2e93', '#ffee00', '#19e0ff', '#ff7a1a'][i]; g.lineWidth = r * .17; g.beginPath(); g.moveTo(-r * .2, -r * .5); g.quadraticCurveTo(-r * (.3 + i * .15), -r * (1 + i * .02), -r * (.1 + i * .27), -r * (1.25 - i * .13 + p * .25)); g.stroke(); }
      B(-r * .15, 0, r * .75, r * .78, '#ff3b30', 5); B(-r * .02, -r * .15, r * .34, r * .32, '#fff', 6); eye(0, -r * .18, r * .17, '#ffee00');
      g.fillStyle = '#ffb300'; g.beginPath(); g.moveTo(r * .28, -r * .42); g.quadraticCurveTo(r * 1.25, -r * .5, r * 1.05, r * .28); g.quadraticCurveTo(r * .8, -r * .02, r * .3, r * .02); g.closePath(); g.fill(); g.fillStyle = '#2a1030'; g.beginPath(); g.moveTo(r * .28, r * (.06 + op * .1)); g.quadraticCurveTo(r * .7, r * (.06 + op * .25), r * .72, r * (.28 + op * .3)); g.quadraticCurveTo(r * .4, r * (.42 + op * .25), r * .2, r * .3); g.closePath(); g.fill();
    } else if (key === 'reggaeton2') {         // praatbas: snaar met lippen
      g.strokeStyle = '#ffee00'; g.lineWidth = r * .1; for (const k of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 18; i++) g.lineTo(-r * 1.3 + i / 18 * r * 2.6, k * r * .5 * Math.sin(i / 18 * Math.PI) * (1 + p * .5) + Math.sin(i * 2 + t * 30) * r * .08 * p); g.stroke(); }
      B(0, 0, r * .85, r * (.36 + p * .3), '#ff7a1a', 2); B(0, 0, r * .6, r * (.06 + op * .36), '#2a0030', 3);
    } else if (key === 'schranz1') {           // monster
      B(0, 0, r * 1.12, r * (.78 + p * .2), '#4a1a8a', 7); eye(-r * .45, -r * .62, r * .17, '#b8ff1a'); eye(0, -r * .78, r * .22, '#b8ff1a'); eye(r * .48, -r * .58, r * .14, '#b8ff1a'); B(0, r * .16, r * .86, r * (.18 + op * .46), '#14000f', 8); B(0, r * (.3 + op * .16), r * .42, r * .16 * op + 1, '#ff2e63', 9);
      g.fillStyle = '#fffbe0'; for (let i = 0; i < 7; i++) { const q = -r * .7 + i * r * .23, h = r * (.15 + .1 * Math.abs(Math.sin(i * 2.7))); for (const k of [-1, 1]) { const yy = r * .16 + k * r * (.17 + op * .42) * Math.sqrt(1 - Math.pow(q / r / .88, 2)); g.beginPath(); g.moveTo(q - r * .09, yy); g.lineTo(q + r * .02 * (i % 3 - 1), yy - k * h); g.lineTo(q + r * .1, yy); g.closePath(); g.fill(); } }
    } else if (key === 'schranz2') {           // hyena, kop in de nek
      g.rotate(-.35 - p * .25); for (const k of [-1, 1]) B(k * r * .5, -r * .75, r * .24, r * .36, '#c8651a', k); B(0, -r * .1, r * .78, r * .72, '#ff9a3d', 4); B(0, r * .35, r * .48, r * (.36 + op * .22), '#ffd9a0', 5); eye(-r * .3, -r * .3, r * .15); eye(r * .3, -r * .3, r * .15); B(0, r * .1, r * .15, r * .1, '#12041f', 1); B(0, r * .5, r * .33, r * (.04 + op * .3), '#3a0010', 6); for (let i = 0; i < 6; i++) B(Math.sin(i * 5) * r * .6, -r * .2 + Math.cos(i * 3) * r * .4, r * .06, r * .07, '#8a3a10', i);
    } else if (key === 'drill1') {             // heliumkoor: drie ballonnen
      [[-.62, .1, '#19e0ff'], [.62, .05, '#ffee00'], [0, -.35, '#ff2e93']].forEach(([a0, b0, c], i) => { const X = a0 * r, Y = b0 * r - p * r * .25 * (i % 2 ? .6 : 1) + Math.sin(t * 2 + i * 2) * r * .05, q = r * (.5 + p * .07); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = r * .04; g.beginPath(); g.moveTo(X, Y + q); g.quadraticCurveTo(X + Math.sin(t * 3 + i) * r * .2, r * .9, 0, r * 1.2); g.stroke(); B(X, Y, q * .9, q * 1.06, c, i * 3); B(X - q * .3, Y - q * .45, q * .14, q * .2, 'rgba(255,255,255,.8)', i); B(X - q * .26, Y - q * .08, q * .09, q * .14, '#12041f', i); B(X + q * .26, Y - q * .08, q * .09, q * .14, '#12041f', i + 1); B(X, Y + q * .4, q * .2, q * (.06 + op * .28), '#5a0038', i + 2); });
    } else {                                   // boer: een pot die borrelt
      B(0, r * .2, r * .95, r * .75, '#1ec8a5', 2); B(0, -r * .3, r * .62, r * (.16 + op * .22), '#08302c', 3); eye(-r * .36, r * .25, r * .17); eye(r * .34, r * .22, r * .21); for (let i = 0; i < 5; i++) { const u = (t * (.4 + p) + i / 5) % 1; B(Math.sin(i * 4 + u * 4) * r * .4, -r * (.4 + u * 1), r * (.2 - u * .13), r * (.2 - u * .13), i % 2 ? '#d9ff3d' : '#8ffff0', i); }
    }
    g.restore();
  }
  return { chunk, warm, fit, face, first: 0, LINES, VOICE, WIE };
})();
