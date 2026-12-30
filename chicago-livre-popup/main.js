// Chicago, la ville qu'on a soulevée — livre pop-up vertical. Tout est fonction de t.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, TAU, mulberry, track, env } from './engine/lib.js';
import { makeBook, texOf, BW, BD, PG } from './engine/book.js';
import { cutMesh, blobShadow } from './engine/cutmesh.js';
import { makePost } from './engine/post.js';
import * as A from './art.js';
import { LOOKS } from './art.js';
import * as TL from './timeline.js';
import { makeHud } from './hud.js';
const { DUR, BEAT, T, RISE, FOLD, CLOSE, OPEN, REOPEN } = TL;
const W = 1080, H = 1920, Q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .01, 12), post = makePost(renderer, scene, cam, W, H);
await Promise.all(['500 40px Fredoka', '600 40px Fredoka', '40px "Lilita One"', '40px "IM Fell English"', 'italic 40px "IM Fell English"'].map(f => document.fonts.load(f, 'Aàéœ’%')));
const words = await (await fetch('data/words.json')).json(), CUES = TL.buildCues(words); window.CUES = CUES;
const at = (i) => words[i][1];
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/lythwood_lounge_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .25; scene.backgroundRotation.set(0, 2.3, 0); scene.environmentRotation.set(0, 2.3, 0);
const wd = await new THREE.TextureLoader().loadAsync('assets/walnut_diff.jpg'); wd.wrapS = wd.wrapT = THREE.RepeatWrapping; wd.repeat.set(2.2, 1.4); wd.colorSpace = THREE.SRGBColorSpace; wd.anisotropy = 8;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 2), new THREE.MeshStandardMaterial({ map: wd, color: '#c9a88a', roughness: .55, envMapIntensity: .7 })); desk.position.set(0, -.02, .3); desk.receiveShadow = true; scene.add(desk);

const book = makeBook(A.cover()); scene.add(book.root);
const P = A.pages(), SKY = P.sky.map(c => texOf(c)), GND = P.ground.map(c => texOf(c));
for (const m of [book.groundMat, book.backMat, book.leafFront.material, book.leafBack.material]) { m.map = SKY[0]; }
for (const m of [book.leafFront.material, book.leafBack.material]) m.emissiveMap = SKY[0];

// ---------- lumière ----------
const sun = new THREE.DirectionalLight('#fffaf0', 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .0004; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -.32, right: .32, top: .36, bottom: -.36, near: .1, far: 3 }); sun.position.set(-.38, .75, .95); sun.target.position.set(0, .08, .16); scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#e6eef5', '#c9b49c', .55); scene.add(hemi);
const lampL = new THREE.PointLight('#ffc98c', 0, 1.6, 2); lampL.position.set(-.3, .5, .55); scene.add(lampL);

// ---------- outils ----------
const POPS = [], DUMMY = [];
// pièce qui se lève autour de son bord bas. o : s=page, t0=levée (défaut selon z), t1=repli, dir -1 couchée vers le fond / +1 vers nous
function pop(s, obj, x, y, z, o = {}) { const g = new THREE.Group(); g.add(obj); g.position.set(x, y, z); (o.parent || book.stage).add(g); const r = { s, g, z, dir: o.dir ?? (z > .2 ? -1 : 1), t0: o.t0, t1: o.t1, snd: o.snd ?? 1, d: o.d ?? (.36 - z) * .9, ov: o.ov ?? 1.6 }; POPS.push(r); return g; }
const M = (item, o) => cutMesh(item, o);
function setK(r, k) { r.g.visible = k > .003; r.g.rotation.x = r.dir * Math.PI / 2 * (1 - k); }
function popK(r, t) { const a = r.t0 ?? RISE[r.s] + r.d, b = r.t1 ?? FOLD[r.s] + (.4 - r.z) * .3; let k = back(seg(t, a, a + .5), r.ov) * (1 - ei(seg(t, b, b + .34)));
  if (r.s === 0 && t > REOPEN - .1) k = back(seg(t, REOPEN + r.d * .8, REOPEN + r.d * .8 + .5), r.ov); return k; }
