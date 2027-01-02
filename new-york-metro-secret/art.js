// Dessins en papier découpé (Canvas2D). Version « livre d'histoire » : adultes élancés, couleurs un peu assourdies.
import { mulberry, TAU, clamp, lerp } from './engine/lib.js';
import { cv, finishCut, sh, blob, smoothClosed, crescent, paperFill, INK, GRAIN, rr } from './engine/paper.js';
import { BW, BD } from './engine/book.js';
export const PPM = 5200;
// art en mètres → carte découpée
export function cut(wm, hm, draw, o = {}) {
  const ppm = o.ppm ?? PPM, pad = o.pad ?? 26, w = Math.ceil(wm * ppm) + pad * 2, h = Math.ceil(hm * ppm) + pad * 2;
  const a = cv(w, h), x = a.getContext('2d'); x.translate(pad, pad); draw(x, wm * ppm, hm * ppm);
  const c = finishCut(a, o.border ?? 12, { grainA: .8, paper: '#fbf5e6' });
  return { c, w: w / ppm, h: h / ppm, ax: o.ax ?? .5, ay: o.ay ?? 1 - pad / h };
}
export const line = (x, pts, lw = 5, col = INK) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineWidth = lw; x.strokeStyle = col; x.lineCap = x.lineJoin = 'round'; x.stroke(); };
export const box = (x, a, b, w, h, f, lw = 5) => { x.beginPath(); x.rect(a, b, w, h); sh(x, f, lw); };
export const txt = (x, s, a, b, size, col, font = 'Lilita One', stroke) => { x.font = `${size}px "${font}"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (stroke) { x.lineWidth = stroke[0]; x.strokeStyle = stroke[1]; x.strokeText(s, a, b); } x.fillStyle = col; x.fillText(s, a, b); };
export const fitTxt = (x, s, a, b, size, maxW, col, font) => { x.font = `${size}px "${font || 'Lilita One'}"`; const m = x.measureText(s).width; txt(x, s, a, b, m > maxW ? size * maxW / m : size, col, font); };

// ---------- personnages : dessin 400×900, pieds à y=880, tête ≈ 1/5,5 ----------
export const PW = 460, PH = 960;
function limb(x, px, py, ang, len, w, col, end) { x.save(); x.translate(px, py); x.rotate(ang); rr(x, -w / 2, -w / 4, w, len, w / 2.2); sh(x, col, 6); if (end) end(x, len); x.restore(); }
export function person(x, o = {}, p = {}) {
  const { coat = '#4a6572', shade = '#38505b', pants = '#54463b', skin = '#efc9a0', hair = '#4b3426', hat = 'cap', hatCol = '#5a4636', beard = 0, dress = 0, apron = 0, vest = 0 } = o;
  const { walk = 0, stride = 0, aL = .15, aR = .15, eyes = 'open', mouth = 'smile', look = 0, lean = 0, hold } = p;
  x.save(); x.translate(230, 900); x.rotate(lean); x.translate(-230, -900);
  const s = Math.sin(walk) * stride, hand = (k, l) => { k.beginPath(); k.arc(0, l - 6, 19, 0, TAU); sh(k, skin, 5); };
  if (!dress) {
    const foot = (k, l) => { k.beginPath(); k.ellipse(12, l - 4, 36, 17, 0, 0, TAU); sh(k, '#33261f', 5); };
    limb(x, 203, 590, s * .42, 292, 54, pants, foot); limb(x, 257, 590, -s * .42, 292, 54, pants, foot);
  }
  limb(x, 306, 372, -aR, 215, 46, shade, hand);
  if (dress) { x.beginPath(); x.moveTo(178, 520); x.bezierCurveTo(130, 640, 70 + s * 14, 800, 60, 890); x.quadraticCurveTo(230, 925, 400, 890); x.bezierCurveTo(390 + s * 14, 800, 330, 640, 282, 520); x.closePath(); sh(x, coat, 8);
    line(x, [[190, 640], [150, 880]], 5, shade); line(x, [[235, 640], [232, 895]], 5, shade); line(x, [[275, 640], [315, 880]], 5, shade); }
  const body = () => { x.beginPath(); x.moveTo(168, 352); x.quadraticCurveTo(230, 318, 292, 352); x.lineTo(dress ? 278 : 300, dress ? 540 : 655); x.quadraticCurveTo(230, dress ? 552 : 672, dress ? 182 : 160, dress ? 540 : 655); x.closePath(); };
  crescent(x, body, shade, -22, 0, coat); body(); sh(x, null, 8);
  if (!dress) { line(x, [[230, 420], [230, 650]], 4, INK); for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(244, 455 + i * 62, 6, 0, TAU); x.fillStyle = '#e4c06a'; x.fill(); }
    x.beginPath(); x.moveTo(200, 338); x.lineTo(230, 420); x.lineTo(260, 338); x.closePath(); sh(x, '#f6efdd', 5); x.beginPath(); x.moveTo(230, 362); x.lineTo(206, 350); x.lineTo(206, 378); x.closePath(); x.moveTo(230, 362); x.lineTo(254, 350); x.lineTo(254, 378); x.closePath(); x.fillStyle = vest || '#a8433a'; x.fill(); }
  if (apron) { x.beginPath(); x.roundRect(178, 440, 104, 300, 16); sh(x, '#f3ead2', 5); }
  // tête
  x.save(); x.translate(look * 6, 0);
  if (dress) { blob(x, 230, 215, 92, 98, .03, 3); sh(x, hair, 7); }
  rr(x, 212, 285, 36, 60, 12); sh(x, skin, 5);
  const face = () => { x.beginPath(); x.ellipse(230, 222, 72, 86, 0, 0, TAU); }; crescent(x, face, '#dcae82', -12, -4, skin); face(); sh(x, null, 7);
  if (beard) { x.beginPath(); x.moveTo(159, 222); x.bezierCurveTo(158, 345, 302, 345, 301, 222); x.bezierCurveTo(280, 262, 180, 262, 159, 222); x.closePath(); sh(x, hair, 6); }
  const ex = look * 12;
  if (eyes === 'happy') for (const e of [203, 257]) { x.beginPath(); x.moveTo(e - 13 + ex, 212); x.quadraticCurveTo(e + ex, 192, e + 13 + ex, 212); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(); }
  else for (const e of [203, 257]) { x.beginPath(); x.ellipse(e + ex, 208, eyes === 'wide' ? 11 : 8, eyes === 'wide' ? 15 : 11, 0, 0, TAU); x.fillStyle = INK; x.fill(); }
  if (eyes === 'worried' || eyes === 'wide') { line(x, [[186 + ex, 182], [214 + ex, 170]], 6); line(x, [[274 + ex, 182], [246 + ex, 170]], 6); } else { line(x, [[188 + ex, 180], [214 + ex, 178]], 6, hair); line(x, [[272 + ex, 180], [246 + ex, 178]], 6, hair); }
  line(x, [[230 + ex, 215], [240 + ex, 238], [228 + ex, 240]], 5, '#a8744c');
  if (beard) line(x, [[212 + ex, 262], [230 + ex, 268], [248 + ex, 262]], 6, '#8c4a3c');
  else if (mouth === 'open') { x.beginPath(); x.ellipse(230 + ex, 268, 15, 13, 0, 0, TAU); sh(x, '#8c3a34', 4); }
  else if (mouth === 'flat') line(x, [[214 + ex, 270], [246 + ex, 266]], 6);
  else { x.beginPath(); x.moveTo(208 + ex, 260); x.quadraticCurveTo(230 + ex, 284, 252 + ex, 260); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); }
  if (o.stache) { x.beginPath(); x.moveTo(230 + ex, 246); x.bezierCurveTo(210 + ex, 236, 190 + ex, 262, 182 + ex, 250); x.bezierCurveTo(192 + ex, 276, 220 + ex, 268, 230 + ex, 258); x.bezierCurveTo(240 + ex, 268, 268 + ex, 276, 278 + ex, 250); x.bezierCurveTo(270 + ex, 262, 250 + ex, 236, 230 + ex, 246); sh(x, hair, 3); }
  if (hat === 'top') { rr(x, 172, 22, 116, 122, 10); sh(x, hatCol, 7); x.fillStyle = '#a8433a'; x.fillRect(176, 112, 108, 20); rr(x, 136, 134, 188, 24, 12); sh(x, hatCol, 7); }
  else if (hat === 'bowler') { x.beginPath(); x.moveTo(164, 146); x.bezierCurveTo(164, 60, 296, 60, 296, 146); x.closePath(); sh(x, hatCol, 7); rr(x, 138, 138, 184, 20, 10); sh(x, hatCol, 6); }
  else if (hat === 'cap') { x.beginPath(); x.moveTo(154, 166); x.bezierCurveTo(140, 92, 320, 92, 306, 166); x.closePath(); sh(x, hatCol, 7); x.beginPath(); x.ellipse(262, 166, 72, 13, 0, 0, TAU); sh(x, hatCol, 6); }
  else if (hat === 'bonnet') { x.beginPath(); x.moveTo(140, 236); x.bezierCurveTo(112, 80, 348, 80, 320, 236); x.bezierCurveTo(302, 140, 158, 140, 140, 236); x.closePath(); sh(x, hatCol, 7); }
  x.restore();
  limb(x, 154, 372, aL, 215, 46, coat, (k, l) => { hand(k, l); if (hold === 'basket') { k.save(); k.translate(0, l + 8); k.rotate(-aL); k.beginPath(); k.arc(0, 26, 38, Math.PI, 0); k.lineWidth = 7; k.strokeStyle = '#8a5f34'; k.stroke(); rr(k, -48, 26, 96, 58, 14); sh(k, '#c99355', 6); k.beginPath(); k.arc(-16, 24, 17, 0, TAU); sh(k, '#c4493c', 4); k.beginPath(); k.arc(18, 24, 17, 0, TAU); sh(k, '#7a9a4c', 4); k.restore(); }
    if (hold === 'case') { k.save(); k.translate(0, l + 6); k.rotate(-aL); rr(k, -62, 14, 124, 84, 10); sh(k, '#9c5f36', 7); k.fillStyle = '#e4c06a'; k.fillRect(-8, 8, 16, 18); k.restore(); }
    const grip = (fn, r = 0) => { k.save(); k.translate(0, l - 6); k.rotate(r - aL); fn(k); k.restore(); };
    if (hold === 'pick') { k.save(); k.translate(0, l - 6); k.rotate(Math.PI - .95); rr(k, -9, -250, 18, 330, 8); sh(k, '#a9774a', 6); k.beginPath(); k.moveTo(-120, -205); k.quadraticCurveTo(0, -285, 120, -205); k.quadraticCurveTo(0, -240, -120, -205); k.closePath(); sh(k, '#8d999e', 6); k.restore(); }
    if (hold === 'lantern') grip(k => { line(k, [[0, 0], [0, 26]], 6); rr(k, -30, 26, 60, 78, 12); sh(k, '#ffe08a', 7); rr(k, -36, 20, 72, 16, 6); sh(k, '#4d4742', 5); rr(k, -36, 98, 72, 14, 6); sh(k, '#4d4742', 5); });
    if (hold === 'sack') grip(k => { blob(k, 0, 70, 62, 76, .06, 4); sh(k, '#b9a27c', 7); line(k, [[-24, 8], [24, 8]], 12, '#7a5230'); });
    if (hold === 'plan') { k.save(); k.translate(0, l); k.rotate(-aL); rr(k, -120, -34, 190, 46, 20); sh(k, '#e8efe9', 6); k.restore(); } });
  x.restore();
}
export const LOOKS = {
  ouvrier: [{ coat: '#a8503f', shade: '#8a3d30', pants: '#4f5a63', hat: 'cap', hatCol: '#5a4636', stache: 1 }, { coat: '#6d8a5c', shade: '#557046', pants: '#5b4a3c', hat: 'cap', hatCol: '#3f4a52', skin: '#c98f62', hair: '#2e211b' }, { coat: '#d0a24a', shade: '#b18535', pants: '#4b433c', hat: 'cap', hatCol: '#7a4a36', beard: 1, hair: '#8a4a2c' }, { coat: '#4f7387', shade: '#3b5a6c', pants: '#64503c', hat: 'cap', hatCol: '#5a4636', skin: '#8f5f41', hair: '#241a16' }],
  dame: { dress: 1, coat: '#8a5a7c', shade: '#6f4463', hat: 'bonnet', hatCol: '#d9b45e', hair: '#6a3f27' }, dame2: { dress: 1, coat: '#4f8076', shade: '#3b655d', hat: 'bonnet', hatCol: '#c96a55', hair: '#2f221c', skin: '#b87e55' },
  monsieur: { coat: '#3f4a5e', shade: '#2f384a', pants: '#6a5c4c', hat: 'top', hatCol: '#2f2a2b', stache: 1 }, bourgeois: { coat: '#7a5638', shade: '#5f4129', pants: '#3e3a3c', hat: 'bowler', hatCol: '#443329' },
  marchand: { coat: '#c9bfa8', shade: '#aca28b', apron: 1, hat: 'none', hair: '#6a3f27', stache: 1 },
  chesbrough: { coat: '#4a5260', shade: '#373e4b', pants: '#57504a', hat: 'none', hair: '#75685c', beard: 1, vest: '#355c7d' },
  beach: { coat: '#3d6468', shade: '#2c4c50', pants: '#5b4a3c', hat: 'none', hair: '#4b3426', stache: 1, vest: '#c9953c' }, notable: { coat: '#5a4636', shade: '#443329', pants: '#3e3a3c', hat: 'bowler', hatCol: '#2f2a2b', beard: 1, hair: '#8d8073' },
  pullman: { coat: '#2f3444', shade: '#232735', pants: '#4a4340', hat: 'top', hatCol: '#26222a', hair: '#7a5638', beard: 1, vest: '#a8433a' },
};
const FIG = new Map();   // mêmes personnage, pose et taille : un seul dessin
export function figure(look, pose, H) { const key = JSON.stringify([look, pose, H]); if (FIG.has(key)) return FIG.get(key);
  const wide = pose.hold === 'pick' || pose.hold === 'lantern', w = wide ? 1000 : 860, ox = wide ? 270 : 200, q = H < .075 ? .5 : 1, a = cv(w * q, PH * q), x = a.getContext('2d'); x.scale(q, q); x.translate(ox, 0); person(x, look, pose);
  const c = finishCut(a, 11 * q, { grainA: .8, paper: '#fbf5e6' }), k = H / 880, r = { c, w: w * k, h: PH * k, ax: (ox + 230) / w, ay: 903 / PH }; FIG.set(key, r); return r; }

// ---------- façades ----------
export function facade(w, h, o) {
  const { wall, shade, trim = '#f0e2c2', floors = 3, cols = 3, name = '', aw = '#a8433a', seed = 1, ppl = 0, brick = 1 } = o;
  return cut(w, h, (x, W, H) => {
    const R = mulberry(seed), sH = H * .27, cH = H * .075;
    x.fillStyle = wall; box(x, 0, cH, W, H - cH, wall, 9);
    x.fillStyle = shade; x.fillRect(W - W * .06, cH + 5, W * .06 - 5, H - cH - 10);
    if (brick) { x.globalAlpha = .35; for (let i = 0; i < W * H / 5200; i++) { x.fillStyle = shade; x.fillRect(12 + Math.round(R() * (W - 60) / 30) * 30, cH + 12 + Math.round(R() * (H - cH - sH - 30) / 15) * 15, 24, 9); } x.globalAlpha = 1; }
    // corniche
    box(x, -10, 0, W + 20, cH, trim, 7); for (let i = 0; i < W / 26; i++) { x.fillStyle = 'rgba(80,50,30,.35)'; x.fillRect(i * 26, cH * .55, 12, cH * .38); }
    const fh = (H - cH - sH) / floors, cw = W / cols;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const ww = cw * .5, wh = fh * .62, px = c * cw + (cw - ww) / 2, py = cH + f * fh + fh * .2;
      x.beginPath(); x.moveTo(px - 7, py + wh); x.lineTo(px - 7, py + 8); x.quadraticCurveTo(px + ww / 2, py - 24, px + ww + 7, py + 8); x.lineTo(px + ww + 7, py + wh); x.closePath(); sh(x, trim, 5);
      const lit = R() < .55; box(x, px + 2, py + 12, ww - 4, wh - 14, lit ? '#f7d98c' : '#7fa0a6', 4);
      if (ppl && R() < ppl) { x.save(); x.beginPath(); x.rect(px + 4, py + 14, ww - 8, wh - 18); x.clip(); const k = ww / 235; x.translate(px + ww / 2 - 230 * k, py + wh * .62 - 222 * k); x.scale(k, k); const L = [LOOKS.dame, LOOKS.monsieur, LOOKS.dame2, LOOKS.bourgeois, LOOKS.marchand][Math.floor(R() * 5)]; person(x, L, { eyes: 'happy', aL: R() < .6 ? 2.5 : .2 }); x.restore(); }
      else { line(x, [[px + ww / 2, py + 14], [px + ww / 2, py + wh - 4]], 4, trim); line(x, [[px + 4, py + wh * .55], [px + ww - 4, py + wh * .55]], 4, trim); }
      box(x, px - 12, py + wh, ww + 24, 10, trim, 4);
    }
    // boutique
    const y = H - sH; box(x, 0, y, W, 34, trim, 5); if (name) fitTxt(x, name, W / 2, y + 18, 30, W * .86, '#4a2f22');
    box(x, W * .07, y + 48, W * .5, sH - 66, '#fbe6ae', 6); box(x, W * .65, y + 48, W * .27, sH - 52, '#5b3b2a', 6); x.beginPath(); x.rect(W * .69, y + 60, W * .19, sH * .4); sh(x, '#f7d98c', 4);
    x.fillStyle = 'rgba(120,70,40,.75)'; const g = o.goods ?? seed % 3; for (let i = 0; i < 4; i++) { const gx = W * (.13 + i * .125), gy = H - 26; if (g === 0) { x.beginPath(); x.arc(gx, gy - 18, 17, 0, TAU); sh(x, ['#c4493c', '#d9a13c', '#7a9a4c', '#c4493c'][i], 4); } else if (g === 1) { rr(x, gx - 15, gy - 58, 30, 56, 9); sh(x, ['#4f8076', '#8a5a7c', '#c9764c', '#4f7387'][i], 4); } else { box(x, gx - 16, gy - 30 - i % 2 * 16, 32, 28 + i % 2 * 16, ['#a8503f', '#d0a24a', '#6d8a5c', '#4f7387'][i], 4); } }
    // store rayé
    const n = 8, a = W * .02, b = W * .62; for (let i = 0; i < n; i++) { x.beginPath(); const s = a + (b - a) * i / n, e = a + (b - a) * (i + 1) / n; x.moveTo(s + 6, y + 38); x.lineTo(e + 4, y + 38); x.lineTo(e, y + 74); x.quadraticCurveTo((s + e) / 2, y + 92, s, y + 74); x.closePath(); sh(x, i % 2 ? '#f6ecd2' : aw, 4); }
  }, { pad: 22, border: 9 });
}
export function hotel(w, h) {
  return cut(w, h, (x, W, H) => {
    const cH = H * .09; box(x, 0, cH, W, H - cH, '#cf9a94', 9); x.fillStyle = '#b57f7d'; x.fillRect(W * .96, cH, W * .035, H - cH - 5);
    box(x, -14, cH * .35, W + 28, cH * .65, '#f3e6cc', 8); box(x, W * .28, 0, W * .44, cH * .98, '#f3e6cc', 8); fitTxt(x, 'TREMONT HOUSE', W / 2, cH * .52, 62, W * .4, '#7a3f4e');
    const R = mulberry(5), fl = 5, co = 7, sH = H * .24, fh = (H - cH - sH) / fl, cw = W / co, who = [LOOKS.dame, LOOKS.monsieur, LOOKS.dame2, LOOKS.bourgeois];
    for (let f = 0; f < fl; f++) for (let c = 0; c < co; c++) { const ww = cw * .52, wh = fh * .66, px = c * cw + (cw - ww) / 2, py = cH + f * fh + fh * .2;
      rr(x, px - 6, py - 6, ww + 12, wh + 8, [16, 16, 0, 0]); sh(x, '#f3e6cc', 4); const lit = R() < .6; box(x, px + 2, py + 4, ww - 4, wh - 6, lit ? '#f9dc94' : '#83939e', 4);
      if (R() < .36) { x.save(); x.beginPath(); x.rect(px + 4, py + 6, ww - 8, wh - 10); x.clip(); const k = ww / 250; x.translate(px + ww / 2 - 230 * k, py + wh * .62 - 222 * k); x.scale(k, k); person(x, who[Math.floor(R() * 4)], { eyes: 'happy', aL: R() < .5 ? 2.5 : .2 }); x.restore(); }
      else { x.beginPath(); x.moveTo(px + 4, py + 6); x.quadraticCurveTo(px + ww * .35, py + wh * .4, px + 4, py + wh * .8); x.closePath(); x.fillStyle = '#a4566a'; x.fill(); x.beginPath(); x.moveTo(px + ww - 4, py + 6); x.quadraticCurveTo(px + ww * .65, py + wh * .4, px + ww - 4, py + wh * .8); x.closePath(); x.fill(); } }
    const y = H - sH; box(x, 0, y, W, 22, '#f3e6cc', 5); for (const k of [.08, .24, .76, .92]) { rr(x, W * k - 44, y + 52, 88, sH - 56, [44, 44, 0, 0]); sh(x, '#f9dc94', 6); line(x, [[W * k, y + 54], [W * k, H - 6]], 4, '#f3e6cc'); }
    box(x, W * .36, y + 22, W * .28, sH - 22, '#8f5560', 6); for (const k of [.375, .605]) box(x, W * k, y + 34, W * .03, sH - 36, '#f6ecd6', 5);
    rr(x, W * .425, y + 60, W * .15, sH - 60, [70, 70, 0, 0]); sh(x, '#4d2b2b', 7); rr(x, W * .44, y + 84, W * .055, sH * .5, 10); sh(x, '#f9dc94', 4); rr(x, W * .505, y + 84, W * .055, sH * .5, 10); sh(x, '#f9dc94', 4);
  }, { pad: 24, border: 10 });
}
export const stairs = (w, h, n) => cut(w, h, (x, W, H) => { // n marches, vues de face-côté
  x.beginPath(); x.moveTo(0, H); for (let i = 0; i < n; i++) { x.lineTo(W * .62 * i / n, H - H * (i + 1) / n); x.lineTo(W * .62 * (i + 1) / n, H - H * (i + 1) / n); } x.lineTo(W, 0); x.lineTo(W, H); x.closePath(); sh(x, '#e8d9ba', 9);
  for (let i = 0; i < n; i++) line(x, [[W * .62 * i / n + 6, H - H * (i + 1) / n + 12], [W * .62 * (i + 1) / n, H - H * (i + 1) / n + 12]], 7, '#c2ab84');
  line(x, [[W * .05, H * .82 - 60], [W * .62, -10], [W, -10]], 9, '#8a5f34'); for (let i = 0; i <= 3; i++) { const k = i / 3; line(x, [[W * (.05 + .57 * k), lerp(H * .82 - 60, -10, k)], [W * (.05 + .57 * k), lerp(H * .9, 6, k)]], 6, '#8a5f34'); }
}, { pad: 80, border: 9 });
export const house = (w, h, wall, shade, roof, seed = 1) => cut(w, h, (x, W, H) => {
  box(x, W * .06, H * .4, W * .88, H * .6, wall, 8); x.save(); x.beginPath(); x.rect(W * .06 + 5, H * .4, W * .88 - 10, H * .6 - 5); x.clip(); for (let y = H * .44; y < H; y += 22) line(x, [[0, y], [W, y]], 3, shade); x.fillStyle = shade; x.globalAlpha = .7; x.fillRect(W * .86, 0, W, H); x.restore();
  if (seed % 2) { box(x, W * .7, H * .06, W * .1, H * .24, '#9a5a48', 6); }
  x.beginPath(); x.moveTo(0, H * .43); x.lineTo(W * .5, H * .03); x.lineTo(W, H * .43); x.closePath(); sh(x, roof, 9); x.beginPath(); x.arc(W * .5, H * .29, W * .055, 0, TAU); sh(x, '#f7d98c', 5);
  box(x, W * .4, H * .66, W * .19, H * .34, '#6a4230', 6); for (const k of [.14, .69]) { box(x, W * k, H * .55, W * .17, H * .2, '#f7d98c', 6); line(x, [[W * (k + .085), H * .55], [W * (k + .085), H * .75]], 4); line(x, [[W * k, H * .65], [W * (k + .17), H * .65]], 4); }
}, { pad: 20, border: 9 });

// ---------- vérin, fondations, chantier ----------
export const jackBase = (w, h) => cut(w, h, (x, W, H) => { x.beginPath(); x.moveTo(W * .3, 0); x.lineTo(W * .7, 0); x.lineTo(W * .82, H * .72); x.lineTo(W, H * .78); x.lineTo(W, H); x.lineTo(0, H); x.lineTo(0, H * .78); x.lineTo(W * .18, H * .72); x.closePath(); sh(x, '#5e6a72', 8); x.beginPath(); x.moveTo(W * .34, 8); x.lineTo(W * .45, 8); x.lineTo(W * .4, H * .7); x.lineTo(W * .26, H * .7); x.closePath(); x.fillStyle = '#7f8c93'; x.fill(); rr(x, W * .2, -2, W * .6, H * .16, 8); sh(x, '#444e55', 7); }, { pad: 20, border: 9 });
export const jackHead = (w, h) => cut(w, h, (x, W, H) => { rr(x, 0, 0, W, H * .42, 8); sh(x, '#444e55', 7); rr(x, W * .22, H * .42, W * .56, H * .58, 10); sh(x, '#7f8c93', 7); x.beginPath(); x.arc(W * .5, H * .7, H * .13, 0, TAU); x.fillStyle = INK; x.fill(); }, { pad: 20, border: 8 });
export const bar = (w, h, col = '#8a5f34') => cut(w, h, (x, W, H) => { rr(x, 0, 0, W, H, H / 2); sh(x, col, 6); line(x, [[H, H * .35], [W - H, H * .35]], 3, 'rgba(255,240,200,.5)'); }, { pad: 16, border: 7 });
export function screwTex() { const c = cv(128, 128), x = c.getContext('2d'); x.fillStyle = '#c3c7c4'; x.fillRect(0, 0, 128, 128); for (let k = -1; k < 5; k++) { x.beginPath(); x.moveTo(0, k * 32 + 18); x.lineTo(128, k * 32 - 14); x.lineWidth = 12; x.strokeStyle = '#6a7276'; x.stroke(); x.beginPath(); x.moveTo(0, k * 32 + 9); x.lineTo(128, k * 32 - 23); x.lineWidth = 4; x.strokeStyle = '#eef0ea'; x.stroke(); } const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(58,42,36,.85)'); g.addColorStop(.12, 'rgba(58,42,36,0)'); g.addColorStop(.7, 'rgba(58,42,36,0)'); g.addColorStop(1, 'rgba(58,42,36,.85)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; }
export const beam = (w, h) => cut(w, h, (x, W, H) => { box(x, 0, 0, W, H, '#a9774a', 7); const R = mulberry(4); for (let i = 0; i < W / 40; i++) { const a = R() * W, b = R() * H; line(x, [[a, b], [a + 50 + R() * 90, b]], 3, 'rgba(90,55,30,.45)'); } for (let i = 60; i < W; i += 260) { x.beginPath(); x.arc(i, H / 2, 7, 0, TAU); x.fillStyle = INK; x.fill(); } }, { pad: 16, border: 8 });
export const brickRow = (w, h) => cut(w, h, (x, W, H) => { box(x, 0, 0, W, H, '#b06a52', 7); const bh = 22, bw = 56; for (let r = 0; r * bh < H; r++) { line(x, [[0, r * bh], [W, r * bh]], 3, '#e0b89c'); for (let c = 0; c * bw < W + bw; c++) line(x, [[c * bw + (r % 2) * bw / 2, r * bh], [c * bw + (r % 2) * bw / 2, Math.min(H, (r + 1) * bh)]], 3, '#e0b89c'); } }, { pad: 16, border: 8 });
export const strip = (w, h, col, dark, seed, amp = 10) => cut(w, h, (x, W, H) => { const R = mulberry(seed), pts = []; for (let i = 0; i <= 40; i++) pts.push([W * i / 40, 14 + Math.sin(i * .9 + seed) * amp + R() * amp]); const path = () => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); }; path(); sh(x, col, 8); for (let i = 0; i < W * H / 9000; i++) { x.beginPath(); x.ellipse(R() * W, H * .3 + R() * H * .65, 10 + R() * 16, 4 + R() * 5, 0, 0, TAU); x.fillStyle = dark; x.fill(); } }, { pad: 18, border: 9 });
export const pipe = (w, h) => cut(w, h, (x, W, H) => { rr(x, 0, 0, W, H, H * .2); sh(x, '#a85f48', 8); x.fillStyle = '#c67f62'; x.fillRect(12, H * .16, W - 24, H * .16); x.fillStyle = '#83452f'; x.fillRect(12, H * .8, W - 24, H * .1); for (let i = 1; i < 7; i++) { rr(x, W * i / 7 - 14, -6, 28, H + 12, 8); sh(x, '#8f4d38', 6); } }, { pad: 24, border: 9 });
export const shovel = h => cut(h * .3, h, (x, W, H) => { rr(x, W * .42, 0, W * .16, H * .66, 10); sh(x, '#a9774a', 7); rr(x, W * .2, -4, W * .6, 34, 16); sh(x, '#a9774a', 7); x.beginPath(); x.moveTo(W * .1, H * .62); x.lineTo(W * .9, H * .62); x.lineTo(W * .86, H * .84); x.quadraticCurveTo(W * .5, H * 1.05, W * .14, H * .84); x.closePath(); sh(x, '#8d999e', 8); }, { pad: 20, border: 10 });
export const splash = (w, h) => cut(w, h, (x, W, H) => { x.beginPath(); x.moveTo(0, H); x.quadraticCurveTo(W * .1, H * .5, W * .04, H * .3); x.quadraticCurveTo(W * .25, H * .5, W * .3, H * .1); x.quadraticCurveTo(W * .42, H * .5, W * .5, 0); x.quadraticCurveTo(W * .58, H * .5, W * .7, H * .12); x.quadraticCurveTo(W * .76, H * .5, W * .96, H * .32); x.quadraticCurveTo(W * .9, H * .6, W, H); x.closePath(); sh(x, '#79aebb', 8); x.beginPath(); x.ellipse(W * .5, H * .7, W * .2, H * .14, 0, 0, TAU); x.fillStyle = '#b5d6da'; x.fill(); }, { pad: 20, border: 10 });
export const tag = (s, h, o = {}) => { const k = cv(8, 8).getContext('2d'); const font = o.font || 'Lilita One'; k.font = `${h * PPM * .6}px "${font}"`; const w = k.measureText(s).width / PPM + h * .7; return cut(w, h, (x, W, H) => { rr(x, 0, 0, W, H, 14); sh(x, o.bg || '#f3dfa6', 7); txt(x, s, W / 2, H * .53, H * .6, o.col || '#5a3527', font); }, { pad: 20, border: 10, ay: o.ay }); };
export const silhouette = (seed) => { const d = seed % 3; const a = cv(120, 250), x = a.getContext('2d'); x.scale(.26, .26); x.fillStyle = '#6d6257'; person(x, d === 0 ? { ...LOOKS.dame, coat: '#7d7166', shade: '#6a5f55', hatCol: '#8d8073', skin: '#c9bba6', hair: '#5a5048' } : { coat: d === 1 ? '#6f6a66' : '#857767', shade: '#5d5854', pants: '#57504a', hat: d === 1 ? 'cap' : 'bowler', hatCol: '#4d4742', skin: '#c9bba6', hair: '#5a5048' }, { eyes: 'open', mouth: 'flat' }); const c = finishCut(a, 5, { grainA: .7, paper: '#f3ead6' }); return { c, w: 120 / 8800, h: 250 / 8800, ax: .5, ay: .945 }; };
export const cart = (w, h) => cut(w, h, (x, W, H) => { rr(x, W * .02, H * .3, W * .7, H * .3, 8); sh(x, '#a9774a', 8); line(x, [[W * .02, H * .45], [W * .7, H * .45]], 5, '#7a5230'); line(x, [[W * .7, H * .5], [W, H * .62]], 14, '#7a5230'); for (const [a, c] of [[.12, '#c9bfa8'], [.3, '#b9a888'], [.47, '#c9bfa8']]) { rr(x, W * a, H * .06, W * .17, H * .27, 16); sh(x, c, 6); } for (const k of [.2, .55]) { x.beginPath(); x.arc(W * k, H * .72, H * .26, 0, TAU); x.lineWidth = 20; x.strokeStyle = INK; x.stroke(); x.lineWidth = 9; x.strokeStyle = '#8a5f34'; x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .3; line(x, [[W * k - Math.cos(a) * H * .25, H * .72 - Math.sin(a) * H * .25], [W * k + Math.cos(a) * H * .25, H * .72 + Math.sin(a) * H * .25]], 7, '#8a5f34'); } } }, { pad: 20, border: 9 });
export const wheel = (d, spokes = 6, col = '#8a5f34') => cut(d, d, (x, W) => { const r = W / 2; x.beginPath(); x.arc(r, r, r - 6, 0, TAU); sh(x, col, 8); for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; line(x, [[r, r], [r + Math.cos(a) * r * .75, r + Math.sin(a) * r * .75]], 6, INK); } x.beginPath(); x.arc(r, r, r * .22, 0, TAU); sh(x, '#e4c06a', 5); }, { pad: 14, border: 7, ax: .5, ay: .5 });
export const log = d => cut(d, d, (x, W) => { const r = W / 2; x.beginPath(); x.arc(r, r, r - 5, 0, TAU); sh(x, '#d9a969', 8); for (const k of [.72, .46, .2]) { x.beginPath(); x.arc(r + 4, r - 3, r * k, .3, TAU * .93); x.lineWidth = 4; x.strokeStyle = '#8a5f34'; x.stroke(); } }, { pad: 14, border: 7, ax: .5, ay: .5 });
export const engine = (w, h) => cut(w, h, (x, W, H) => { rr(x, W * .28, H * .36, W * .62, H * .34, 40); sh(x, '#3f5a55', 9); for (const k of [.45, .62, .78]) x.fillStyle = '#d0a24a', x.fillRect(W * k, H * .37, 14, H * .32); box(x, W * .02, H * .14, W * .3, H * .56, '#a8433a', 9); box(x, W * .08, H * .22, W * .17, H * .2, '#f9dc94', 6); rr(x, -6, H * .08, W * .38, H * .09, 10); sh(x, '#5b2f2a', 7); x.beginPath(); x.moveTo(W * .74, H * .37); x.lineTo(W * .71, H * .12); x.lineTo(W * .68, 0); x.lineTo(W * .88, 0); x.lineTo(W * .85, H * .12); x.lineTo(W * .82, H * .37); x.closePath(); sh(x, '#4d4742', 8); rr(x, W * .5, H * .25, W * .09, H * .13, 14); sh(x, '#d0a24a', 6); box(x, 0, H * .68, W * .94, H * .08, '#5b2f2a', 7); x.beginPath(); x.moveTo(W * .9, H * .7); x.lineTo(W, H * .95); x.lineTo(W * .84, H * .95); x.closePath(); sh(x, '#d0a24a', 7); x.beginPath(); x.arc(W * .9, H * .53, 26, 0, TAU); sh(x, '#f9dc94', 6); }, { pad: 22, border: 10 });
export const car = (w, h, i) => cut(w, h, (x, W, H) => { box(x, 0, H * .14, W, H * .64, '#2f5d55', 9); rr(x, -4, 0, W + 8, H * .17, 14); sh(x, '#8a4a3c', 8); x.fillStyle = '#d0a24a'; x.fillRect(6, H * .6, W - 12, 12); for (const k of [.12, .56]) { rr(x, W * k, H * .24, W * .32, H * .28, 12); sh(x, '#f9dc94', 7); x.beginPath(); x.ellipse(W * (k + .1), H * .47, W * .055, H * .05, 0, 0, TAU); sh(x, '#efc9a0', 4); rr(x, W * (k + .02), H * .47, W * .29, H * .055, 6); sh(x, i % 2 ? '#a4566a' : '#4f7387', 4); } if (i === 1) { rr(x, W * .12, H * .63, W * .76, H * .12, 8); sh(x, '#f3dfa6', 5); fitTxt(x, 'PULLMAN', W / 2, H * .692, 46, W * .66, '#5a3527'); } }, { pad: 20, border: 9 });
export const puff = (d, s) => cut(d, d * .7, (x, W, H) => { blob(x, W * .5, H * .55, W * .46, H * .42, .16, s, 28); sh(x, '#f3ead6', 6); }, { pad: 16, border: 7 });
export const cloud = (w, s) => cut(w, w * .42, (x, W, H) => { x.beginPath(); x.moveTo(W * .08, H * .92); x.bezierCurveTo(-W * .04, H * .6, W * .1, H * .42, W * .22, H * .5); x.bezierCurveTo(W * .24, H * .02, W * .58, -H * .02, W * .62, H * .36); x.bezierCurveTo(W * .8, H * .16, W * .96, H * .4, W * .88, H * .58); x.bezierCurveTo(W * 1.03, H * .68, W, H * .92, W * .9, H * .92); x.closePath(); sh(x, '#f6efdd', 6); }, { pad: 18, border: 9 });
export const easel = (w, h) => cut(w, h, (x, W, H) => { line(x, [[W * .2, H], [W * .4, 0]], 18, '#7a5230'); line(x, [[W * .8, H], [W * .6, 0]], 18, '#7a5230'); box(x, 0, H * .08, W, H * .56, '#3f6a86', 9); x.strokeStyle = '#e8efe9'; x.lineWidth = 5; const f = (y, a) => { x.beginPath(); x.moveTo(W * .1, H * y); x.lineTo(W * .9, H * y); x.setLineDash(a); x.stroke(); x.setLineDash([]); }; f(.56, []); f(.46, [18, 12]); f(.38, []); x.beginPath(); x.arc(W * .3, H * .51, 20, 0, TAU); x.arc(W * .7, H * .51, 20, 0, TAU); x.stroke(); x.strokeRect(W * .36, H * .18, W * .28, H * .2); line(x, [[W * .82, H * .36], [W * .82, H * .16], [W * .78, H * .2]], 5, '#f3c75a'); line(x, [[W * .82, H * .16], [W * .86, H * .2]], 5, '#f3c75a'); }, { pad: 20, border: 10 });
export const ruler = (w, h) => cut(w, h, (x, W, H) => { rr(x, 0, 0, W, H, 12); sh(x, '#f3dfa6', 8); for (let i = 0; i <= 30; i++) { const y = H * .97 - i * H * .94 / 30, l = i % 5 ? .3 : .52; line(x, [[W, y], [W * (1 - l), y]], i % 5 ? 4 : 7); } }, { pad: 20, border: 10 });
export const pointer = (w, h) => cut(w, h, (x, W, H) => { x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W * .35, 0); x.lineTo(W, 0); x.lineTo(W, H); x.lineTo(W * .35, H); x.closePath(); sh(x, '#c4493c', 7); }, { pad: 16, border: 8, ay: .5, ax: 0 });
export const calendar = (n, w) => cut(w, w * 1.1, (x, W, H) => { rr(x, 0, H * .06, W, H * .94, 14); sh(x, '#fbf5e6', 8); rr(x, 0, H * .06, W, H * .3, 14); sh(x, '#a8433a', 8); txt(x, 'JOUR', W / 2, H * .22, H * .18, '#fbf5e6'); txt(x, String(n), W / 2, H * .68, H * .52, '#4a2f22'); for (const k of [.25, .75]) { rr(x, W * k - 9, 0, 18, H * .14, 8); sh(x, '#7f8c93', 5); } }, { pad: 18, border: 9 });
export const qmark = h => cut(h * .7, h, (x, W, H) => txt(x, '?', W / 2, H / 2, H * 1.1, '#c4493c', 'Lilita One', [14, INK]), { pad: 30, border: 12 });
export const lamppost = h => cut(h * .24, h, (x, W, H) => { rr(x, W * .42, H * .2, W * .16, H * .8, 6); sh(x, '#3f4a52', 6); rr(x, W * .25, H * .95, W * .5, H * .05, 5); sh(x, '#3f4a52', 6); x.beginPath(); x.moveTo(W * .2, H * .04); x.lineTo(W * .8, H * .04); x.lineTo(W * .68, H * .2); x.lineTo(W * .32, H * .2); x.closePath(); sh(x, '#f9dc94', 7); }, { pad: 16, border: 8 });
export const reeds = (h, s) => cut(h * .8, h, (x, W, H) => { const R = mulberry(s); for (let i = 0; i < 9; i++) { const a = W * (.15 + .7 * R()), l = H * (.5 + R() * .5), b = a + (R() - .5) * W * .5; x.beginPath(); x.moveTo(a, H); x.quadraticCurveTo(a, H - l * .6, b, H - l); x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); x.lineWidth = 6; x.strokeStyle = i % 2 ? '#7d8a4a' : '#95a05a'; x.stroke(); if (i % 3 === 0) { rr(x, b - 9, H - l - 10, 18, 52, 9); sh(x, '#7a5230', 5); } } }, { pad: 18, border: 8 });

// ---------- pages ----------
const GW = 1360, GH = Math.round(GW * BD / BW);
export const page = (c1, c2, seed, extra) => { const c = cv(GW, GH), x = c.getContext('2d'); paperFill(x, GW, GH, c1, seed, .1); const g = x.createLinearGradient(0, 0, 0, GH); g.addColorStop(0, c1); g.addColorStop(1, c2); x.globalAlpha = .82; x.fillStyle = g; x.fillRect(0, 0, GW, GH); x.globalAlpha = 1; if (extra) extra(x, GW, GH); x.globalAlpha = .9; x.fillStyle = x.createPattern(GRAIN, 'repeat'); x.fillRect(0, 0, GW, GH); x.globalAlpha = 1;
  // bords vieillis
  for (const [a, b, d, e] of [[0, 0, 70, 0], [GW, 0, GW - 70, 0], [0, 0, 0, 70], [0, GH, 0, GH - 70]]) { const q = x.createLinearGradient(a, b, d, e); q.addColorStop(0, 'rgba(120,80,40,.34)'); q.addColorStop(1, 'rgba(120,80,40,0)'); x.fillStyle = q; x.fillRect(0, 0, GW, GH); } return c; };
export const skyline = (col, seed, base) => (x, W, H) => { const R = mulberry(seed); x.fillStyle = col; for (let a = -20; a < W;) { const w = 60 + R() * 110, h = 120 + R() * 260; x.fillRect(a, H * base - h, w, H); if (R() < .4) x.fillRect(a + w * .4, H * base - h - 60, 20, 80); a += w + 4; } };
export const planks = (col) => (x, W, H) => { x.strokeStyle = col; x.lineWidth = 4; for (let y = 60; y < H; y += 90) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y + 6); x.stroke(); } };
export const cobbles = (col, seed) => (x, W, H) => { const R = mulberry(seed); x.strokeStyle = col; x.lineWidth = 4; for (let i = 0; i < 420; i++) { x.beginPath(); x.ellipse(R() * W, R() * H, 16 + R() * 18, 9 + R() * 8, 0, 0, TAU); x.stroke(); } };
const grid = (x, W, H) => { x.strokeStyle = 'rgba(70,72,82,.16)'; x.lineWidth = 2; for (let i = 0; i < W; i += 52) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 52) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); } x.strokeStyle = 'rgba(70,72,82,.42)'; x.lineWidth = 5; const R = mulberry(8); for (let i = 0; i < 5; i++) { const w = 150 + R() * 90, h = 200 + R() * 200, a = 40 + i * 260; x.strokeRect(a, H * .62 - h, w, h); for (let k = 0; k < 6; k++) x.strokeRect(a + 22 + (k % 2) * w * .5, H * .62 - h + 26 + Math.floor(k / 2) * h * .3, w * .22, h * .17); } };
export function pages() {
  const sky1 = page('#8fbcbf', '#e3e2c4', 1, skyline('rgba(80,120,125,.28)', 3, .72)), g1 = page('#b79b74', '#cdb58c', 2, cobbles('rgba(100,70,45,.25)', 5));
  return { sky: [sky1, page('#c9a869', '#e6d3a0', 3, skyline('rgba(130,95,50,.16)', 9, .5)), page('#f2e8d0', '#efe2c4', 5, grid), page('#8c4d3d', '#b06a52', 7, (x, W, H) => { x.strokeStyle = 'rgba(235,200,170,.28)'; x.lineWidth = 4; for (let r = 0; r * 52 < H; r++) { x.beginPath(); x.moveTo(0, r * 52); x.lineTo(W, r * 52); x.stroke(); for (let c = 0; c < W / 120 + 1; c++) { x.beginPath(); x.moveTo(c * 120 + r % 2 * 60, r * 52); x.lineTo(c * 120 + r % 2 * 60, r * 52 + 52); x.stroke(); } } }), page('#7fb0c9', '#f0dfae', 11, skyline('rgba(70,105,130,.25)', 13, .7)), page('#9a7f9f', '#eec3b4', 15, skyline('rgba(100,70,110,.22)', 17, .6)), page('#e0ae4e', '#f3dda0', 19, skyline('rgba(150,95,40,.24)', 21, .66)), page('#2f4260', '#7d89a0', 23, (x, W, H) => { const R = mulberry(3); x.fillStyle = '#f3e2ae'; for (let i = 0; i < 70; i++) { x.beginPath(); x.arc(R() * W, R() * H * .6, 2 + R() * 5, 0, TAU); x.fill(); } skyline('rgba(20,28,45,.4)', 25, .74)(x, W, H); })],
    ground: [g1, page('#8a6a44', '#a07c50', 4, cobbles('rgba(60,40,22,.3)', 6)), page('#efe4c8', '#f2e8d0', 6, grid), page('#6e4a3a', '#8a5f49', 8, planks('rgba(50,28,18,.4)')), g1, page('#b98a86', '#caa49a', 16, cobbles('rgba(110,60,65,.25)', 7)), page('#c08f45', '#d3a860', 20, planks('rgba(110,70,30,.35)')), page('#4a5566', '#5d6777', 24, (x, W, H) => { for (const y of [.50, .62]) { x.fillStyle = '#c3a67c'; for (let i = 0; i < W; i += 80) x.fillRect(i, H * .47, 34, H * .19); } for (const y of [.50, .62]) { x.fillStyle = '#d9d4c4'; x.fillRect(0, H * y, W, 16); } })] };
}
// ---------- couverture ----------
export function cover(emblem) {
  const w = 1360, h = Math.round(w * BD / BW), c = cv(w, h), x = c.getContext('2d'), m = cv(w, h), y = m.getContext('2d'), R = mulberry(3);
  x.fillStyle = '#5b2430'; x.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 3) { x.fillStyle = `rgba(0,0,0,${.05 + R() * .07})`; x.fillRect(0, i, w, 1.2); } for (let i = 0; i < w; i += 3) { x.fillStyle = `rgba(255,255,255,${.02 + R() * .04})`; x.fillRect(i, 0, 1.2, h); }
  y.fillStyle = 'rgb(0,235,0)'; y.fillRect(0, 0, w, h);
  const both = fn => { for (const [k, col] of [[x, '#e6bd63'], [y, 'rgb(0,110,150)']]) { k.save(); fn(k, col); k.restore(); } };
  both((k, col) => { k.strokeStyle = k.fillStyle = col; k.lineWidth = 12; k.strokeRect(70, 70, w - 140, h - 140); k.lineWidth = 4; k.strokeRect(98, 98, w - 196, h - 196);
    k.textAlign = 'center'; k.font = 'italic 150px "IM Fell English"'; k.fillText('Welcome to', w / 2, h * .25); k.font = '270px "Lilita One"'; k.fillText('votre', w / 2, h * .43); k.fillText('passé', w / 2, h * .6);
    if (emblem) { emblem(k, w, h); return; }
    // petite rangée d'immeubles sur vérins
    const b = h * .84; k.lineWidth = 9; k.strokeRect(w * .2, b, w * .6, 14); for (let i = 0; i < 6; i++) { k.fillRect(w * (.235 + i * .105), b + 14, 14, 56); k.fillRect(w * (.235 + i * .105) - 18, b + 66, 50, 12); } const H = [150, 210, 170, 230, 160]; H.forEach((q, i) => { const a = w * (.21 + i * .117), ww = w * .105; k.strokeRect(a, b - q, ww, q); for (let f = 0; f < Math.floor(q / 55); f++) for (let j = 0; j < 3; j++) k.fillRect(a + 20 + j * 42, b - q + 22 + f * 52, 18, 28); }); });
  return { c, m };
}
