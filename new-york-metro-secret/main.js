// New York, le métro secret — livre pop-up vertical. Tout est fonction de t.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { clamp, lerp, seg, ss, eio, eo, ei, back, spring, TAU, mulberry, track, env } from './engine/lib.js';
import { makeBook, texOf, BW, BD, PG } from './engine/book.js';
import { cutMesh, blobShadow } from './engine/cutmesh.js';
import { makePost } from './engine/post.js';
import * as A from './art.js';
import { LOOKS } from './art.js';
import * as N from './art_ny.js';
import * as TL from './timeline.js';
import { makeHud } from './hud.js';
const { DUR, P0, BEAT, T, RISE, FOLD, REOPEN } = TL;
const W = 1080, H = 1920, Q = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, W / H, .01, 12), post = makePost(renderer, scene, cam, W, H);
await Promise.all(['500 40px Fredoka', '600 40px Fredoka', '40px "Lilita One"', '40px "IM Fell English"', 'italic 40px "IM Fell English"'].map(f => document.fonts.load(f, 'Aàéœ’%')));
const words = await (await fetch('data/words.json')).json(), CUES = TL.buildCues(words); window.CUES = CUES;
const at = (i) => words[i][1];
const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/lythwood_lounge_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr; scene.backgroundBlurriness = .25; scene.backgroundRotation.set(0, 2.3, 0); scene.environmentRotation.set(0, 2.3, 0);
const wd = await new THREE.TextureLoader().loadAsync('assets/walnut_diff.jpg'); wd.wrapS = wd.wrapT = THREE.RepeatWrapping; wd.repeat.set(2.2, 1.4); wd.colorSpace = THREE.SRGBColorSpace; wd.anisotropy = 8;
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 2), new THREE.MeshStandardMaterial({ map: wd, color: '#c9a88a', roughness: .55, envMapIntensity: .7 })); desk.position.set(0, -.02, .3); desk.receiveShadow = true; scene.add(desk);

const book = makeBook(A.cover(N.emblem)); scene.add(book.root);
const P = N.pages(), SKY = P.sky.map(c => texOf(c)), GND = P.ground.map(c => texOf(c));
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
const M = (item, o = {}) => { item.tex ??= o.tex || texOf(item.c); return cutMesh(item, { ...o, tex: item.tex }); };
function setK(r, k) { r.g.visible = k > .003; r.g.rotation.x = r.dir * Math.PI / 2 * (1 - k); }
function popK(r, t) { const a = r.t0 ?? RISE[r.s] + r.d, b = r.t1 ?? FOLD[r.s] + (.4 - r.z) * .3; let k = back(seg(t, a, a + .5), r.ov) * (1 - ei(seg(t, b, b + .34)));
  if (r.s === 0 && t > REOPEN - .1) k = back(seg(t, REOPEN + r.d * .8, REOPEN + r.d * .8 + .5), r.ov); return k; }
const lt = t => t > T[6] ? t - DUR : t;   // temps de boucle : la fin rejoint t = 0
const sway = (t, f, ph = 0) => Math.sin(TAU * Math.round(f * P0) * lt(t) / P0 + ph);    // périodique : la boucle raccorde
function actor(look, hgt, poses) { const g = new THREE.Group(), ms = poses.map(p => M(A.figure(look, p, hgt))); ms.forEach(m => g.add(m)); const sh = blobShadow(hgt * .24, .38); sh.position.y = .0004; g.add(sh); g.userData.set = i => ms.forEach((m, k) => { m.visible = k === i; }); g.userData.set(0); return g; }
const WALK = (o = {}) => [0, 1, 2, 3, 4, 5].map(i => ({ walk: i / 6 * TAU, stride: .85, aL: o.hold ? .1 : .2 + Math.sin(i / 6 * TAU) * .45, aR: .2 - Math.sin(i / 6 * TAU) * .45, eyes: 'happy', look: 1, ...o }));
const TURN = [{ aL: 1.15, aR: 1.15, mouth: 'flat' }, { aL: 1.35, aR: .9, mouth: 'flat', lean: .04 }, { aL: .9, aR: 1.35, mouth: 'open', lean: -.04 }];
const notch = (t, L, d = .42) => L.reduce((a, [t0, g]) => a + g * ss(seg(t, t0, t0 + d)), 0);

const lan = new THREE.PointLight('#ffb765', 0, .5, 1.6); scene.add(lan);          // lanterne / lampe du tunnel
const DIG = (o = {}) => [{ aL: 2.5, aR: 1.5, lean: .08 }, { aL: 1.9, aR: 1.2, lean: -.05 }, { aL: 1.15, aR: .5, lean: -.2, mouth: 'open' }, { aL: 1.5, aR: .8, lean: -.1 }].map(p => ({ hold: 'pick', mouth: 'flat', look: -1, ...p, ...o }));
const digPose = (t, ph = 0) => [0, 0, 1, 2, 2, 3][((Math.floor((t / BEAT + ph) * 6) % 6) + 6) % 6];
const walkI = d => ((Math.floor(d / .0045) % 6) + 6) % 6;
// marcheur en boucle : x(t) va de -.15 à .15, s'efface aux bords
function walkers(par, list, y, z, hgt) { const A_ = list.map(([l, x0, d, v, o]) => { const a = actor(l, hgt, WALK(o || {})); par.add(a); return { a, x0, d, v }; }); return t => A_.forEach((p, i) => { const per = .31, cyc = Math.max(1, Math.round(p.v * P0 / per)) * per / P0, q = (((p.x0 + .155 + p.d * cyc * t) % per) + per) % per, e = Math.min(q, per - q); p.a.position.set(q - .155, y, z + (i % 3) * .004); p.a.scale.set(p.d * clamp(e / .012), 1, 1); p.a.visible = e > .001; p.a.userData.set(walkI(q * p.d)); }); }

// ---------- la coupe du sol : rue en haut, tunnel dessous ----------
const HS = .124, HOLE = { x: -.155, y: .016, w: .31, h: .08, r: .03 };
const FN = ['HÔTEL', 'JOURNAL', 'VÊTEMENTS', 'CAFÉ', 'BARBIER'], FW = [['#8f5a48', '#744636'], ['#b0a184', '#94866a'], ['#a86d52', '#8a563f'], ['#7f8f86', '#68776f'], ['#b98b56', '#9a7143']], FH = [.118, .134, .124, .14, .116];
const FAC = FN.map((n, i) => A.facade(.0635, FH[i], { wall: FW[i][0], shade: FW[i][1], name: n, aw: ['#4f7387', '#a8433a', '#4f8076', '#c98a3c', '#8a5a7c'][i], floors: i % 2 ? 4 : 3, cols: 3, goods: i % 3, seed: 31 + i * 5, ppl: .16 }));
const SOIL = { a: N.soil(.332, HS, HOLE), b: N.soil(.332, HS, { ...HOLE, seed: 9 }, ['#6d655c', '#544d46', '#837a6f']), c: N.soil(.332, HS, { ...HOLE, seed: 12 }, ['#96693f', '#75502e', '#b58556']) }, WALL = N.tunnelWall(.32, .096), WALLG = N.tunnelWall(.32, .096, '#6b5f57', 'rgba(220,210,200,.22)');
function under(s, o = {}) { const g = new THREE.Group(); (o.fac || [0, 1, 2, 3, 4]).forEach((f, i) => { const m = M(FAC[f]); m.position.set(-.127 + i * .0635, HS, i % 2 * .0015); g.add(m); });
  const w = M(o.wall || (o.grey ? WALLG : WALL)); w.position.set(0, .008, -.001); g.add(w); const so = M(SOIL[o.soil || 'a']); so.position.z = .034; g.add(so);
  const dk = new THREE.Mesh(new THREE.BoxGeometry(.33, .002, .036), new THREE.MeshStandardMaterial({ color: '#9b8f7a', roughness: .95 })); dk.position.set(0, HS - .0008, .017); dk.castShadow = dk.receiveShadow = true; g.add(dk);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(.32, .002, .034), new THREE.MeshStandardMaterial({ color: '#6a4a34', roughness: .95 })); fl.position.set(0, HOLE.y + .0005, .016); fl.receiveShadow = true; g.add(fl);
  const cave = new THREE.Group(), rue = new THREE.Group(); cave.position.y = HOLE.y + .002; rue.position.y = HS; g.add(cave, rue); pop(s, g, 0, 0, .12, { d: .1, dir: 1 }); return { g, cave, rue }; }