const sway = (t, f, ph = 0) => Math.sin(TAU * Math.round(f * DUR) * t / DUR + ph);    // périodique : la boucle raccorde
function actor(look, hgt, poses) { const g = new THREE.Group(), ms = poses.map(p => M(A.figure(look, p, hgt))); ms.forEach(m => g.add(m)); const sh = blobShadow(hgt * .24, .38); sh.position.y = .0004; g.add(sh); g.userData.set = i => ms.forEach((m, k) => { m.visible = k === i; }); g.userData.set(0); return g; }
const WALK = (o = {}) => [0, 1, 2, 3, 4, 5].map(i => ({ walk: i / 6 * TAU, stride: .85, aL: o.hold ? .1 : .2 + Math.sin(i / 6 * TAU) * .45, aR: .2 - Math.sin(i / 6 * TAU) * .45, eyes: 'happy', look: 1, ...o }));
const TURN = [{ aL: 1.15, aR: 1.15, mouth: 'flat' }, { aL: 1.35, aR: .9, mouth: 'flat', lean: .04 }, { aL: .9, aR: 1.35, mouth: 'open', lean: -.04 }];
const screwT = A.screwTex();
function screw(w) { const tx = texOf(screwT); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), new THREE.MeshStandardMaterial({ map: tx, roughness: .6 })); m.geometry.translate(0, .5, 0); m.castShadow = true; m.userData.set = (y0, y1, turn) => { m.position.y = y0; m.scale.y = Math.max(.001, y1 - y0); tx.repeat.set(1, (y1 - y0) / w); tx.offset.y = turn; }; return m; }
// rangée de vérins sous une poutre ; set(yBeam, turn, poseIdx)
function jackRow(n, wid, hBase, jw, workers, wh, zf) { const g = new THREE.Group(), J = [], K = [];
  for (let i = 0; i < n; i++) { const x = -wid / 2 + wid * i / (n - 1), b = M(A.jackBase(jw, hBase)), s = screw(jw * .3), hd = M(A.jackHead(jw * .8, hBase * .36)), br = M({ ...A.bar(jw * 2.1, jw * .17), ay: .5 }); b.position.set(x, 0, .0012); s.position.set(x, 0, .0004); hd.position.set(x, 0, .0016); br.position.set(x, 0, .003); g.add(b, s, hd, br); J.push({ s, hd, br, i }); }
  for (let i = 0; i < workers.length; i++) { const w = actor(workers[i], wh, TURN); w.position.set(-wid / 2 + wid * (i + .5) / workers.length, 0, zf); if (i % 2) w.scale.x = -1; g.add(w); K.push(w); }
  g.userData.set = (yb, turn, moving) => { for (const j of J) { const hh = hBase * .36; j.hd.position.y = yb - hh * 1.0; j.s.userData.set(hBase * .8, yb - hh * .5, turn); j.br.position.y = hBase * 1.02; j.br.scale.x = .3 + .7 * Math.abs(Math.cos(turn * Math.PI + j.i * .0)); } K.forEach((w, i) => w.userData.set(moving ? 1 + (Math.floor(turn * 4 + i) % 2) : 0)); }; return g; }
// montée par crans : [[t0, gain], ...]
const notch = (t, L, d = .42) => L.reduce((a, [t0, g]) => a + g * ss(seg(t, t0, t0 + d)), 0);
const movingAt = (t, L, d = .42) => L.some(([a]) => t >= a && t < a + d);

// ---------- 0 et 4 : la rangée de Lake Street ----------
const FAC = [['#b8604a', '#96493a', 'CHAPEAUX', '#4f7387', .172, 3, 0], ['#d9b06a', '#bb9150', 'ÉPICERIE', '#a8433a', .196, 4, 0], ['#8fa38c', '#728870', 'LIBRAIRIE', '#c98a3c', .18, 3, 2], ['#c98a72', '#a96d58', 'TISSUS', '#4f8076', .204, 4, 1], ['#a9b7ba', '#8a9a9f', 'BANQUE', '#8a5a7c', .176, 3, 2]].map((f, i) => A.facade(.0635, f[4], { wall: f[0], shade: f[1], name: f[2], aw: f[3], floors: f[5], cols: 3, goods: f[6], seed: 11 + i * 3, ppl: .34 }));
const walkD = WALK({ hold: 'basket' }), WALKERS = [[LOOKS.dame, walkD, -.12, 1, .026], [LOOKS.monsieur, WALK(), .05, -1, .021], [LOOKS.dame2, walkD, .13, -1, .024], [LOOKS.bourgeois, WALK(), -.03, 1, .019]];
function lakeBlock(s) { const root = new THREE.Group(), up = new THREE.Group(); root.add(up); const YB = .05;
  FAC.forEach((f, i) => { const m = M(f); m.position.set(-.127 + i * .0635, 0, i % 2 * .0015); up.add(m); });
  const bm = M(A.beam(.328, .011)); bm.position.set(0, -.011, .026); up.add(bm);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(.324, .0015, .03), new THREE.MeshStandardMaterial({ color: '#c09464', roughness: .9 })); deck.position.set(0, -.0009, .013); deck.castShadow = deck.receiveShadow = true; up.add(deck);
  const ppl = WALKERS.map(([l, ps, x0, d, v]) => { const a = actor(l, .037, ps); a.scale.x = d; up.add(a); return { a, x0, d, v }; });
  const keeper = actor(LOOKS.marchand, .035, [{ aL: 2.4, eyes: 'happy', mouth: 'open' }, { aL: 1.9, eyes: 'happy', mouth: 'open' }]); keeper.position.set(-.046, 0, .008); up.add(keeper);
  const jr = jackRow(7, .3, .021, .02, [0, 1, 2, 3, 0].map(i => LOOKS.ouvrier[i]), .043, .044); jr.position.z = .024; root.add(jr);
  const g = pop(s, root, 0, 0, .12, { dir: 1, d: .12 });
  return { g, set(t, L, turn, mv) { up.position.y = YB + L; jr.userData.set(YB + L - .011, turn, mv);
    for (const p of ppl) { const per = .28, u = (((p.x0 + .14 + p.d * p.v * (t + .001)) % per) + per) % per; // aller continu, raccord de boucle
      const cyc = Math.round(p.v * DUR / per) * per / DUR, q = (((p.x0 + .14 + p.d * cyc * t) % per) + per) % per; p.a.position.set(q - .14, 0, .017 + (p.d > 0 ? .004 : 0)); const e = Math.min(q, per - q); p.a.scale.set(p.d * clamp(e / .012), 1, 1); p.a.visible = e > .001; p.a.userData.set(((Math.floor(q / .0042) * p.d % 6) + 6) % 6); }
    keeper.userData.set(sway(t, 1.6) > 0 ? 0 : 1); } }; }
