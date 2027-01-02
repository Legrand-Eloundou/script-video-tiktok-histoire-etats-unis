// Sous-titres et panneaux en carton suspendus (2D, au-dessus de la scène)
import { clamp, seg, back, ei, spring, env, TAU } from './engine/lib.js';
import { INK, GRAIN } from './engine/paper.js';
export function makeHud(x, CUES) {
  const signs = [
    { t0: -.01, t1: 4.3, a: 'UN MÉTRO SECRET', b: 'New York' }, { t0: 12.0, t1: 15.7, a: '1869', b: 'Broadway' }, { t0: 19.1, t1: 22.35, a: 'ALFRED BEACH', b: 'inventeur' },
    { t0: 36.5, t1: 39.5, a: '58 NUITS', b: 'à la lanterne', sober: 1 }, { t0: 43.7, t1: 46.5, a: 'FÉVRIER 1870', b: 'ouverture' },
    { t0: 67.45, t1: 73.0, a: '25 CENTS', rows: [['25 CENTS', 67.65], ['400 000 TRAJETS', 69.2], ['~ 100 MÈTRES', 71.6]] },
    { t0: 80.1, t1: 83.0, a: '1873', b: 'enfin d’accord' }, { t0: 89.85, t1: 93.0, a: '1912', b: 'le nouveau métro' }, { t0: 96.85, t1: 99.9, a: 'AUJOURD’HUI', b: 'station City Hall' }];
  const LM = { W: 1080 };
  function sign(s, t) {
    const isLoop = s.t0 < 0, k = spring(t - s.t0, isLoop ? 11 : 7, .5), out = ei(seg(t, s.t1 - .28, s.t1)); if (out >= 1) return null;
    x.font = '600 50px "Fredoka"'; const wb = s.b ? x.measureText(s.b).width : 0; let fs = 132; x.font = `${fs}px "Lilita One"`; let wa = x.measureText(s.a).width; if (wa > 720) { fs *= 720 / wa; wa = 720; }
    if (s.rows) { fs = 100; x.font = `${fs}px "Lilita One"`; wa = x.measureText('400 000 TRAJETS').width; }
    const w = Math.max(wa, wb) + 110, h = s.rows ? 188 + 116 * (back(seg(t, s.rows[1][1] - .12, s.rows[1][1] + .12), 1.6) + back(seg(t, s.rows[2][1] - .12, s.rows[2][1] + .12), 1.6)) : s.b ? fs * .98 + 118 : fs + 66, cy = (s.rows ? 120 + h / 2 : 330) - (1 - k) * 620 - out * 640, rot = Math.sin(TAU * Math.round(.45 * 96) * t / 96) * .012 + (isLoop ? 0 : Math.exp(-(t - s.t0) * 2.6) * Math.sin((t - s.t0) * 11) * .09), y0 = cy - h / 2;
    x.save(); x.translate(540, -200); x.rotate(rot); x.translate(-540, 200);
    x.strokeStyle = '#6b5a4a'; x.lineWidth = 5; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(540 + d * w * .34, -300); x.lineTo(540 + d * w * .34, y0 + 14); x.stroke(); }
    x.shadowColor = 'rgba(40,22,10,.45)'; x.shadowBlur = 26; x.shadowOffsetY = 14; const L = 540 - w / 2; x.beginPath(); x.roundRect(L, y0, w, h, 26); x.fillStyle = '#fbf5e6'; x.fill(); x.shadowColor = 'transparent';
    x.beginPath(); x.roundRect(L + 13, y0 + 13, w - 26, h - 26, 17); x.fillStyle = s.sober ? '#cfc4b0' : '#e3b95c'; x.fill(); x.save(); x.clip(); x.globalAlpha = .9; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(L, y0, w, h); x.restore(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    for (const d of [-1, 1]) { x.beginPath(); x.arc(540 + d * w * .34, y0 + 30, 9, 0, TAU); x.fillStyle = INK; x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${fs}px "Lilita One"`;
    if (s.rows) { s.rows.forEach(([tx, a], i) => { const k = seg(t, a, a + .16); if (k <= 0) return; x.save(); x.translate(540, y0 + 100 + i * 116); x.scale(1.5 - .5 * k * k, 1.5 - .5 * k * k); x.globalAlpha = Math.min(1, k * 2.5); x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = INK; x.strokeText(tx, 0, 0); x.fillStyle = '#fff6df'; x.fillText(tx, 0, 0); x.restore(); }); x.restore(); return; } const ay = y0 + 38 + fs * .52; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = INK; x.strokeText(s.a, 540, ay); x.fillStyle = s.sober ? '#fbf5e6' : '#fff6df'; x.fillText(s.a, 540, ay);
    if (s.b) { x.font = '600 50px "Fredoka"'; x.fillStyle = '#4a2f22'; x.fillText(s.b, 540, y0 + h - 58); } x.restore(); return { x0: L, y0, x1: L + w, y1: y0 + h };
  }
  const MAX = 840, FS = 62;
  function layout(text) { // coupe équilibrée en deux lignes au plus, *mot* = jaune
    const toks = []; let on = false, prev = ' '; for (const p of text.split('*')) { p.split(' ').filter(Boolean).forEach((w, i) => toks.push({ w, on, glue: i === 0 && toks.length > 0 && !/^ /.test(p) && !/ $/.test(prev) })); if (p) prev = p; on = !on; }
    x.font = `600 ${FS}px "Fredoka"`; const sp = x.measureText(' ').width, wd = a => a.reduce((s, k, i) => s + x.measureText(k.w).width + (i && !k.glue ? sp : 0), 0); if (wd(toks) <= MAX) return { lines: [toks], sp, wd };
    const ok = i => !(toks[i].glue || /^[?!:]$/.test(toks[i].w)); let best = null; const n = toks.length;
    for (let i = 1; i < n; i++) if (ok(i)) { const m = Math.max(wd(toks.slice(0, i)), wd(toks.slice(i))); if (!best || m < best.m) best = { m, c: [i] }; }
    if (best.m > MAX) { best = null; for (let i = 1; i < n; i++) for (let j = i + 1; j < n; j++) if (ok(i) && ok(j)) { const m = Math.max(wd(toks.slice(0, i)), wd(toks.slice(i, j)), wd(toks.slice(j))); if (!best || m < best.m) best = { m, c: [i, j] }; } }
    const c = [0, ...best.c, n]; return { lines: c.slice(1).map((e, i) => toks.slice(c[i], e)), sp, wd, m: best.m };
  }
  const LAY = CUES.map(c => layout(c.text)); LAY.forEach((l, i) => { if (l.m > 900) console.error('sous-titre trop large', CUES[i].text, l.m); });
  function subs(t) { const i = CUES.findIndex(c => t >= c.t0 && t < c.t1); if (i < 0) return; const c = CUES[i], L = LAY[i], k = i === 0 ? 1 : back(seg(t, c.t0, c.t0 + .16), 1.6), lh = 76; x.save(); x.translate(540, 1410); x.scale(.86 + .14 * k, .86 + .14 * k); x.font = `600 ${FS}px "Fredoka"`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const pass of [0, 1]) L.lines.forEach((ln, r) => { let px = -L.wd(ln) / 2; const y = (r - (L.lines.length - 1) / 2) * lh; ln.forEach((w, j) => { if (j && !w.glue) px += L.sp; if (!pass) { x.shadowColor = 'rgba(30,15,8,.5)'; x.shadowBlur = 14; x.shadowOffsetY = 5; x.lineWidth = 17; x.strokeStyle = '#35211a'; x.strokeText(w.w, px, y); x.shadowColor = 'transparent'; } else { x.fillStyle = w.on ? '#ffd35a' : '#fffaf0'; x.fillText(w.w, px, y); } px += x.measureText(w.w).width; }); }); x.restore(); }
  return { signs, draw(t) { x.clearRect(0, 0, 1080, 1920); for (const s of signs) if (t >= s.t0 && t < s.t1) sign(s, t); subs(t); }, texts: t => signs.filter(s => t >= s.t0 + .2 && t < s.t1 - .15).map(s => ({ id: 'panneau' + s.t0, text: s.a, x0: 150, y0: 180, x1: 930, y1: 480 })) };
}