const inHole = (m, x, hw) => { const e = Math.min(x + hw + .15, .15 + hw - x) / (2 * hw); m.visible = e > .02; };
const DIRT = N.dirtFace(.34, .09), CAR = N.tubeCar(.1, .062), CARE = N.tubeCar(.1, .062, 0);
const LANT = A.cut(.016, .026, (x, W, H) => { A.line(x, [[W * .3, H * .2], [W * .5, 0], [W * .7, H * .2]], 6); x.beginPath(); x.roundRect(W * .12, H * .2, W * .76, H * .7, 12); x.fillStyle = '#ffe08a'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#3a2a24'; x.stroke(); A.box(x, W * .05, H * .88, W * .9, H * .12, '#4d4742', 5); A.box(x, W * .05, H * .14, W * .9, H * .1, '#4d4742', 5); }, { pad: 16, border: 7 });

// 0 : la nuit, le chantier secret, puis le ventilateur
const U0 = under(0), dirt0 = M(DIRT); dirt0.position.z = .02; U0.cave.add(dirt0);
const D0 = [[2, -.012, 0], [0, -.066, 3], [1, -.115, 1]].map(([l, x, ph], i) => { const a = actor(LOOKS.ouvrier[l], .058, i === 2 ? [{ hold: 'lantern', aL: 1.7, aR: .2, look: 1, mouth: 'flat' }, { hold: 'lantern', aL: 1.8, aR: .2, look: -1, mouth: 'flat' }] : DIG()); a.position.set(x, 0, .012 + i * .004); a.scale.x = -1; U0.cave.add(a); return { a, x, ph, i }; });
const car0 = M(CAR); U0.cave.add(car0); const blB0 = M(N.blower(.082, .074)), fan0 = M(N.fan(.05)); blB0.position.set(-.122, 0, .012); fan0.position.set(-.1245, .037, .015); U0.cave.add(blB0, fan0);
const G0 = [0, 1, 2, 3].map(i => { const m = M(N.gust(.06, i)); U0.cave.add(m); return m; });
const moon = M(N.moon(.05)); book.sky.add(moon); const cop = actor(LOOKS.notable, .046, WALK()); U0.rue.add(cop);
for (const x of [-.158, .158]) { const m = M(A.lamppost(.07)); m.position.set(x, 0, .028); U0.rue.add(m); }
const tour = actor(LOOKS.dame, .046, WALK({ hold: 'basket' })); U0.rue.add(tour);

// ---------- 1 : Broadway, l'embouteillage ----------
{ const g = new THREE.Group(); [3, 0, 2, 4, 1].forEach((f, i) => { const m = M(FAC[f]); m.scale.setScalar(1.2); m.position.set(-.15 + i * .076, 0, i % 2 * .0015); g.add(m); }); pop(1, g, 0, 0, .05, { d: .05 }); }
const JAM = []; const jam = (it, x, z, t0, flip) => { const m = M(it); if (flip) m.scale.x = -1; const g = pop(1, m, x, 0, z, { t0 }); JAM.push({ g, x, z, ph: x * 40 + z * 90 }); };
jam(N.omnibus(.115, .08, '#4f7387', 'BROADWAY', 2), -.06, .115, 12.9); jam(N.horse(.07, .062), .042, .117, 13.0); jam(N.omnibus(.1, .072, '#a8433a', 'FIFTH AVENUE', 5), .122, .112, 13.1);
jam(N.horse(.078, .066, '#6d625a', '#3f3833'), -.108, .175, 15.1, 1); jam(A.cart(.1, .056), -.018, .178, 15.9); jam(N.horse(.078, .066, '#b98a5a', '#7a5230'), .082, .174, 15.2, 1);
jam(A.cart(.1, .056), -.1, .235, 16.05, 1); jam(N.horse(.082, .07), .0, .238, 15.35); jam(N.omnibus(.105, .076, '#6d8a5c', 'CITY HALL', 8), .11, .232, 16.8);
const angry = [[LOOKS.bourgeois, -.14, .285], [LOOKS.dame2, .15, .285]].map(([l, x, z], i) => { const a = actor(l, .062, [{ aL: 2.6, aR: .4, mouth: 'open', eyes: 'worried' }, { aL: 2.2, aR: .9, mouth: 'open', eyes: 'worried' }]); pop(1, a, x, 0, z, { t0: 16.9 + i * .2 }); return a; });
const bea1 = actor(LOOKS.beach, .118, [{ aL: .2, aR: .2, eyes: 'open' }, { aL: .2, aR: 2.3, eyes: 'wide', mouth: 'open' }, { aL: .3, aR: .55, eyes: 'happy', look: 1 }]); pop(1, bea1, -.022, 0, .325, { t0: at(53) - .15 });
const arD = M(N.arrow(.062, '#c4493c')); arD.scale.y = -1; book.stage.add(arD);

// ---------- 2 : la mairie ----------
pop(2, M(N.cityHall(.3, .235)), 0, 0, .07, { d: .1 }); for (const x of [-.145, .145]) pop(2, M(A.lamppost(.1)), x, 0, .17, { d: .2 });
const nota = actor(LOOKS.notable, .112, [{ aL: .3, aR: .3, mouth: 'flat' }, { aL: .3, aR: 1.5, mouth: 'flat', look: -1 }, { aL: .3, aR: .4, eyes: 'happy', look: -1 }]); pop(2, nota, .085, 0, .205, { t0: 24.3 }); pop(2, M(N.desk(.1, .05)), .085, 0, .235, { t0: 24.15 });
const bea2 = actor(LOOKS.beach, .116, [{ aL: .2, aR: .3, look: 1 }, { aL: .2, aR: 1.5, look: 1, eyes: 'worried', mouth: 'flat' }, { aL: .25, aR: 1.45, look: 1, eyes: 'happy' }]); pop(2, bea2, -.07, 0, .255, { t0: 25.3 });
const perm = pop(2, M(N.permit(.062, .078)), .012, .035, .262, { t0: at(82) - .1, t1: 30.9 }), tube2 = M(N.mailTube(.072, .024)), let2 = M(N.letter(.022)); book.stage.add(tube2, let2);
const okTag = M(A.tag('ACCORDÉ', .03, { bg: '#7a9a4c', col: '#fbf5e6' })); book.stage.add(okTag);

// ---------- 3 : la cave, cinquante-huit nuits ----------
const U3 = under(3, { fac: [1, 0, 2, 4, 3] }), dirt3 = M(DIRT); dirt3.position.z = .02; U3.cave.add(dirt3);
const D3 = [[0, 0, 0], [3, -.05, 3]].map(([l, x, ph], i) => { const a = actor(LOOKS.ouvrier[l], .058, DIG()); a.scale.x = -1; U3.cave.add(a); return { a, x, ph, i }; });
const lanH = M(LANT); U3.cave.add(lanH); const sackers = [0, 1].map(i => { const a = actor(LOOKS.ouvrier[1 + i], .055, WALK({ hold: 'sack', eyes: 'open' })); U3.cave.add(a); return a; });
const wag = M(N.wagonSacs(.088, .05)), hor = M(N.horse(.066, .056, '#4f4a48', '#2f2a2b')), cocher = actor(LOOKS.ouvrier[2], .044, WALK({ eyes: 'worried', mouth: 'flat' })); U3.rue.add(wag, hor, cocher);
const Z3 = [0, 1, 2].map(i => { const m = M(N.zzz(.02)); U3.rue.add(m); return m; });

// ---------- 4 : la station de luxe ----------
const mouth = new THREE.Group(); { const r = M(N.ring(.046, .058, 1)), w = M(N.endWall(.048)), c = M(N.carRear(.082)); w.position.z = -.004; c.position.set(0, 0, -.002); r.position.z = .002; mouth.add(w, c, r); mouth.position.y = .075; mouth.scale.setScalar(1.34); } const mouthG = new THREE.Group(); mouthG.add(mouth); pop(4, mouthG, 0, 0, .03, { d: .1 });
const PAIN = [[-.108, .175, 0, .07, .054], [.0, .2, 1, .05, .062], [.108, .175, 2, .07, .054]].map(([x, y, i, w, h]) => { const m = M(N.painting(w, h, i)); m.position.set(x, y, .006); book.sky.add(m); return m; });
const CHAN = [[-.085, .1, 0], [.085, .1, .1], [0, .17, .2]].map(([x, z, d]) => { const m = M(N.chandelier(.085, .075)); book.stage.add(m); return { m, x, z, d }; });
const DOORS = [0, 1].map(i => { const m = M(N.door(.165, .27, i)); const g = new THREE.Group(); g.add(m); g.position.set(i ? .166 : -.166, 0, .335); pop(4, m, 0, 0, 0, { parent: g, t0: 43.62, t1: 54.9, dir: -1 }); book.stage.add(g); return g; });
const pia = pop(4, M(N.piano(.105, .07)), -.088, 0, .17, { t0: at(149) - .12 }), pianist = actor(LOOKS.monsieur, .068, [{ aL: 1.2, aR: 1.0, eyes: 'happy' }, { aL: 1.0, aR: 1.25, eyes: 'happy' }]); pianist.scale.x = -1; pop(4, pianist, -.146, 0, .182, { t0: at(149) + .15 });
const fou = pop(4, M(N.fountain(.105, .078)), .07, 0, .225, { t0: at(154) - .12 }); const FISH = [0, 1, 2].map(i => { const m = M(N.fish(.021, ['#e07a34', '#e6a13c', '#d9602f'][i])); book.stage.add(m); return m; });
const wow = [[LOOKS.dame, -.04, .255], [LOOKS.bourgeois, .0, .27], [LOOKS.dame2, .14, .285], [LOOKS.monsieur, .035, .12]].map(([l, x, z], i) => { const a = actor(l, .07, [{ eyes: 'wide', mouth: 'open', aL: .3, aR: .3 }, { eyes: 'wide', mouth: 'open', aL: 2.3, aR: 2.3 }, { eyes: 'happy', aL: .3, aR: 2.4 }]); pop(4, a, x, 0, z, { t0: 46.5 + i * .12 }); return a; });

// ---------- 5 : le livre-tunnel ----------
const CY = .102, RI = .082, ZP = .292, tun = new THREE.Group(); book.stage.add(tun); const RING = [];
for (let i = 0; i < 9; i++) { const g = new THREE.Group(), m = M(N.ring(RI, RI + .02, i)); m.position.y = CY; m.scale.setScalar(.56 + .44 * i / 8); g.add(m); g.position.z = .035 + i * .0285; tun.add(g); RING.push(g); }
const pw = M(N.portal(.322, .262, CY, RI)), pwg = new THREE.Group(); pwg.add(pw); pwg.position.z = ZP; tun.add(pwg); const ew = M(N.endWall(RI + .006)); ew.position.set(0, CY, .018); ew.scale.setScalar(.62); tun.add(ew);
const rails = [-1, 1].map(d => { const m = new THREE.Mesh(new THREE.BoxGeometry(.003, .003, .27), new THREE.MeshStandardMaterial({ color: '#b9bfba', roughness: .5 })); m.position.set(d * .022, CY - .058, .16); m.lookAt(d * .030, CY - .0715, .3); m.castShadow = true; tun.add(m); return m; });
const arE = M(N.arrow(.036)); tun.add(arE); const carR = M(N.carRear(.136), { backCol: '#a8433a' }); const CAB = M(N.cabin(.0475, .0845)); CAB.position.z = -.1; CAB.children.forEach(c => { c.castShadow = false; }); cam.add(CAB); scene.add(cam); book.stage.add(carR);
const BL = new THREE.Group(), blB = M(N.blower(.2, .2, 1)), blF = M(N.fan(.125, 8)); blF.position.set(-.006, .1, .004); BL.add(blB, blF); const blG = pop(5, BL, 0, 0, .345, { t0: at(169) + .15, t1: 60.25, dir: 1 });
const GU = []; for (let i = 0; i < 10; i++) { const m = M(N.gust(.06, i), { backCol: '#fbf5e6' }); m.rotation.y = Math.PI / 2; const g = new THREE.Group(); g.add(m); book.stage.add(g); GU.push(g); }
const gare = [[LOOKS.dame2, -.118], [LOOKS.bourgeois, .12]].map(([l, x]) => { const a = actor(l, .088, [{ aL: .3, aR: .3, eyes: 'happy' }, { aL: .3, aR: 2.6, eyes: 'happy', mouth: 'open' }]); pop(5, a, x, 0, .335, { t0: 56.5, t1: 57.5 }); return a; });
const sodaG = pop(5, M(N.soda(.13, .2)), 0, 0, .345, { t0: at(198) - .22 }), miniC = M(N.tubeCar(.046, .029)); book.stage.add(miniC);

// ---------- 6 : la foule ----------
const U6 = under(6, { fac: [0, 2, 3, 1, 4], soil: 'c' }), car6 = M(CAR); car6.position.z = .014; U6.cave.add(car6);
const q6 = walkers(U6.rue, [[LOOKS.dame, -.14, 1, .03], [LOOKS.monsieur, -.11, 1, .03], [LOOKS.bourgeois, -.08, 1, .03], [LOOKS.dame2, -.05, 1, .03], [LOOKS.notable, -.02, 1, .03], [LOOKS.dame, .01, 1, .03], [LOOKS.ouvrier[0], .04, 1, .03], [LOOKS.monsieur, .07, 1, .03], [LOOKS.dame2, .1, 1, .03], [LOOKS.bourgeois, .13, 1, .03]], 0, .018, .044);
const F6 = [0].map(r => { const g = new THREE.Group(); book.stage.add(g); return walkers(g, [0, 1, 2, 3, 4, 5].map(i => [[LOOKS.dame, LOOKS.bourgeois, LOOKS.dame2, LOOKS.monsieur, LOOKS.ouvrier[1], LOOKS.notable][(i + r * 2) % 6], -.14 + i * .051, r ? -1 : 1, .035]), 0, .22 + r * .055, .06); }), F6g = [...book.stage.children].slice(-1);
const mes = M(A.bar(.3, .007, '#c4493c')); mes.position.set(0, .004, .048); U6.g.add(mes); const mesT = M(A.tag('1 pâté de maisons', .02)); mesT.position.set(0, .0, .054); U6.g.add(mesT);

// ---------- 7 : les vetos, puis le krach ----------
pop(7, M(N.cityHall(.3, .235, 'CAPITOLE')), 0, 0, .07, { d: .1 }); for (const x of [-.145, .145]) pop(7, M(A.lamppost(.1)), x, 0, .17, { d: .2 });
const gov = actor(LOOKS.pullman, .112, [{ aL: .3, aR: .3, mouth: 'flat', look: -1 }, { aL: .3, aR: 2.5, mouth: 'open', look: -1 }, { aL: .3, aR: .5, eyes: 'happy', look: -1 }]); pop(7, gov, .088, 0, .2, { t0: 73.7 }); pop(7, M(N.desk(.09, .046)), .092, 0, .235, { t0: 73.6 });
const bea7 = actor(LOOKS.beach, .116, [{ aL: .2, aR: 1.5, look: 1, eyes: 'happy' }, { aL: .3, aR: .3, look: 1, eyes: 'worried', mouth: 'flat' }, { aL: 2.5, aR: 2.5, eyes: 'happy', mouth: 'open' }, { aL: 2.1, aR: 2.1, eyes: 'worried', mouth: 'open' }]); pop(7, bea7, -.084, 0, .25, { t0: 73.9 });
const plG = new THREE.Group(), pl = M(N.plan(.082, .118)), kr = M(N.krach(.088, .118)), trait = M(A.bar(.0045, .1, '#c4493c'), { shadow: false }); trait.position.set(0, .0195, .0012); plG.add(pl, trait); pop(7, plG, .004, .034, .258, { t0: at(229) - .15 }); book.stage.add(kr);
const VETO = [[-.012, .088, .2, 238], [.018, .056, -.14, 243]].map(([x, y, rot, i]) => { const m = M(A.tag('VETO', .03, { bg: '#a8433a', col: '#fbf5e6', ay: .5 })); book.stage.add(m); return { m, x, y, rot, i }; }), oui = M(A.tag('OUI !', .038, { bg: '#7a9a4c', col: '#fbf5e6', ay: .5 })); book.stage.add(oui);
const BIL = Array.from({ length: 16 }, (_, i) => { const m = M(N.billet(.026)), q = mulberry(900 + i); book.stage.add(m); return { m, x: -.1 + q() * .2, z: .27 + q() * .05, d: q() * 1.1, r: q() * 6, v: .8 + q() * .5 }; });

// ---------- 8 : l'oubli ----------
const U7 = under(8, { soil: 'b', grey: 1 }); const c7 = M(CARE); U7.cave.add(c7);
const BAR = [[-.06, 0], [-.025, 0], [.01, 0], [-.042, .03], [-.008, .03], [.1, 0], [.1, .03]].map(([x, y], i) => { const g = new THREE.Group(); g.add(M(N.barrel(.032, .032))); U7.cave.add(g); return { g, x, y, i }; });
const TGT = [-.035, .02, .075].map((x, i) => { const g = new THREE.Group(), m = M(N.target(.034)); m.position.y = .034; const p = M(A.bar(.003, .02)); g.add(p, m); g.position.set(x, 0, .014); U7.cave.add(g); return { g, m, i }; });
const BRK = []; { const B3 = [0, 1, 2].map(s => N.brick(.0285, .0112, s)), BT3 = B3.map(b => texOf(b.c)); for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) { const x = -.156 + c * .0284 + (r % 2) * .0142; if (x > .158) continue; BRK.push({ x, y: .0055 + r * .0107, r, c, k: (r * 5 + c * 7) % 3, s: mulberry(r * 50 + c)() }); } BRK.B = B3; BRK.T = BT3; }
const wall7 = BRK.map(b => { const m = M(BRK.B[b.k], { tex: BRK.T[b.k] }); U7.cave.add(m); return m; });

// ---------- 9 : 1912 ----------
const U8 = under(9, { fac: [3, 1, 0, 4, 2], soil: 'c' }), c8 = M(CARE); c8.position.set(.072, 0, .009); U8.cave.add(c8);
const W8 = [[2, -.118, 0], [3, -.075, 3]].map(([l, x, ph]) => { const a = actor(LOOKS.ouvrier[l], .06, [...DIG(), { eyes: 'wide', mouth: 'open', aL: 2.2, aR: 2.2, look: -1 }]); a.position.set(x, 0, .016); a.scale.x = -1; U8.cave.add(a); return { a, ph, x }; });
const W8b = BRK.map(b => { const m = M(BRK.B[b.k], { tex: BRK.T[b.k] }); U8.cave.add(m); return { m, b }; });
const dark8 = new THREE.Mesh(new THREE.PlaneGeometry(.2, .094), new THREE.MeshBasicMaterial({ color: '#1a1210', transparent: true, opacity: 0, depthWrite: false })); dark8.position.set(.07, .04, .027); dark8.renderOrder = 5; U8.cave.add(dark8);
const au8 = [['#3d6468', -.1], ['#a8433a', .07]].map(([c, x]) => { const m = M(N.auto(.07, .048, c)); m.position.set(x, 0, .02); U8.rue.add(m); return { m, x }; });
const q8 = walkers(U8.rue, [[LOOKS.dame2, -.02, 1, .025], [LOOKS.bourgeois, .1, -1, .022], [LOOKS.dame, -.12, 1, .02]], 0, .01, .044);
const LANT8 = M(LANT); LANT8.position.set(-.14, 0, .02); U8.cave.add(LANT8);

// ---------- 10 : la station City Hall aujourd'hui ----------
const WALLN = N.tunnelWall(.32, .096, '#dcd8c8', 'rgba(80,110,120,.38)'), U10 = under(10, { fac: [2, 4, 1, 3, 0], soil: 'a', wall: WALLN });
const clipX = [new THREE.Plane(new THREE.Vector3(1, 0, 0), .15), new THREE.Plane(new THREE.Vector3(-1, 0, 0), .15)], own = (g, f) => g.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); f(c.material, c); } });
const train = M(N.rame(.24, .062)); own(train, k => { k.clippingPlanes = clipX; }); train.position.z = .008; U10.cave.add(train);
const plq = M(N.plaque(.07, .0165)); U10.cave.add(plq);
const tx10 = [-.13, .06].map(x => { const m = M(N.taxi(.066, .034)); U10.rue.add(m); return { m, x }; });
const r10 = walkers(U10.rue, [[N.NOW.a, -.1, 1, .03], [N.NOW.c, .02, -1, .025], [N.NOW.b, .1, 1, .03]], 0, .008, .044), p10 = walkers(U10.cave, [[N.NOW.d, -.13, 1, .035], [N.NOW.c, -.04, -1, .03], [N.NOW.a, .05, 1, .03], [N.NOW.b, .12, -1, .035]], 0, .022, .046);
const fan10 = new THREE.Group(), fcar = M(CARE), fb = [{ eyes: 'happy', aL: .3, aR: 2.5 }, { eyes: 'happy', aL: .3, aR: 2.1 }].map(p => M(A.figure(LOOKS.beach, p, .06))), FM = []; fcar.position.set(.03, 0, .01); fb.forEach(f => f.position.set(-.045, 0, .026)); fan10.add(fcar, ...fb); own(fan10, (k, c) => { k.transparent = true; k.alphaTest = .2; k.alphaToCoverage = false; k.emissive = new THREE.Color('#ffe9b8'); k.emissiveIntensity = .12; c.castShadow = false; FM.push(k); }); U10.cave.add(fan10);