const LB0 = lakeBlock(0), LB4 = lakeBlock(4);
for (const s of [0, 4]) for (const [x, z, sd] of [[-.155, .27, 0], [.155, .3, 1]]) pop(s, M(A.lamppost(.085)), x, 0, z, { d: .05 });
const clouds = []; for (const [s, x, y, w, sd] of [[0, -.09, .33, .09, 1], [0, .1, .36, .07, 2], [4, -.1, .35, .08, 3], [4, .08, .31, .1, 4], [5, .11, .35, .08, 5], [6, -.08, .33, .1, 6], [6, .1, .36, .07, 7]]) { const c = M(A.cloud(w, sd)); book.sky.add(c); clouds.push({ s, c, x, y, sd }); }
const L0 = []; for (let i = 0; i < 15; i++) L0.push([i * BEAT + (i ? 0 : .02), .0021]);
const L4 = []; for (let i = 0; i < 9; i++) L4.push([56.64 + i * BEAT, .0066]);

// ---------- 1 : la boue ----------
const HSE = [['#d8c39a', '#b9a076', '#8a4a3c'], ['#a8b79a', '#87987a', '#5b4a3c'], ['#c98a62', '#a86d49', '#4f5a63'], ['#b7c3c4', '#94a3a5', '#7a4a36'], ['#d9b06a', '#b98f4c', '#6a3f3a']], MUDH = [];
{ const R = mulberry(5), pts = [[-.12, .07], [-.055, .06], [.015, .07], [.085, .06], [.135, .08], [-.09, .13], [-.015, .135], [.06, .13], [.125, .145], [-.13, .19], [.105, .205]];
  pts.forEach(([x, z], i) => { const c = HSE[i % 5], w = .058 + R() * .014, h = .062 + R() * .03; const g = pop(1, M(A.house(w, h, ...c, i)), x, 0, z, { t0: at(52) - .05 + i * .085, t1: 25.05 + i * .02 }); MUDH.push({ g, i, tl: (R() < .5 ? -1 : 1) * (.05 + R() * .1), sk: .012 + R() * .014 }); }); }
const mudS = [[.165, .02, '#8a6238', '#6d4a28', 1], [.235, .022, '#7a5530', '#5f4022', 2], [.325, .024, '#6d4a28', '#54381d', 3]].map(([z, h, a, b, s]) => pop(1, M(A.strip(.34, h, a, b, s)), 0, 0, z, { t1: 25.1 }));
const lakeS = [[.034, .036, '#79aebb'], [.044, .028, '#5f98a8']].map(([z, h, c], i) => pop(1, M(A.strip(.34, h + .062, c, 'rgba(255,255,255,.28)', 7 + i, 14)), 0, 0, z, { t0: at(63) + i * .15, t1: 25.1 }));
[[-.15, .25, 1], [.15, .27, 2], [-.06, .21, 3]].forEach(([x, z, s], i) => pop(1, M(A.reeds(.05, s)), x, 0, z, { t0: at(62) + i * .12, t1: 25.1 }));
const cartG = pop(1, M(A.cart(.095, .052)), .025, 0, .27, { t0: at(69) - .1, t1: 25.05 });
const pusher = actor(LOOKS.ouvrier[2], .056, [{ aL: -1.3, aR: 1.2, eyes: 'worried', mouth: 'flat', lean: .16, look: 1 }, { aL: -1.4, aR: 1.35, eyes: 'worried', mouth: 'open', lean: .24, look: 1 }]); const pushG = pop(1, pusher, -.052, 0, .272, { t0: at(69) + .05, t1: 25.05 });
// cent silhouettes, six se couchent
const SIL = [0, 1, 2].map(i => A.silhouette(i)), SILT = SIL.map(s => texOf(s.c)), CROWD = [], FALL = [23, 47, 31, 66, 74, 52];
for (let i = 0; i < 100; i++) { const r = Math.floor(i / 10), c = i % 10, m = M(SIL[(i * 7 + r) % 3], { tex: SILT[(i * 7 + r) % 3], backCol: '#cbbda6' }), g = new THREE.Group(); g.add(m); g.position.set((c - 4.5) * .0275, 0, .075 + r * .0265); book.stage.add(g); CROWD.push({ g, i, r, f: FALL.indexOf(i) }); }

// ---------- 2 : l'idée ----------
const shov = pop(2, M(A.shovel(.12)), 0, 0, .2, { t0: 30.25, t1: 33.2 }), splash = pop(2, M(A.splash(.1, .055)), 0, 0, .212, { t0: at(100) - .1, t1: 33.15, ov: 3 });
const hill = pop(2, M(A.strip(.2, .02, '#a98455', '#8a6a44', 4)), 0, 0, .222, { t0: 29.95, t1: 33.25 });
const ches = actor(LOOKS.chesbrough, .098, [{ aL: .3, aR: .3, hold: 'plan', eyes: 'open', mouth: 'smile' }, { aL: .3, aR: 1.9, hold: 'plan', eyes: 'wide', look: 1 }, { aL: .5, aR: 2.5, hold: 'plan', eyes: 'happy' }]); const chesG = pop(2, ches, -.058, 0, .215, { t0: 33.45, t1: 38.5 });
const easelG = pop(2, M(A.easel(.1, .125)), .058, 0, .19, { t0: 33.75, t1: 38.45 });
const nope = new THREE.Group(); { const s = M(A.shovel(.13)); nope.add(s); const a = M({ ...A.bar(.13, .016, '#c4493c'), ay: .5 }), b = M({ ...A.bar(.13, .016, '#c4493c'), ay: .5 }); a.position.set(0, .066, .003); b.position.set(0, .066, .005); a.rotation.z = .8; b.rotation.z = -.8; nope.add(a, b); nope.userData = { a, b }; book.stage.add(nope); }
const C2 = { d: 0 };
const yard = new THREE.Group(); [[-.095, 0], [-.031, 3], [.033, 1], [.097, 4]].forEach(([x, i]) => { const m = M(FAC[i]); m.position.x = x; yard.add(m); }); const yardG = pop(2, yard, 0, 0, .1, { t0: 38.62 });
const lay = { rue: M(A.strip(.31, .022, '#b7a488', '#958266', 3, 4)), eg: M(A.pipe(.31, .034)), terre: M(A.strip(.316, .054, '#8a6238', '#6d4a28', 5, 6)), rue2: M(A.strip(.316, .014, '#c9b698', '#a5927a', 6, 3)) }; for (const k in lay) book.stage.add(lay[k]);
const tags = { eg: M(A.tag('ÉGOUT', .024)), terre: M(A.tag('TERRE', .024)), rue: M(A.tag('RUE', .024)) }; for (const k in tags) book.stage.add(tags[k]);

// ---------- 3 : les vérins ----------
const cellar = new THREE.Group(), cUp = new THREE.Group(); cellar.add(cUp);
{ const b = M(A.beam(.336, .022)); b.position.set(0, 0, .004); cUp.add(b); FAC.forEach((f, i) => { const m = M(f); m.position.set(-.127 + i * .0635, .022, 0); cUp.add(m); }); }
const bigJ = jackRow(5, .264, .058, .05, [2, 1, 0, 3].map(i => LOOKS.ouvrier[i]), .1, .034); cellar.add(bigJ);
A.DENS && 0; const rul = M(A.ruler(.022, .125)); rul.position.set(.0, 0, .05); cellar.add(rul); const ptr = M(A.pointer(.026, .009)); ptr.position.set(-.003, 0, .053); cUp.add(ptr);
pop(3, cellar, 0, 0, .12, { d: .1, dir: 1 });
const boss = actor(LOOKS.bourgeois, .105, [{ aL: .2, aR: .2 }, { aL: .3, aR: 2.6, mouth: 'open', eyes: 'wide' }]); const bossG = pop(3, boss, -.115, 0, .27, { t0: 46.9, t1: 50.75 });
const L3 = [[49.04, .0035], [49.67, .0035], [50.3, .0035], ...TL.TURNS_JACK.map(t => [t, .0045])];

// ---------- 5 : le Tremont House ----------
const hot = new THREE.Group(), hUp = new THREE.Group(); hot.add(hUp); { const m = M(A.hotel(.285, .262)); hUp.add(m); const b = M(A.beam(.29, .011)); b.position.set(0, -.011, .004); hUp.add(b); }
const hJ = jackRow(8, .266, .013, .015, [], .04, .02); hot.add(hJ); pop(5, hot, 0, 0, .1, { d: .1, dir: 1 });
const HB = .03, L5 = [[68.96, .012], [69.76, .014], [75.16, .012], [75.64, .012], [76.05, .014]], STH = [0, .012, .026, .038, .05, .064].map(l => HB + l), stG = new THREE.Group(), ST = STH.map((h, i) => { const m = M(A.stairs(.088, h, 3 + i)); stG.add(m); return m; }); pop(5, stG, -.027, 0, .16, { d: .3 });
const cli = actor(LOOKS.monsieur, .056, [{ hold: 'case', aL: .15, aR: .2, look: 1 }, { hold: 'case', aL: .15, aR: 2.55, look: 1, eyes: 'worried', mouth: 'flat' }, { hold: 'case', aL: .15, aR: 1.4, look: 1, eyes: 'wide', mouth: 'open' }]); const cliG = pop(5, cli, -.09, 0, .2, { t0: 71.75 });
const qm = M(A.qmark(.032)); book.stage.add(qm); const CAL = [1, 2, 3, 4].map(n => { const m = M(A.calendar(n, .032)); book.stage.add(m); return m; }), CALT = [73.9, 75.16, 75.64, 76.05];
for (const x of [-.15, .15]) pop(5, M(A.lamppost(.1)), x, 0, .23, { d: .1 });

// ---------- 6 : maisons sur rouleaux ----------
const bgF = new THREE.Group();[2, 0, 4, 1].forEach((i, k) => { const m = M(FAC[i]); m.position.x = -.12 + k * .08; m.scale.setScalar(.8); bgF.add(m); }); pop(6, bgF, 0, 0, .05, { d: .15 });
const ROLL = [[.085, .1, HSE[0]], [.08, .088, HSE[2]], [.085, .105, HSE[3]]].map(([w, h, c], i) => { const g = new THREE.Group(), m = M(A.house(w, h, ...c, i + 1)), b = M(A.beam(w + .012, .008)); m.position.y = .026; b.position.set(0, .018, .002); g.add(m, b); const lg = [-1, 0, 1].map(k => { const l = M(A.log(.019)); l.position.set(k * w * .38, .0095, .004); g.add(l); return l; }); book.stage.add(g); return { g, lg, i }; });
const pull = actor(LOOKS.ouvrier[1], .062, WALK({ aL: 1.2, aR: -1.0, eyes: 'open', lean: .14 })), rope = M(A.bar(.05, .0022, '#c9a56a')); book.stage.add(pull, rope);