const clouds = []; for (const [s, x, y, w, sd] of [[1, -.09, .33, .09, 1], [1, .1, .36, .07, 2], [2, -.11, .34, .08, 3], [2, .1, .3, .09, 4], [6, -.1, .35, .08, 5], [6, .09, .32, .09, 6], [9, .1, .34, .09, 7], [9, -.08, .36, .07, 8], [7, -.11, .34, .08, 9], [7, .1, .31, .08, 10], [10, -.09, .35, .09, 11], [10, .1, .33, .07, 12]]) { const c = M(A.cloud(w, sd)); book.sky.add(c); clouds.push({ s, c, x, y, sd }); }

// ---------- caméra ----------
const CK = [
  [0, .0, .1, .66, -.012, .072, .14, 3], [3.2, -.02, .098, .62, -.016, .066, .14, 3], [4.6, -.025, .09, .56, -.02, .052, .14, 3.4], [6.0, -.02, .09, .55, -.015, .052, .14, 3.4], [7.2, .0, .1, .68, .0, .062, .14, 3], [9.4, -.03, .09, .6, -.03, .055, .14, 3], [10.6, .03, .095, .66, .02, .06, .14, 3], [11.5, 0, .36, 1.05, 0, .13, .12, 1.4], [12.1, 0, .36, 1.05, 0, .13, .12, 1.4],
  [13.6, 0, .21, .86, 0, .06, .14, 1.8], [15.4, -.04, .17, .78, -.03, .045, .16, 2], [18.4, .04, .17, .78, .03, .045, .16, 2], [19.5, .0, .15, .8, -.01, .066, .24, 2.4], [21.6, .0, .13, .72, -.012, .07, .3, 2.6], [22.9, .0, .15, .7, .0, .03, .3, 2.2], [23.5, 0, .34, 1.04, 0, .12, .12, 1.4],
  [24.7, .02, .17, .92, .01, .085, .15, 1.8], [27.2, -.01, .13, .78, .0, .06, .22, 2.4], [29.3, .0, .11, .7, .0, .052, .25, 2.8], [30.6, .0, .09, .6, .008, .045, .26, 3.2], [32.2, .01, .09, .62, .014, .045, .26, 3], [32.9, 0, .32, 1.0, 0, .12, .12, 1.4],
  [34.2, .0, .2, .78, .0, .16, .13, 2.2], [35.2, -.01, .14, .7, -.01, .1, .14, 2.4], [36.6, .0, .08, .56, .0, .05, .14, 3.2], [38.7, .025, .078, .5, .02, .046, .14, 3.6], [40.2, .0, .14, .66, .0, .1, .14, 2.8], [42.9, .02, .17, .6, .018, .135, .14, 3], [43.6, 0, .3, 1.0, 0, .12, .12, 1.4],
  [44.5, 0, .15, .96, 0, .095, .3, 1.8], [45.6, 0, .145, .9, 0, .095, .3, 1.8], [47.2, 0, .15, .78, 0, .09, .14, 2], [48.8, 0, .14, .74, 0, .1, .12, 2], [50.3, -.01, .15, .76, 0, .1, .12, 2], [51.3, -.05, .11, .62, -.05, .05, .17, 3], [52.1, -.04, .11, .62, -.035, .05, .18, 3], [53.3, .05, .1, .6, .052, .045, .22, 3], [54.9, .045, .11, .62, .045, .048, .2, 2.8], [56.2, 0, .28, 1.0, 0, .12, .14, 1.4],
  [57.2, 0, .13, .74, 0, .095, .25, 2.4], [58.3, .02, .11, .84, .0, .064, .34, 2.4], [60.0, -.01, .105, .78, .0, .066, .34, 2.4], [60.7, 0, .104, .56, 0, .098, .02, 1], [61.6, .006, .106, .3, 0, .094, .02, .9], [62.4, -.003, .104, .172, 0, .09, .02, .9], [64.05, .003, .104, .168, 0, .09, .02, .9], [65.3, 0, .106, .56, 0, .098, .02, 1], [65.9, 0, .11, .84, 0, .07, .3, 2.4], [67.0, .01, .11, .82, .004, .066, .34, 2.8], [67.7, 0, .3, 1.02, 0, .12, .12, 1.4],
  [68.8, .0, .15, .84, 0, .085, .14, 1.8], [70.8, -.02, .14, .8, -.01, .08, .14, 1.8], [71.7, .0, .11, .72, 0, .068, .14, 2.4], [72.6, .0, .11, .71, 0, .068, .14, 2.4], [73.4, 0, .3, 1.0, 0, .12, .12, 1.4],
  [74.6, .01, .17, .9, .0, .085, .15, 1.8], [76.2, .0, .115, .72, .0, .068, .24, 2.4], [77.6, .0, .11, .62, .0, .07, .25, 2.6], [78.6, -.004, .112, .605, -.002, .074, .25, 2.6], [80.0, .005, .106, .56, .003, .07, .25, 2.6], [81.0, .0, .12, .74, .0, .078, .24, 2.2], [82.7, .0, .12, .74, .0, .076, .24, 2.2], [84.4, .004, .108, .63, .002, .07, .25, 2.4], [85.13, 0, .3, 1.0, 0, .12, .12, 1.4],
  [85.9, -.02, .1, .6, -.02, .052, .14, 3], [87.0, .01, .09, .53, .012, .052, .14, 3.2], [88.9, .0, .088, .52, .0, .052, .14, 3.2], [89.25, .0, .11, .64, .0, .06, .14, 3], [89.9, 0, .3, 1.0, 0, .12, .12, 1.4],
  [91.3, .0, .16, .74, 0, .1, .14, 2.2], [92.8, -.03, .09, .56, -.03, .052, .14, 3.2], [94.2, -.035, .085, .5, -.03, .05, .14, 3.4], [95.5, .05, .085, .55, .052, .05, .14, 3.2], [96.25, .055, .088, .56, .054, .052, .14, 3.2], [96.9, 0, .3, 1.0, 0, .12, .12, 1.4],
  [98.0, .0, .13, .74, 0, .085, .14, 2.2], [99.8, .0, .1, .64, 0, .066, .14, 2.8], [101.6, -.005, .088, .54, -.005, .052, .14, 3.2], [102.6, -.005, .088, .52, -.005, .052, .14, 3.2], [103.35, 0, .3, 1.0, 0, .12, .12, 1.4], [104.2, .005, .17, .82, -.005, .1, .14, 2.2], [105.0, .002, .11, .69, -.011, .076, .14, 2.8], [105.5, .0, .1, .66, -.012, .072, .14, 3]];