// ---------- 7 : Pullman ----------
const loco = new THREE.Group(); loco.add(M(A.engine(.135, .088))); const lw = [-.042, -.012, .018].map(x => { const m = M(A.wheel(.028, 6, '#a8433a')); m.position.set(x, .014, .003); loco.add(m); return m; }); pop(7, loco, .088, .004, .13, { d: .15 });
const CARS = [0, 1, 2].map(i => { const g = new THREE.Group(), m = M({ ...A.car(.078, .066, i === 0 ? 1 : i * 2), ax: 1 - 0 }); m.position.y = .006; g.add(m); for (const x of [-.06, -.018]) { const w = M(A.wheel(.017, 5, '#7f8c93')); w.position.set(x, .0085, .002); g.add(w); } book.stage.add(g); return g; });
const puffs = [0, 1, 2, 3].map(i => { const m = M(A.puff(.034 + i * .005, i + 2)); book.stage.add(m); return m; });
const pul = actor(LOOKS.pullman, .15, [{ aL: .25, aR: .25 }, { aL: .25, aR: 2.2, eyes: 'happy', look: 1 }]); pop(7, pul, -.095, 0, .25, { t0: 82.62 });

// ---------- caméra : [t, position, cible, ouverture] (ouverture faible = net partout) ----------
const CK = [
  [0, .03, .075, .56, .012, .032, .13, 3], [2.9, -.01, .085, .59, .0, .046, .13, 3], [4.1, 0, .17, .64, 0, .118, .12, 3], [5.1, -.03, .165, .62, -.02, .122, .12, 3],
  [6.2, -.085, .11, .55, -.075, .06, .13, 4], [9.2, .075, .11, .55, .07, .064, .13, 4], [11.6, .02, .36, 1.02, 0, .13, .12, 1.4], [14.0, 0, .38, 1.06, 0, .13, .12, 1.4],
  [15.7, 0, .24, .92, 0, .06, .13, 2], [18.4, .03, .15, .76, .01, .04, .14, 2.4], [21.0, -.03, .14, .74, 0, .045, .13, 2.4], [22.6, .0, .07, .6, -.008, .02, .27, 3.4], [24.9, .015, .062, .54, -.004, .018, .27, 3.4],
  [26.2, 0, .42, .84, 0, -.02, .2, 1.4], [28.0, 0, .48, .68, 0, .015, .19, 1.4], [29.15, 0, .48, .66, 0, .015, .19, 1.4], [29.8, 0, .33, 1.0, 0, .1, .12, 1.4],
  [31.0, 0, .12, .68, 0, .035, .2, 2.6], [33.2, 0, .11, .64, 0, .035, .2, 2.6], [34.4, 0, .11, .67, 0, .042, .2, 2.6], [36.9, -.02, .1, .56, -.022, .048, .2, 3], [37.9, 0, .1, .58, 0, .045, .2, 2.6], [38.9, 0, .18, .84, 0, .07, .13, 1.8], [43.1, 0, .2, .86, 0, .085, .13, 1.8], [43.8, 0, .3, 1.02, 0, .12, .12, 1.4],
  [44.9, -.05, .13, .72, -.04, .06, .14, 2.4], [47.4, .05, .13, .7, .04, .06, .14, 2.4], [48.6, 0, .14, .76, 0, .06, .15, 2.2], [50.5, 0, .13, .72, 0, .06, .15, 2.2], [51.35, .0, .1, .41, .0, .064, .17, 4], [53.8, .0, .1, .37, .0, .07, .17, 4], [54.6, 0, .28, 1.0, 0, .12, .12, 1.4],
  [55.7, 0, .13, .74, 0, .07, .13, 2.4], [56.7, 0, .11, .7, 0, .072, .13, 2.4], [60.2, 0, .2, .82, 0, .135, .12, 1.8], [62.4, 0, .26, .86, 0, .155, .12, 1.8], [63.6, .03, .15, .58, .02, .112, .13, 3.4], [64.6, .04, .15, .57, .03, .113, .13, 3.4], [65.4, 0, .3, 1.02, 0, .13, .1, 1.4],
  [66.8, 0, .2, .92, 0, .11, .1, 1.6], [71.4, 0, .22, .9, 0, .13, .1, 1.6], [72.7, -.045, .09, .6, -.043, .03, .18, 3], [74.9, -.04, .09, .59, -.04, .032, .18, 3], [76.6, -.035, .11, .64, -.036, .045, .17, 2.8], [77.4, 0, .28, 1.0, 0, .11, .12, 1.4],
  [78.4, -.03, .12, .72, -.02, .045, .17, 2.6], [80.5, .04, .12, .7, .03, .045, .17, 2.6], [81.3, 0, .28, 1.0, 0, .1, .12, 1.4],
  [82.4, .01, .13, .82, .01, .05, .15, 2], [83.9, -.04, .14, .76, -.035, .1, .22, 2.4], [85.3, 0, .15, .84, 0, .06, .16, 2], [86.2, 0, .5, 1.1, 0, .1, .17, 1.2], [87.05, 0, .95, .76, 0, .0, .235, .8], [88.5, 0, .9, .74, 0, .0, .235, .8], [89.7, 0, .42, 1.05, 0, .12, .13, 1.2], [90.6, .02, .14, .7, .008, .045, .13, 2.4], [91.2, .03, .075, .56, .012, .032, .13, 3]];