const camAt = track(CK.map(k => [k[0], k.slice(1)]));
const hud = makeHud(document.getElementById('ov').getContext('2d'), CUES);

// ---------- rendu ----------
let lastMaps = '';
function maps(sp, prev) { const key = sp + '/' + prev; if (key === lastMaps) return; lastMaps = key; book.groundMat.map = GND[sp]; book.backMat.map = SKY[prev >= 0 ? prev : sp]; if (prev >= 0) { book.leafFront.material.map = book.leafFront.material.emissiveMap = GND[prev]; book.leafBack.material.map = book.leafBack.material.emissiveMap = SKY[sp]; } }
const V = new THREE.Vector3(), COL = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
const sc = (m, k) => { m.visible = k > .01; m.scale.setScalar(Math.max(.01, k)); };
const win = (t, a, b, f = .5) => seg(t, a, a + f) * (1 - seg(t, b, b + f));
window.render = t => {
  t = clamp(t, 0, DUR); const end = t > T[10] - .62; book.setOpen(Math.PI / 2);
  let turning = -1; T.forEach((x, i) => { if (t > x - .5 && t < x + .34) turning = i; });
  const sp = TL.spreadAt(t); maps(sp, turning); book.setLeaf(turning >= 0 ? eio(seg(t, T[turning] - .5, T[turning] + .34)) : 0);
  for (const r of POPS) { const on = Math.abs(r.s - sp) < 2 || (r.s === 10 && end); if (!on || (r.s === 0 && t > T[6] && t < REOPEN - .1) || (r.s === 1 && t > T[6])) { r.g.visible = false; continue; } setK(r, popK(r, t)); }
  for (const c of clouds) { const a = RISE[c.s], k = spring(t - a - .15 - c.sd * .03, 5, .42) * (1 - ei(seg(t, FOLD[c.s], FOLD[c.s] + .4))); c.c.visible = t > a && k > .01 && sp === c.s; c.c.position.set(c.x + sway(t, .09, c.sd) * .006, c.y + (1 - k) * .12, .012 + c.sd % 2 * .004); }
  const B = t / BEAT;
  // 0
  { const k = t > REOPEN - .1 ? back(seg(t, REOPEN + .1, REOPEN + .6), 1.5) : sp === 0 && t < FOLD[0] + .4 ? 1 - ei(seg(t, FOLD[0], FOLD[0] + .35)) : 0; moon.visible = k > .01; moon.position.set(.095, .325 + (1 - k) * .1, .014);
    if (U0.g.visible) { const L = t > T[6], lo = lt(t); const adv = L ? 0 : .012 * (notch(t, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [.3 + i * BEAT, 1]), .2)), gone = L ? 0 : eio(seg(t, 6.3, 7.3)), lv = L ? 0 : ei(seg(t, 6.0, 6.45)); dirt0.position.x = .02 + adv + gone * .3; dirt0.visible = dirt0.position.x < .15;
      for (const d of D0) { d.a.position.x = d.x + adv; d.a.visible = lv < .99; d.a.rotation.x = -Math.PI / 2 * lv; d.a.userData.set(d.i === 2 ? (sway(t, .45) > 0 ? 0 : 1) : digPose(lo, d.ph / 6)); }
      const ci = L ? 0 : eo(seg(t, 7.15, 8.1)), bl = L ? 0 : ei(seg(t, 10.35, 11.3)); car0.visible = ci > 0; car0.position.set(lerp(-.21, -.02, ci) + bl * .24 + (bl > 0 ? 0 : sway(t, .5) * .0006), 0, .012); car0.rotation.z = Math.sin(t * 14) * .004 * (1 - bl); inHole(car0, car0.position.x, .05);
      const fk = L ? 0 : back(seg(t, at(35) - .1, at(35) + .35), 1.8); blB0.visible = fan0.visible = fk > .01; blB0.scale.setScalar(Math.max(.01, fk)); fan0.scale.setScalar(Math.max(.01, fk)); fan0.position.y = .037 * fk; fan0.rotation.z = -Math.pow(seg(t, 9.9, 11.6), 2) * 46;
      G0.forEach((m, i) => { const u = (t * 1.5 + i / 4) % 1, k = !L && t > 10.2 ? Math.sin(u * Math.PI) * seg(t, 10.2, 10.5) : 0; m.visible = k > .05; m.position.set(-.07 + u * .2, .02 + (i * .37 % 1) * .045, .024); m.scale.setScalar(Math.max(.01, k)); });
      { const q = .1 - lo * .012; cop.visible = q > -.15; cop.position.set(q, 0, .02); cop.scale.x = -1; cop.userData.set(walkI(-q)); } tour.visible = false; } }
  // 1
  if (sp === 1 || turning === 1) { for (const j of JAM) { j.g.position.x = j.x + Math.sin(t * 2.1 + j.ph) * .0016; j.g.position.y = Math.abs(Math.sin(t * 5.2 + j.ph)) * .0014; } angry.forEach((a, i) => a.userData.set(Math.floor(t * 3.2 + i * .5) % 2)); bea1.userData.set(t < at(60) ? 0 : t < at(63) - .1 ? 1 : 2); }
  { const k = back(seg(t, at(63), at(63) + .25), 2.4) * (1 - seg(t, FOLD[1] + .35, FOLD[1] + .55)); arD.visible = k > .01; arD.scale.set(Math.max(.01, k), -Math.max(.01, k), 1); arD.position.set(.045, .042 + Math.abs(Math.sin((t - at(63)) * 9)) * .012, .335); }
  // 2
  if (sp === 2 || turning === 2) { nota.userData.set(t < 26.1 ? 0 : t < 31.6 ? 1 : 2); bea2.userData.set(t < 25.5 ? 0 : t < 27.4 ? 1 : 2); }
  { const k = back(seg(t, at(88) - .1, at(88) + .25), 2.4) * (1 - seg(t, FOLD[2], FOLD[2] + .2)); sc(tube2, k); tube2.position.set(.012, .042, .28); const u = seg(t, at(94) - .15, at(94) + .75), on = u > 0 && u < 1; let2.visible = on && Math.abs(lerp(-.08, .1, eio(u)) - .012) > .03; let2.position.set(lerp(-.08, .1, eio(u)), .054, .281); let2.rotation.z = (1 - u) * .2; const o = seg(t, 32.0, 32.14); okTag.visible = o > 0 && t < FOLD[2] + .25; okTag.position.set(.085, .018, .262); okTag.rotation.z = .1; okTag.scale.setScalar(1.7 - .7 * o * o); }
  // 3
  if (U3.g.visible) { const n = notch(t, Array.from({ length: 14 }, (_, i) => [35.6 + i * .5, .0068]), .18); dirt3.position.x = -.045 + n; for (const d of D3) { d.a.position.set(-.075 + d.x + n, 0, .012 + d.i * .004); d.a.visible = t > 34.5; d.a.userData.set(digPose(t, d.ph / 6)); } lanH.position.set(-.098 + n * .9, .046 + sway(t, .6) * .001, .02); lanH.rotation.z = sway(t, .6) * .12;
    sackers.forEach((a, i) => { const q = .03 - ((t - 38.6) * .045 + i * .07); a.visible = t > 38.6 && q > -.15 && q < .03 + n * .5; a.position.set(q - .02, 0, .024); a.scale.x = -1; a.userData.set(walkI(-q)); });
    const wx = -.14 + clamp(t - 40.1, 0, 5) * .052, w = t > 40.0; wag.visible = hor.visible = cocher.visible = w; wag.position.set(wx, Math.abs(Math.sin(t * 7)) * .0006, .022); hor.position.set(wx + .068, 0, .022); cocher.position.set(wx + .125, 0, .026); cocher.userData.set(walkI(wx)); for (const m of [wag, hor, cocher]) { const p = m.position.x, e = clamp(Math.min(p + .165, .165 - p) / .02); m.scale.x = Math.max(.01, e); }
    Z3.forEach((m, i) => { const u = ((t * .45 + i / 3) % 1), k = t > 41.6 ? Math.sin(u * Math.PI) * seg(t, 41.6, 42.2) : 0; m.visible = k > .03; m.scale.setScalar(Math.max(.01, k)); m.position.set([-.1, .0, .085][i] + u * .012, .075 + u * .05, .012); }); }
  // 4
  { const v = (sp === 4 && turning !== 3 || turning === 4), f = 1 - ei(seg(t, FOLD[4], FOLD[4] + .35)); DOORS.forEach((g, i) => { const a = eio(seg(t, at(134) - .05, at(134) + 1.0)) * 1.75; g.rotation.y = i ? -a : a; });
    PAIN.forEach((m, i) => { sc(m, v ? back(seg(t, at(147) - .1 + i * .18, at(147) + .25 + i * .18), 2.2) * f : 0); m.rotation.z = Math.exp(-(t - at(147)) * 2) * Math.sin(t * 12 + i) * .1; });
    CHAN.forEach(c => { const k = spring(t - at(145) + .15 - c.d, 6, .4); c.m.visible = v && t > at(145) - .15 + c.d; c.m.position.set(c.x, .285 + (1 - k) * .2 + (1 - f) * .25, c.z); c.m.rotation.z = sway(t, .4, c.x * 20) * .035; });
    wow.forEach((a, i) => a.userData.set(t < 47.3 + i * .1 ? 0 : t < 49 ? 1 : (Math.floor(t * 1.3 + i * .6) % 3 ? 2 : 1))); pianist.userData.set(Math.floor(B * 2) % 2);
    FISH.forEach((m, i) => { const t0 = at(157) - .1 + i * .42, per = 1.3, u = (((t - t0) % per) + per) % per / .75; m.visible = v && t > t0 && u < 1 && f > .5; m.position.set(.07 + lerp(-.034, .034, u) * (i % 2 ? -1 : 1), .046 + Math.sin(u * Math.PI) * .042, .232); m.scale.x = i % 2 ? -1 : 1; m.rotation.z = lerp(1.1, -1.1, u) * (i % 2 ? -1 : 1); });
    if (v) mouth.children[1].rotation.z = sway(t, .3) * .01; }
  // 5
  { const v = (sp === 5 && t > T[4] - .05) || turning === 5, out = 1 - ei(seg(t, FOLD[5], FOLD[5] + .35)); tun.visible = v; RING.forEach((g, i) => { const k = back(seg(t, T[4] + .05 + i * .04, T[4] + .5 + i * .04), 1.4) * out; g.visible = k > .01; g.rotation.x = Math.PI / 2 * (1 - k); }); { const k = back(seg(t, T[4] + .4, T[4] + .85), 1.4) * out; pwg.visible = k > .01; pwg.rotation.x = -Math.PI / 2 * (1 - k); ew.visible = rails[0].visible = rails[1].visible = k > .8; }
    const go = eio(seg(t, at(180) - .1, 62.4)), bk = eio(seg(t, at(193) - .05, 65.6)), z = lerp(lerp(.33, .05, go), .33, bk), ck = back(seg(t, 56.55, 56.95), 1.6) * (t > 65.55 ? 1 - ei(seg(t, 65.55, 65.85)) : 1); carR.visible = v && ck > .01 && (t < 60.2 || t > 65.75); carR.position.set(0, CY, .31); { const cb = eo(seg(t, 60.25, 60.7)) * (1 - ei(seg(t, 65.3, 65.75))), mv = go > 0 && go < 1 || bk > 0 && bk < 1 ? 1 : .15; CAB.visible = v && cb > .01; CAB.scale.setScalar(1 + (1 - cb) * .7); CAB.position.x = Math.sin(t * 13) * .0005 * mv; CAB.position.y = Math.sin(t * 19) * .0005 * mv; CAB.rotation.z = Math.sin(t * 7) * .012 * mv; } carR.scale.setScalar(Math.max(.01, ck)); carR.rotation.z = Math.sin(t * 9) * .012 * (go > 0 && go < 1 || bk > 0 && bk < 1 ? 1 : .2);
    arE.visible = v && t > 62.2 && t < 65.9; arE.position.set(0, CY + .006, .04); arE.rotation.z = Math.PI * back(seg(t, at(189) - .05, at(189) + .4), 1.5); arE.scale.setScalar(Math.max(.01, back(seg(t, 62.2, 62.5), 2)));
    blF.rotation.z = -Math.pow(seg(t, 57.9, 60.6), 2.2) * 60 - Math.max(0, t - 60.6) * 20; GU.forEach((g, i) => { const inn = win(t, at(179), 62.1, .25), ou = win(t, at(193), 65.4, .25), k = Math.max(inn, ou), u = (t * 1.9 + i * .37) % 1, d = ou > inn ? 1 - u : u, a = i * 2.4; g.visible = v && k > .02; g.position.set(Math.cos(a) * .06, CY + Math.sin(a) * .056, .4 - d * .36); g.scale.setScalar(Math.max(.01, k * Math.sin(u * Math.PI))); });
    gare.forEach((a, i) => a.userData.set(Math.floor(t * 3 + i) % 2)); const u = eio(seg(t, at(200) - .15, 67.25)), mk = seg(t, at(199) - .1, at(199) + .1) * (1 - seg(t, 66.95, 67.1)); miniC.visible = mk > .01; miniC.position.set(lerp(.006, .037, u), lerp(.03, .205, u), .351); miniC.rotation.z = 1.38; miniC.scale.setScalar(Math.max(.01, mk)); }
  // 6
  if (U6.g.visible) { q6(t); const u = (t * .62) % 2, p = u < 1 ? eio(u) : 1 - eio(u - 1); car6.position.x = lerp(-.1, .1, p); car6.scale.x = 1; const k = back(seg(t, at(218), at(218) + .35), 1.8); mes.visible = mesT.visible = k > .01; mes.scale.x = Math.max(.01, k); mesT.scale.setScalar(Math.max(.01, k)); }
  { const k = back(seg(t, T[5] + .35, T[5] + .8), 1.5) * (1 - ei(seg(t, 71.0, 71.35))), v = k > .01 && t > T[5] && t < T[6]; F6g.forEach(g => { g.visible = v; g.scale.y = Math.max(.01, k); }); if (v) F6.forEach(f => f(t)); }
  // 7
  { const v = sp === 7 && t > T[6] || turning === 7, f = 1 - ei(seg(t, FOLD[7], FOLD[7] + .35)), v1 = at(238), v2 = at(243), ok = at(247) - .05, k0 = at(250) - .05, k1 = at(255) - .05;
    if (v) { bea7.userData.set(t < v1 ? 0 : t < ok ? (t > v1 + .4 && t < v2 && Math.floor(t * 3) % 2 ? 3 : 1) : t < k0 + .3 ? 2 : 3); gov.userData.set(t > v1 - .2 && t < v1 + .35 || t > v2 - .25 && t < v2 + .4 ? 1 : t > ok ? 2 : 0); const g = Math.max(.02, eio(seg(t, at(232) - .05, at(235) + .2))); trait.scale.y = g; pl.visible = trait.visible = t < k0 + .4; }
    VETO.forEach(o => { const a = at(o.i) - .05, u = seg(t, a, a + .13), dr = ei(seg(t, at(244) + .3, at(244) + .75)); o.m.visible = v && u > 0 && dr < 1; o.m.position.set(.004 + o.x, o.y + .03 - dr * .14, .266 + o.i * .00002); o.m.rotation.z = o.rot + dr * 1.5; o.m.scale.setScalar(1.9 - .9 * u * u); });
    { const u = seg(t, ok, ok + .14), dr = ei(seg(t, k0 + .1, k0 + .5)); oui.visible = v && u > 0 && dr < 1; oui.position.set(.004, .092 - dr * .15, .268); oui.rotation.z = -.1 - dr; oui.scale.setScalar(1.9 - .9 * u * u); }
    { const u = seg(t, k0, k0 + .4); kr.visible = v && u > 0 && f > .02; kr.position.set(.004, .034 + (1 - eo(u)) * .24, .263); kr.rotation.z = Math.sin(t * 40) * .05 * (1 - seg(t, k1, k1 + .5)) * seg(t, k1 - .02, k1); kr.rotation.x = -Math.PI / 2 * (1 - f); }
    BIL.forEach(o => { const u = (t - k0 - o.d * .7) / 1.5 * o.v; o.m.visible = v && u > 0 && u < 1; o.m.position.set(o.x + Math.sin(t * 3 + o.r) * .012, .24 - u * .235, o.z); o.m.rotation.set(Math.sin(t * 4 + o.r) * .5, Math.sin(t * 3.1 + o.r) * .6, Math.sin(t * 2.3 + o.r) * .6); }); }
  // 8
  if (U7.g.visible) { const cx = .03 + ei(seg(t, 85.45, 85.95)) * .2; c7.position.set(cx, 0, .009); inHole(c7, cx, .05); const b0 = at(260) - .12, b1 = at(264) - .12, b2 = at(267) - .05;
    BAR.forEach(b => { const a = b0 + b.i * .05, out = ei(seg(t, b1 - .15 + b.i * .015, b1 + .05 + b.i * .015)), k = back(seg(t, a, a + .22), 1.8); b.g.visible = k > .01 && out < 1; b.g.position.set(b.x, b.y + (1 - eo(seg(t, a, a + .22))) * .05, .014 + b.i * .0004); b.g.scale.setScalar(Math.max(.01, k * (1 - out))); });
    TGT.forEach(o => { const a = b1 + o.i * .06, k = back(seg(t, a, a + .22), 1.8) * (1 - seg(t, b2 + .75, b2 + .8)), h = at(266) + o.i * .17; o.g.visible = k > .01; o.g.scale.setScalar(Math.max(.01, k)); o.g.rotation.x = -1.35 * eo(seg(t, h, h + .12)); });
    BRK.forEach((b, i) => { const a = b2 + b.r * .09 + b.s * .1, k = seg(t, a, a + .13); wall7[i].visible = k > 0; wall7[i].position.set(b.x, b.y + (1 - k * k) * .035, .0305 + b.s * .0006); }); }
  // 9
  if (U8.g.visible) { const hit = at(287) - .08, found = t > hit + .25; W8.forEach(w => { w.a.userData.set(found ? 4 : digPose(t + (hit % BEAT) * 0, w.ph / 6)); w.a.position.x = w.x; });
    W8b.forEach(({ m, b }) => { const d = Math.abs(b.x - .0) * 3 + b.s * .22, u = Math.max(0, t - hit - d * .5), col = b.x > -.045; m.visible = col && u < .9; const w = b.x - .0; m.position.set(b.x - u * (.05 + b.s * .1), b.y + u * (.06 * b.s) - u * u * .32, .024 + b.s * .0006 + u * .07); m.rotation.z = u * (b.s - .5) * 9; if (m.position.y < -.012) m.visible = false; });
    dark8.visible = false; c8.visible = true; au8.forEach((a, i) => { a.m.position.x = ((a.x + .2 + (t - 89.7) * .02) % .4) - .2; const p = a.m.position.x; a.m.scale.x = Math.max(.01, clamp((.165 - Math.abs(p)) / .02)); }); q8(t); }
  // 10
  if (U10.g.visible) { const inn = eo(seg(t, 97.3, 98.9)), ou = ei(seg(t, 100.5, 101.7)); train.position.x = .32 * (1 - inn) - .36 * ou; train.visible = Math.abs(train.position.x) < .29; plq.position.set(0, .062, .03); { const k = back(seg(t, 97.3, 97.7), 1.8); plq.scale.setScalar(Math.max(.01, k)); } r10(t);
    tx10.forEach(a => { a.m.position.set(((a.x + .2 + (t - 96) * .045) % .4) - .2, 0, .022); a.m.scale.x = Math.max(.01, clamp((.165 - Math.abs(a.m.position.x)) / .02)); });
    const gk = ss(seg(t, at(312), at(314))); p10(t); fan10.visible = gk > .01; FM.forEach(k => { k.opacity = gk * .92; }); const w = Math.floor(t * 4) % 2; fb.forEach((f, i) => { f.visible = i === w; }); }
  // lumière
  const ni = Math.max(1 - seg(t, 11.5, 12.1), win(t, 32.5, 43.1), seg(t, 103.0, 103.6)), sal = win(t, 43.5, 55.6), sob = Math.max(win(t, 84.0, 89.3, .5), .5 * win(t, at(250), 84.4, .5)), ob = win(t, 88.75, 89.2, .3), tu = win(t, 55.8, 67.2), cov = 0, c12 = win(t, 92.0, 96.0, .6), hitL = seg(t, at(287), at(287) + .5) * (1 - seg(t, 96.0, 96.5));
  sun.intensity = 2.3 - ni * 1.25 - sob * .95 - ob * .75 - cov * .5 - c12 * .7 - tu * .25 + sal * .1; sun.color.copy(COL('#fffaf0', '#a9c0dc', ni * .75)); if (sob) sun.color.lerp(new THREE.Color('#b9c6d2'), sob * .8); hemi.intensity = .55 - ni * .22 - sob * .16 - ob * .2 - c12 * .1; lampL.intensity = .1 + sal * .3 + cov * .22 + ni * .05; scene.environmentIntensity = .38 - ni * .16 - sob * .12 - ob * .1 - c12 * .06; scene.backgroundIntensity = .1 - ni * .05 - sob * .05;
  { const fl = 1 + sway(t, 2.3) * .05 + sway(t, 3.7, 1) * .04; let L = 0, x = 0, y = .06, z = .19; if (sp === 0) { L = .05; x = -.09; if (t > 6 && t < 50) { L = .035; x = 0; } } else if (sp === 3) { L = .055 * seg(t, 34, 35); x = lanH.position.x; } else if (sp === 9) { L = .045 * c12 + .03 * hitL; x = lerp(-.1, .05, eio(hitL)); } else if (sp === 5) { L = .05 * seg(t, 57, 58); y = CY + .03; z = clamp(cam.position.z - .06, .1, .42); } else if (sp === 8) L = .02 * (1 - ob); else if (sp === 10) { L = .03; z = .3; } lan.intensity = L * fl; lan.position.set(x, y + PG, z); }
  const c = camAt(t); cam.position.set(c[0], c[1] + PG, c[2]); cam.lookAt(c[3], c[4] + PG, c[5]); cam.updateMatrixWorld(); post.dof.focus = cam.position.distanceTo(V.set(c[3], c[4] + PG, sp === 5 && t > 60.5 && t < 65.4 ? Math.max(.03, c[2] - .2) : c[5])); post.dof.aper = c[6] * 1.6; post.dof.maxCoc = 11;
  post.vig.uniforms.warm.value = .03; post.vig.uniforms.amt.value = .3 + sob * .2 + ni * .1; post.vig.uniforms.sat.value = .86 - sob * .34; post.bloom.strength = .12 + ni * .06 + sal * .05;
  scene.updateMatrixWorld(true); if (!Q.has('nogl')) post.composer.render(); hud.draw(t);
};
// ---------- sons ----------
const EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
for (const r of POPS) ev((r.t0 ?? RISE[r.s] + r.d) + .12, 'pop', { h: r.z, x: r.g.position.x }); for (const x of T) ev(x - .5, 'page');
const picks = (a, b) => { for (let k = Math.ceil(a / (BEAT / 2)); k * BEAT / 2 < b; k++) ev(k * BEAT / 2 + BEAT * .33 * (k % 2 ? 1 : .98), 'pick', { g: k % 2 ? .7 : 1 }); };
picks(0, 5.9); picks(35.9, 40); picks(91.0, 94.2); for (let k = -3; k < 0; k++) ev(DUR + k * BEAT / 2 + BEAT * .16, 'pick', { g: k % 2 ? .7 : 1 }); ev(6.35, 'slide'); ev(7.2, 'carin'); ev(at(35), 'clunk'); ev(9.95, 'fan', { d: 1.8 }); ev(10.35, 'gust', { d: 1.1 });
[13.1, 15.2, 16.3, 17.5, 18.6].forEach((a, i) => ev(a, 'hooves', { d: 1.0, x: i % 2 ? .1 : -.1 })); [13.6, 16.95, 18.3].forEach(a => ev(a, 'bell')); ev(15.45, 'neigh'); ev(17.9, 'neigh'); ev(at(61), 'ding'); ev(at(63), 'thump');
ev(at(82), 'flip'); ev(at(88), 'ding'); ev(at(94) - .1, 'suck', { d: .8 }); ev(32.05, 'stamp'); [40.2, 41.0, 41.8, 42.6].forEach(a => ev(a, 'muffled')); ev(42.0, 'snore');
ev(at(134) - .1, 'doors'); ev(at(145), 'crystal'); ev(at(145) + .2, 'crystal'); PAIN.forEach((_, i) => ev(at(147) + i * .18, 'tick')); ev(at(149) + .2, 'chord'); ev(at(154) + .1, 'water', { d: 3.3 }); [0, .42, .84, 1.3, 1.72].forEach(a => ev(at(157) + .55 + a, 'plop'));
ev(56.6, 'carin'); ev(at(169) + .25, 'clunk'); ev(57.9, 'fan', { d: 2.9 }); ev(at(179), 'gust', { d: 2.1 }); ev(62.35, 'bell'); ev(at(189), 'clunk'); ev(at(193), 'suck', { d: 1.5 }); ev(at(198), 'pop', { h: .3, x: 0 }); ev(at(200) - .1, 'straw', { d: 1.0 });
[67.72, 69.27, 71.67].forEach(a => ev(a, 'stamp')); ev(67.8, 'coin'); ev(68.0, 'coin'); ev(69.0, 'crowd', { d: 3.6 }); ev(at(229), 'flip'); ev(at(232), 'slide'); VETO.forEach(o => ev(at(o.i), 'stamp')); ev(at(244) + .5, 'flip'); ev(at(247), 'stamp'); ev(at(247) + .05, 'shimmer'); ev(at(250) + .25, 'thump'); ev(at(255), 'break');
BAR.forEach(b => ev(at(260) - .1 + b.i * .05, 'barrel')); TGT.forEach(o => ev(at(266) + o.i * .17, 'shot')); for (let r = 0; r < 8; r++) ev(at(267) - .05 + r * .09, 'brick'); ev(at(272), 'thump');
ev(90.7, 'horn'); ev(at(287) - .08, 'break'); [.2, .35, .5, .7].forEach(a => ev(at(287) + a, 'brick')); ev(at(290), 'shimmer'); ev(97.35, 'rame', { d: 1.6 }); ev(98.95, 'ding'); ev(99.15, 'ding'); ev(99.0, 'crowd', { d: 3 }); ev(100.5, 'rame', { d: 1.3, out: 1 }); ev(at(312) + .2, 'shimmer'); hud.signs.forEach(s => ev(s.t0 + .2, 'sign'));
EV.sort((a, b) => a.t - b.t); window.EV = EV.filter(e => e.t >= 0); window.DUR = DUR;
// ?clip=a,b : ne rend que ce passage (retouche d'un extrait)
if (Q.has('clip')) { const [a, b] = Q.get('clip').split(',').map(Number), full = window.render; window.render = t => full(a + t); window.DUR = b - a; }
window.TEXTS = t => hud.texts(t);
renderer.compile(scene, cam); window.READY = true;