const camAt = track(CK.map(k => [k[0], k.slice(1)]));
const hud = makeHud(document.getElementById('ov').getContext('2d'), CUES);

// ---------- rendu ----------
let lastMaps = '';
function maps(sp, prev) { const key = sp + '/' + prev; if (key === lastMaps) return; lastMaps = key; book.groundMat.map = GND[sp]; book.backMat.map = SKY[prev >= 0 ? prev : sp]; if (prev >= 0) { book.leafFront.material.map = book.leafFront.material.emissiveMap = GND[prev]; book.leafBack.material.map = book.leafBack.material.emissiveMap = SKY[sp]; } }
const V = new THREE.Vector3();
window.render = t => {
  t = clamp(t, 0, DUR);
  // livre
  const op = 1 - eio(seg(t, CLOSE[0], CLOSE[1])) + eio(seg(t, OPEN[0], OPEN[1])); book.setOpen(Math.PI / 2 * op + Math.sin(seg(t, OPEN[1] - .05, OPEN[1] + .35) * Math.PI) * -.02);
  let turning = -1; T.forEach((x, i) => { if (t > x - .5 && t < x + .34) turning = i; });
  const sp = TL.spreadAt(t); maps(sp, turning); if (turning >= 0) book.setLeaf(eio(seg(t, T[turning] - .5, T[turning] + .34))); else book.setLeaf(0);
  const on = s => s === sp || (s === sp - 1) || (s === sp + 1);
  for (const r of POPS) { if (!on(r.s) && !(r.s === 0 && t > REOPEN - .1) || (r.s !== 0 && t > CLOSE[1])) { r.g.visible = false; continue; } setK(r, popK(r, t)); }
  for (const c of clouds) { const a = c.s === 0 && t > REOPEN - .2 ? REOPEN : RISE[c.s], k = spring(t - a - .15 - c.sd * .04, 5, .42) * (1 - ei(seg(t, FOLD[c.s], FOLD[c.s] + .4) * (c.s === 0 && t > REOPEN - .2 ? 0 : 1))); c.c.visible = t > a && k > .01 && sp === c.s; c.c.position.set(c.x + sway(t, .09, c.sd) * .006, c.y + (1 - k) * .12, .012 + c.sd % 2 * .004); }
  // 0 / 4
  if (LB0.g.visible) { const e = t > 80; LB0.set(t, e ? 0 : notch(t, L0), e ? 0 : notch(t, L0) / .0021 * .5, !e && movingAt(t, L0)); }
  if (LB4.g.visible) { const l = notch(t, L4); LB4.set(t, l, l / .0066 * .5, movingAt(t, L4)); }
  // 1
  const sinkK = eo(seg(t, at(55), at(55) + 1.1)); for (const h of MUDH) if (h.g.visible) { h.g.position.y = -h.sk * sinkK - ss(seg(t, 19, 25)) * .006; h.g.rotation.z = h.tl * (spring(t - at(55) - h.i * .03, 5, .4) * (t > at(55) ? 1 : 0)); }
  mudS.forEach((m, i) => { m.position.x = sway(t, .3, i * 2) * .003; }); lakeS.forEach((m, i) => { m.position.x = sway(t, .35, i * 2 + 1) * .004; m.position.y = -.012 + sway(t, .25, i) * .002; });
  { const j = seg(t, 22.4, 24.9), w = Math.abs(Math.sin((t - 22.4) * Math.PI / .62)) * (j > 0 && j < 1 ? 1 : 0); cartG.position.x = .025 + w * .005; cartG.rotation.z = -.05 * w - .06 * seg(t, 22, 24); cartG.position.y = -.004 - .007 * seg(t, 21.9, 24.5); pusher.userData.set(w > .45 ? 1 : 0); }
  for (const c of CROWD) { const a = 25.5 + c.r * .06 + (c.i % 10) * .02, k = back(seg(t, a, a + .4), 1.4) * (1 - ei(seg(t, 29.15 + c.r * .015, 29.42 + c.r * .015))); c.g.visible = t > 25.4 && t < 29.8 && k > .003; if (!c.g.visible) continue; let r = -Math.PI / 2 * (1 - k); if (c.f >= 0) r += Math.PI / 2 * .97 * ei(seg(t, at(87) - .3 + c.f * .15, at(87) + .12 + c.f * .15)) * k; c.g.rotation.x = r; }
  // 2
  { const dig = [30.88, 31.76]; let y = 0; for (const d of dig) y += Math.sin(seg(t, d - .35, d + .12) * Math.PI) * .02; shov.position.y = y - .012 * seg(t, 30.9, 31) - .014 * seg(t, 31.76, 31.86); shov.rotation.z = Math.sin(seg(t, 31.8, 32.6) * Math.PI * 4) * .06 * (1 - seg(t, 31.8, 32.6)); splash.scale.y = 1 + sway(t, 1.6) * .05; }
  ches.userData.set(t < at(109) ? 0 : t < at(113) ? 1 : 2);
  { const t0 = at(117) - .22, k = seg(t, t0, t0 + .2), out = ei(seg(t, 38.48, 38.72)); nope.visible = k > 0 && out < 1; nope.position.set(.0, lerp(.26, .006, k * k) + Math.abs(Math.sin(seg(t, t0 + .2, t0 + .5) * Math.PI)) * .008, .245); nope.rotation.x = -Math.PI / 2 * out; const u = nope.userData, a = back(seg(t, at(118) - .1, at(118) + .1), 2.2), b = back(seg(t, at(118) + .02, at(118) + .22), 2.2); u.a.visible = a > .01; u.b.visible = b > .01; u.a.scale.setScalar(Math.max(.01, a)); u.b.scale.setScalar(Math.max(.01, b)); }
  { const vis = t > 38.6 && t < T[2] + .1, f = -Math.PI / 2 * ei(seg(t, FOLD[2] + .1, FOLD[2] + .42)), z = .135, drop = (a, y) => y + (1 - eo(seg(t, a, a + .28))) * .28; for (const k in lay) { lay[k].visible = vis; lay[k].rotation.x = f; } for (const k in tags) { tags[k].visible = vis; tags[k].rotation.x = f; }
    lay.rue.rotation.x = -Math.PI / 2 * (1 - back(seg(t, 38.62, 39.0), 1.6)) + f; lay.rue.position.set(0, 0, z);
    lay.eg.position.set(lerp(-.62, 0, back(seg(t, at(122) - .1, at(122) + .5), 1)), .019, z + .004); lay.eg.visible = vis && t > at(122) - .1;
    lay.terre.position.set(0, drop(at(128) - .05, .017), z + .001); lay.terre.visible = vis && t > at(128) - .05; lay.rue2.position.set(0, drop(at(130) + .1, .068), z + .003); lay.rue2.visible = vis && t > at(130) + .1;
    const tg = (m, a, x, y) => { const k = back(seg(t, a, a + .3), 2); m.visible = vis && k > .01; m.scale.setScalar(Math.max(.01, k)); m.position.set(x, y, z + .009); }; tg(tags.rue, at(125), -.105, -.002); tg(tags.eg, at(122) + .5, .0, .024); tg(tags.terre, at(130), .1, .046);
    yard.position.y = .012 + notch(t, [[at(133), .024], [at(134), .022], [at(136), .024]], .4); }
  // 3
  { const l = notch(t, L3, .5), yb = .092 + l; cUp.position.y = yb; bigJ.userData.set(yb, l / .0035 * .5, movingAt(t, L3, .5)); ptr.position.y = -.005; boss.userData.set(t > at(151) - .1 && t < 49.6 ? 1 : 0); }
  // 5
  { const l = notch(t, L5, .3); hUp.position.y = HB + l; hJ.userData.set(HB + l - .011, l / .012 * .5, false); const n = L5.filter(([a]) => t > a + .2).length; ST.forEach((m, i) => { m.visible = i === n; m.scale.y = i === n && n ? lerp(.86, 1, back(seg(t, L5[n - 1][0] + .2, L5[n - 1][0] + .42), 3)) : 1; });
    cli.userData.set(t < 73 ? 0 : t < 75.2 ? 1 : 2); cliG.position.x = -.09; const k = back(seg(t, 73.1, 73.4), 2.2) * (1 - seg(t, FOLD[5], FOLD[5] + .2)); qm.visible = k > .01 && sp === 5; qm.scale.setScalar(Math.max(.01, k)); qm.position.set(-.09, .066 + sway(t, .8) * .002, .2); qm.rotation.z = sway(t, .7) * .1;
    CAL.forEach((m, i) => { const a = CALT[i], b = CALT[i + 1] ?? FOLD[5] + .1, k = back(seg(t, a, a + .22), 2); m.visible = t >= a && t < b && k > .01; m.position.set(.004, .0, .185); m.rotation.x = -Math.PI / 2 * (1 - k); }); }
  // 6
  { const vis = t > T[5] - .1 && t < T[6] + .1, base = lerp(-.09, .15, seg(t, T[5], T[6])); ROLL.forEach((r, i) => { const x = .02 - i * .125 + base, e = Math.min(x + .165, .165 - x), k = Math.min(back(seg(t, T[5] + .15 + i * .1, T[5] + .6 + i * .1), 1.5), 1.15) * ss(clamp(e / .04)) * (1 - ei(seg(t, FOLD[6], FOLD[6] + .35))); r.g.visible = vis && k > .003; r.g.position.set(x, 0, .165 + i * .004); r.g.rotation.x = -Math.PI / 2 * (1 - k); r.g.rotation.z = Math.sin(t * 13 + i * 2) * .008; r.lg.forEach(l => { l.rotation.z = -x / .0095; }); });
    const px = clamp(.115 + base, -.2, 1), pe = .165 - px, pk = ss(clamp(pe / .03)) * back(seg(t, T[5] + .1, T[5] + .5), 1.5); pull.visible = rope.visible = vis && pk > .003; pull.position.set(px, 0, .172); pull.rotation.x = rope.rotation.x = -Math.PI / 2 * (1 - pk); pull.userData.set(((Math.floor(base / .006) % 6) + 6) % 6); rope.position.set(px - .04, .034, .173); }
  // 7
  { const vis = t > T[6] && t < CLOSE[1], a = 1.42 * (1 - eo(seg(t, 84.2, 85.5))), rise = back(seg(t, T[6] + .5, T[6] + .95), 1.5) * (1 - ei(seg(t, FOLD[7], FOLD[7] + .35))); let x = .026, z = .13; CARS.forEach((g, i) => { g.visible = vis && rise > .003; const s = i % 2 ? -1 : 1; g.position.set(x, .004, z); g.rotation.set(0, s * a, 0); g.scale.y = Math.max(.001, rise); x -= .08 * Math.cos(a); z += .08 * Math.sin(a) * s; }); lw.forEach(w => { w.rotation.z = -t * 5; }); loco.position.y = Math.abs(Math.sin(t * 9)) * .0008;
    puffs.forEach((m, i) => { const u = ((t * .7 + i / 4) % 1), k = Math.sin(u * Math.PI) * rise; m.visible = vis && t > T[6] + .6 && k > .02; m.position.set(.124 - u * .07, .094 + u * .075, .124); m.scale.setScalar(Math.max(.01, k)); }); pul.userData.set(t > at(265) ? 1 : 0); }
  // lumière
  const sober = seg(t, 25.0, 25.9) * (1 - seg(t, 29.3, 30.0)), low = seg(t, 43.6, 44.4) * (1 - seg(t, 54.2, 54.8)), whis = seg(t, 50.7, 51.3) * (1 - seg(t, 54.0, 54.5)), nig = seg(t, T[6] - .1, T[6] + .6) * (1 - seg(t, 86.2, 87)), desk_ = seg(t, 86.3, 87.1) * (1 - seg(t, 88.8, 90));
  sun.intensity = 2.3 - sober * .95 - low * .5 - whis * .7 - nig * .7 - desk_ * .5; sun.color.set('#fffaf0').lerp(V2, sober * .8); lampL.intensity = .1 + sober * .1 + low * .28 + whis * .12 + nig * .2 + desk_ * .22; hemi.intensity = .55 - sober * .12 - low * .12 - whis * .15; scene.environmentIntensity = .38 - sober * .12 - whis * .1; scene.backgroundIntensity = .1 - sober * .06; post.vig.uniforms.sat.value = .84 - sober * .36;
  // caméra
  const c = camAt(t); cam.position.set(c[0], c[1] + PG, c[2]); cam.lookAt(c[3], c[4] + PG, c[5]); cam.updateMatrixWorld(); post.dof.focus = cam.position.distanceTo(V.set(c[3], c[4] + PG, c[5])); post.dof.aper = c[6] * 1.6; post.dof.maxCoc = 11;
  post.vig.uniforms.warm.value = .03 - sober * .03; post.vig.uniforms.amt.value = .3 + sober * .25 + whis * .2; post.bloom.strength = .12;
  scene.updateMatrixWorld(true); if (!Q.has('nogl')) post.composer.render(); hud.draw(t);
};
const V2 = new THREE.Color('#b9c6d2');
// ---------- sons ----------
const EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
for (const r of POPS) ev((r.t0 ?? RISE[r.s] + r.d) + .12, 'pop', { h: r.z, x: r.g.position.x }); for (const x of T) ev(x - .5, 'page');
for (const [L, g] of [[L0, .6], [L4, 1], [L3.slice(0, 3), 1.1], [L5, .7]]) for (const [a] of L) ev(a, 'ratchet', { g });
TL.TURNS_JACK.forEach(a => ev(a, 'ratchetSolo')); ev(at(151) - .05, 'whistle'); ev(6.72, 'bell'); ev(at(55), 'squelch', { g: 1 }); [22.4, 23.02, 23.64, 24.26].forEach(a => ev(a, 'squelch', { g: .6 })); FALL.forEach((f, i) => ev(at(87) + .08 + i * .15, 'fall')); for (let i = 0; i < 10; i++) ev(25.6 + i * .06, 'tick');
ev(30.98, 'dig'); ev(31.86, 'dig'); ev(31.8, 'splash'); ev(at(117) - .02, 'slam'); ev(at(118) - .02, 'cross'); ev(at(118) + .1, 'cross'); ev(at(122), 'slide'); ev(at(128) + .2, 'thump'); ev(at(130) + .35, 'thump'); [at(133), at(134), at(136)].forEach(a => ev(a, 'ratchet', { g: 1 })); ev(66.9, 'desk'); ev(73.15, 'boing'); CALT.forEach(a => ev(a, 'flip')); ev(77.6, 'roll', { d: 3.3 }); ev(81.9, 'train', { d: 3.7 }); ev(82.3, 'steam'); ev(84.2, 'accordion'); ev(CLOSE[0], 'creak'); ev(CLOSE[1] - .08, 'close'); ev(OPEN[0], 'creak'); ev(OPEN[1] - .05, 'thump'); hud.signs.forEach(s => ev(s.t0 + .2, 'sign')); [59.32, 60.47, 62.32].forEach(a => ev(a, 'stamp'));
EV.sort((a, b) => a.t - b.t); window.EV = EV.filter(e => e.t >= 0); window.DUR = DUR; window.TEXTS = t => hud.texts(t);
renderer.compile(scene, cam); window.READY = true;
