#!/usr/bin/env python3
"""Bande-son : partition originale + bruitages de papier (events.json) + voix off. python mix.py <LIB> <voix.mp3> <sortie.wav>"""
import sys, json, os, subprocess
LIB, VOICE, OUT = sys.argv[1:4]; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as F
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__)); DUR = 91.2; B = DUR / 144; N = int(DUR * SR); TAIL = 4
S.seed(1860); R = np.random.default_rng(1860)
# ---------- musique : music-hall américain, do majeur, 94,74 bpm, 36 mesures ----------
EV = []
def n(b, i, p, d, v=.6, pan=0., g=1., **k): EV.append(dict(t=b * B + R.uniform(0, .008), inst=i, pitch=p, dur=d * B, vel=v * R.uniform(.92, 1.06), pan=pan, gain=g, **k))
CH = {'C': ('C2', 'G2', ['E3', 'G3', 'C4']), 'G7': ('G1', 'D2', ['F3', 'G3', 'B3']), 'F': ('F2', 'C2', ['F3', 'A3', 'C4']), 'Am': ('A1', 'E2', ['E3', 'A3', 'C4']), 'D7': ('D2', 'A1', ['F#3', 'A3', 'C4']), 'E7': ('E2', 'B1', ['E3', 'G#3', 'D4']), 'A7': ('A1', 'E2', ['G3', 'A3', 'C#4']), 'Dm': ('D2', 'A1', ['F3', 'A3', 'D4']), 'Fm': ('F2', 'C2', ['F3', 'Ab3', 'C4']), 'D': ('D2', 'A1', ['F#3', 'A3', 'D4']), 'A': ('A1', 'E2', ['E3', 'A3', 'C#4']), 'Bm': ('B1', 'F#2', ['F#3', 'B3', 'D4']), 'Gm': ('G1', 'D2', ['G3', 'Bb3', 'D4']), 'Bb': ('Bb1', 'F2', ['F3', 'Bb3', 'D4'])}
def oompah(b0, seq, v=.5, drums=True, tuba=True):   # un accord par deux temps
    for i, c in enumerate(seq):
        b = b0 + i * 2; r, q, up = CH[c]
        n(b, 'contrabass_pizz', r if i % 2 == 0 else q, .9, v + .1, 0, 1.0)
        if tuba: n(b, 'tuba_stac', r if i % 2 == 0 else q, .5, v * .7, .05, .5)
        for k, p in enumerate(up):
            n(b + 1, 'violas_pizz' if k < 2 else 'violins_pizz', p, .5, v * .85, -.25 + .25 * k, .75)
        if drums: n(b + 1, 'snare', None, .3, .22, .1, .3); n(b, 'woodblock', None, .2, .25, -.3, .22)
def mel(b0, notes, inst, v=.6, pan=0., g=1., tr=0, leg=.9):
    b = b0
    for p, d in notes:
        if p: n(b, inst, S.midi(p) + tr, d * leg, v, pan, g)
        b += d
TH = [('G4', .5), ('A4', .5), ('G4', .5), ('E4', .5), ('C5', 1), ('E4', 1), ('F4', .5), ('G4', .5), ('F4', .5), ('D4', .5), ('B4', 1), (None, .5), ('G4', .5)]
TH2 = [('E5', .5), ('D5', .5), ('C5', .5), ('A4', .5), ('F4', 1), ('A4', 1), ('G4', .5), ('E4', .5), ('D4', .5), ('B3', .5), ('C4', 1), (None, 1)]
# 0–22 : thème
oompah(0, ['C', 'C', 'G7', 'G7', 'F', 'C', 'G7', 'C', 'Am', 'D7', 'G7'])
mel(0, TH, 'clarinet_stac', .6, -.1, .8); mel(8, TH2, 'clarinet_stac', .62, -.1, .8); mel(16, [('A4', .5), ('C5', .5), ('E5', 1), ('D5', .5), ('C5', .5), ('A4', 1), ('B4', .5), ('G4', .5), ('B4', 1)], 'clarinet_stac', .6, -.1, .8)
mel(8, TH2, 'glockenspiel', .3, .35, .35, 12)
# 22–40 : la boue, clarinette grave boiteuse
for i, c in enumerate(['Am', 'E7', 'Am', 'Dm', 'E7', 'Am', 'Dm', 'E7', 'Am']):
    r, q, up = CH[c]; b = 22 + i * 2; n(b, 'cellos_pizz', S.midi(r) + 12, .9, .55); n(b + 1.33, 'bassoon_stac', S.midi(q) + 12, .4, .4, .2, .6); n(b + 1, 'violas_pizz', up[1], .4, .35, -.3, .7)
mel(24, [('A3', 1.33), ('C4', .67), ('B3', 1.33), ('G#3', .67), ('A3', 2), (None, 1), ('E3', 1), ('F3', 1.33), ('A3', .67), ('G#3', 1.33), ('B3', .67), ('A3', 2)], 'clarinet', .45, .1, .6)
# 40–47 : choléra, boîte à musique presque seule
mel(40.5, [('A5', 1), ('E5', 1), ('C5', 1), ('B4', 1.5), ('A4', 2)], 'glockenspiel', .2, 0, .42)
for p in ('A3', 'E4'): n(40, 'violas', p, 6.2, .22, 0, .3, attack=1.2, release=1.0)
# 47–58,7 : l'idée, pizzicato curieux ; silence 58,7–59,4
mel(47, [('D4', .5), (None, .5), ('F4', .5), ('A4', .5), ('G#4', 1), (None, 1), ('D4', .5), (None, .5), ('F4', .5), ('B4', .5), ('A4', 1), (None, 1), ('E4', .5), ('G4', .5), ('Bb4', .5), ('C#5', .5), ('D5', 1), (None, .5)], 'violins_pizz', .6, -.15, 1)
for i, r in enumerate(['D2', 'E2', 'D2', 'G1', 'A1', 'D2']): n(47 + i * 2, 'contrabass_pizz', r, .8, .5)
# 61–69 : la ville remonte, gamme qui monte sous les couches
for i, c in enumerate(['C', 'F', 'D7', 'G7']): r, q, up = CH[c]; b = 61 + i * 2; n(b, 'contrabass_pizz', r, .9, .6); [n(b + 1, 'violins_pizz', p, .5, .5, -.2 + k * .2, .8) for k, p in enumerate(up)]; [n(b, 'horn', p, 1.8, .3 + i * .06, .2, .35, attack=.1) for p in up[:2]]
mel(61, [(p, .5) for p in ('C4', 'D4', 'E4', 'G4', 'A4', 'B4', 'C5', 'A4', 'D5', 'E5', 'F#5', 'D5', 'G5', 'F5', 'D5', 'B4')], 'flute_stac', .55, .15, .6)
# 69–79,4 : mécanique, percussions et basse ; plus rien pendant le chuchotement (80–85,8)
for i in range(5):
    b = 69 + i * 2; n(b, 'cellos_spic', 'C2', .4, .6, 0, .8); n(b + .5, 'cellos_spic', 'C3', .3, .4, 0, .6); n(b + 1, 'cellos_spic', 'Eb2', .4, .55, 0, .8); n(b + 1.5, 'cellos_spic', 'C3', .3, .4, 0, .6)
    for k in range(4): n(b + k * .5, 'woodblock', None, .2, .35 if k % 2 == 0 else .2, .3, .35)
    n(b + 1, 'frame_drum', None, .4, .4, -.2, .5)
mel(73, [('G3', .5), ('G3', .5), ('Ab3', 1), ('G3', .5), ('F3', .5), ('Eb3', 1), ('D3', .5), ('Eb3', .5), ('C3', .8)], 'bassoon_stac', .5, .15, .7)
n(84.8, 'sus_cymbal', None, 1.2, .3, 0, .25)
# 86–103 : tout l'orchestre, ré majeur
oompah(86, ['D', 'D', 'A', 'A', 'Bm', 'G7', 'D', 'A7'], .68)
mel(86, TH, 'trumpet_stac', .55, .15, .5, 2); mel(86, TH, 'clarinet_stac', .65, -.15, .8, 14); mel(94, TH2, 'trumpet_stac', .55, .15, .5, 2); mel(94, TH2, 'violins_spic', .6, -.2, .7, 14); mel(94, TH2, 'glockenspiel', .35, .35, .35, 14)
for i, c in enumerate([('D3', 'A3'), ('E3', 'A3'), ('B2', 'F#3'), ('D3', 'A3')]): [n(86 + i * 4, 'horn', p, 3.7, .42, .25, .4, attack=.08) for p in c]
n(86, 'crash', None, 2, .35, 0, .3); n(86, 'bass_drum', None, 1, .5, 0, .5); n(94, 'bass_drum', None, 1, .5, 0, .5); n(102, 'timpani', 'A2', .9, .4, 0, .4)
# 103–122 : hôtel, feutré
for i, c in enumerate(['F', 'Dm', 'Gm', 'C', 'F', 'D7', 'Gm', 'C', 'F']):
    r, q, up = CH[c]; b = 103 + i * 2; n(b, 'contrabass_pizz', r, .9, .45); [n(b + 1, 'upright', p, .5, .32, -.2 + .15 * k, .6) for k, p in enumerate(up)]
mel(104, [('C5', 1), ('A4', .5), ('F4', .5), ('A4', 1), ('D5', 1), ('Bb4', 1), ('G4', 1), ('E4', .5), ('F4', .5), ('G4', 1), ('C5', 1), ('A4', 1), (None, 1), ('F#4', .5), ('A4', .5), ('Bb4', .5), ('D5', .5), ('C5', 1), ('E4', 1), ('F4', 1.5)], 'clarinet', .42, -.1, .6)
for k, b in enumerate((103.9 / 1, 118.7, 119.4, 120.1)): n(b, 'glockenspiel', ['F5', 'G5', 'A5', 'C6'][k], .5, .3, .3, .35)
# 122–128 : rouleaux, ragtime rapide
for i, c in enumerate(['G7', 'E7', 'A7', 'D7', 'G7', 'G7']): r, q, up = CH[c]; b = 122 + i; n(b, 'contrabass_pizz', r, .4, .6); [n(b + .5, 'upright', p, .3, .45, 0, .6) for p in up]; n(b + .5, 'snare', None, .2, .25, .1, .3); n(b, 'woodblock', None, .2, .3, -.2, .3)
mel(122, [(p, .25) for p in 'D5 B4 G4 B4 E5 B4 G#4 B4 C#5 E5 A5 G5 F#5 D5 C5 A4 B4 D5 G5 F5 D5 B4 G4 D5'.split()], 'xylophone', .45, .2, .5)
# 128–136 : Pullman, large
for i, c in enumerate(['C', 'Am', 'F', 'G7']): r, q, up = CH[c]; b = 128 + i * 2; [n(b, 'violins', S.midi(p) + 12, 2, .42, -.2 + k * .2, .4, attack=.12) for k, p in enumerate(up)]; [n(b, 'cellos', S.midi(x) + 12, 2, .42, .1, .45, attack=.1) for x in (r,)]; [n(b + k * .5, 'violas_spic' if 0 else 'cellos_spic', S.midi(r) + 12, .3, .4, 0, .5) for k in range(4)]; [n(b + k * .5, 'shaker', None, .2, .25, .3, .3) for k in range(4)]
mel(128, [('E4', 1), ('G4', 1), ('C5', 2), ('A4', 1), ('F4', 1), ('B4', 1), ('D5', 1)], 'horn', .5, .1, .6)
# 136–144 : le livre se ferme (accord), puis la levée vers le début
for p in ('C3', 'G3', 'E4', 'C5'): n(136, 'violins_pizz' if S.midi(p) > 55 else 'cellos_pizz', p, 1, .55, 0, .9)
mel(137.5, [('G5', .5), ('E5', .5), ('C5', .5), ('G4', .5)], 'glockenspiel', .28, .2, .4)
oompah(140, ['F', 'G7'], .5); mel(140, [('C5', .5), ('A4', .5), ('F4', .5), ('A4', .5), ('B4', .5), ('D5', .5), ('F5', .5), ('G4', .5)], 'clarinet_stac', .6, -.1, .8)
def wrap(x):   # la queue de réverbération retombe sur le début : la boucle ne s'entend pas
    y = x[:N].copy(); t = x[N:N + N]; y[:len(t)] += t; return y
mus = S.render(EV, DUR + TAIL, master=False); mus = S.room(mus, .32, .2)
hush = np.ones(N + int(TAIL * SR), np.float32)
def mute(a, b, f=.08): t = np.arange(len(hush)) / SR; return 1 - np.clip(np.minimum((t - a) / f, (b - t) / .02), 0, 1)
hush *= mute(37.18, 37.6) * mute(50.75, 53.4, .35); mus = wrap(mus * hush[:, None])
# ---------- bruitages ----------
fx = np.zeros((N + int(TAIL * SR), 2), np.float32)
def put(x, t, g=1., pan=0.):
    add(fx, np.asarray(x, np.float32), max(0, t), g, pan)
def paper(d=.12, lo=900, hi=7000, a=.01): x = F.bp(F.noise(d), lo, hi); t = F.t_(d); return F.norm(x * np.minimum(t / a, 1) * np.exp(-t / (d * .32)))
def flutter(d=.7): t = F.t_(d); x = F.bp(F.noise(d), 500, 5200); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.4 * (.65 + .35 * np.sin(2 * np.pi * (9 * t + 14 * t * t))); return F.norm(x * e)
def tock(f=420, d=.09): t = F.t_(d); return F.norm(np.sin(2 * np.pi * f * t) * np.exp(-t / .014) + .5 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t / .007) + .25 * F.lp(F.noise(d), 3000) * np.exp(-t / .004))
def ratchet(k=5, solo=False):
    x = np.zeros(int(.6 * SR), np.float32)
    for i in range(k):
        t = F.t_(.06); c = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / u) for f, a, u in [(1850, .6, .008), (3100, .4, .005), (720, .7, .014)]) + F.hp(F.noise(.06), 3000) * np.exp(-t / .002) * .5; s = int(i * .072 * SR); x[s:s + len(c)] += c.astype(np.float32) * (.6 + .4 * (i == k - 1))
    t = F.t_(.6); return F.norm(x + .25 * F.bp(F.noise(.6), 180, 700) * np.sin(np.pi * t / .6))
def wood(d=.2, f=130): t = F.t_(d); return F.norm(np.sin(2 * np.pi * f * t * (1 - t)) * np.exp(-t / .05) + .4 * F.bp(F.noise(d), 300, 1800) * np.exp(-t / .015))
def squelch(): d = .32; t = F.t_(d); return F.norm(F.bp(F.noise(d), 200, 1100) * np.sin(np.pi * t / d) ** 2 * (.5 + .5 * np.sin(2 * np.pi * (18 * t + 40 * t * t))) + .6 * np.sin(2 * np.pi * (170 * t - 170 * t * t)) * np.sin(np.pi * t / d) ** 3)
def whistle(): d = .55; t = F.t_(d); e = np.minimum(t / .02, 1) * np.minimum((d - t) / .06, 1); f = 2350 + 60 * np.sin(2 * np.pi * 26 * t); return F.norm((np.sin(2 * np.pi * np.cumsum(f) / SR) + .12 * F.bp(F.noise(d), 1800, 3200)) * e)
def splash(): d = .8; t = F.t_(d); return F.norm(F.bp(F.noise(d), 500, 6000) * np.exp(-t / .18) * np.minimum(t / .015, 1))
E = json.load(open(os.path.join(HERE, 'events.json')))['ev']
for e in E:
    t, k, pan = e['t'], e['type'], float(np.clip(e.get('x', 0) * 3, -.5, .5)); g = e.get('g', 1)
    if k == 'pop': put(paper(.1 + R.random() * .05, 700 + R.random() * 500), t - .1, .1, pan); put(tock(330 + R.random() * 260), t + .02, .13, pan)
    elif k == 'page': put(flutter(.8), t, .32); put(paper(.2, 300, 3500), t + .72, .28); put(F.thump(1, 85), t + .76, .14)
    elif k == 'ratchet': put(ratchet(5), t, .085 * g, .15 * (-1) ** int(t * 3)); 
    elif k == 'ratchetSolo': put(ratchet(6), t, .3); put(wood(.4, 70), t + .36, .16)
    elif k == 'whistle': put(whistle(), t, .1, -.25)
    elif k in ('bell', 'desk'): put(S.note('glockenspiel', 'E6' if k == 'bell' else 'C7', 1.2, .5), t, .3, .2); k == 'bell' and put(S.note('glockenspiel', 'C6', 1.2, .5), t + .16, .25, .2)
    elif k == 'squelch': put(squelch(), t, .26 * g)
    elif k == 'fall': put(paper(.14, 500, 4000), t, .2, R.uniform(-.3, .3)); put(tock(190, .12), t + .03, .16)
    elif k == 'tick': put(tock(500 + R.random() * 200), t, .06, R.uniform(-.4, .4))
    elif k == 'dig': put(F.norm(F.bp(F.noise(.25), 400, 4500) * np.exp(-F.t_(.25) / .06)), t, .22)
    elif k == 'splash': put(splash(), t, .24)
    elif k in ('slam', 'thump'): put(wood(.3, 95), t, .42 if k == 'slam' else .3); put(paper(.16, 400, 3500), t, .22)
    elif k == 'cross': put(paper(.1, 900, 6000), t, .24); put(wood(.15, 180), t, .24)
    elif k == 'slide': put(F.norm(F.bp(F.noise(.45), 300, 2600) * np.sin(np.pi * F.t_(.45) / .45)), t - .05, .16, -.2); put(wood(.25, 110), t + .36, .26)
    elif k == 'boing': put(S.note('xylophone', 'G5', .3, .4), t, .22); put(S.note('xylophone', 'C#6', .3, .4), t + .1, .22)
    elif k == 'flip': put(paper(.13, 1200, 7000), t, .22, .2); put(tock(600), t + .1, .1, .2)
    elif k == 'roll':
        d = e['d']; tt = F.t_(d); put(F.norm(F.lp(F.brown(d), 320) * np.minimum(tt / .4, 1) * np.minimum((d - tt) / .5, 1)), t, .2); [put(wood(.12, 150 + 40 * R.random()), t + .3 + q * .26, .07, R.uniform(-.3, .3)) for q in range(int((d - .6) / .26))]
    elif k == 'train':
        for q in range(int(e['d'] / (B / 2))): d = .2; put(F.norm(F.bp(F.noise(d), 350, 3800) * np.exp(-F.t_(d) / .05)), t + q * B / 2, .1 if q % 4 else .16, .25)
    elif k == 'steam': [put(F.norm(sum(np.sin(2 * np.pi * f * F.t_(d)) for f in (523, 659, 784)) * np.minimum(F.t_(d) / .05, 1) * np.minimum((d - F.t_(d)) / .15, 1) + .3 * F.bp(F.noise(d), 500, 2500)), t + o, .055, .35) for o, d in ((0, .28), (.38, .6))]
    elif k == 'accordion': [put(paper(.09, 700, 6000), t + q * .11, .16, .3 - q * .06) for q in range(9)]
    elif k == 'creak': put(F.creak(1), t + .1, .1); put(flutter(1.0), t, .2)
    elif k == 'close': put(wood(.5, 62), t, .6); put(paper(.25, 200, 2500), t, .35)
    elif k == 'stamp': put(F.thump(1, 110), t, .3); put(tock(240), t, .22)
    elif k == 'sign': put(tock(260), t, .13); put(tock(330), t + .09, .07)
# ambiances très basses
def amb(a, b, x, g):
    d = b - a; t = F.t_(d); put(F.norm(x[:len(t)]) * np.minimum(t / .8, 1) * np.minimum((d - t) / .8, 1), a, g)
amb(13.9, 25.6, F.bp(F.noise(11.8), 180, 700) * (1 + .5 * np.sin(F.t_(11.8) * 1.7)), .022); amb(43.6, 54.3, F.lp(F.brown(10.8), 160), .05); amb(65.4, 77, F.bp(F.noise(11.7), 250, 900), .012)
fx = wrap(S.room(fx, .18, .12))
# ---------- voix ----------
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).copy(); v = np.pad(v, (0, max(0, N - len(v))))[:N]; v[-960:] *= np.linspace(1, 0, 960)
v = F.hp(v, 85); v = v + .22 * F.bp(v, 2500, 5500); v = F.norm(v, .8)
e = np.sqrt(uniform_filter1d(v ** 2, int(.02 * SR)) + 1e-9); en = uniform_filter1d(maximum_filter1d(e, int(.05 * SR)), int(.05 * SR)); gr = np.minimum(1, (en / .12) ** (1 / 2.6 - 1)); v = F.norm(v * gr, .8)
# niveau tenu phrase par phrase : le chuchotement reste un chuchotement, mais s'entend sur un téléphone
lv = np.sqrt(uniform_filter1d(v ** 2, int(.9 * SR)) + 1e-9); ref = np.percentile(lv, 60); ride = np.clip((ref / np.maximum(lv, 1e-4)) ** .72, .8, 3.6); ride[lv < .006] = 1; v = v * uniform_filter1d(ride, int(.35 * SR)); v = F.limit(v, .8)
rms = lambda x, m=None: float(np.sqrt(np.mean((x if m is None else x[m]) ** 2)))
sp = maximum_filter1d(np.sqrt(uniform_filter1d(v ** 2, int(.05 * SR))), int(.35 * SR)) > .02
duck = 1 - .42 * uniform_filter1d(sp.astype(np.float32), int(.3 * SR)); V0 = rms(v, sp); act = np.abs(mus).max(1) > .002
mus *= V0 * 10 ** (-6 / 20) / rms(mus.mean(1), act); mus *= duck[:, None]; fxd = fx * (1 - .25 * (1 - duck[:, None]) / .42) * (V0 / .16) * 1.9
mix = mus + fxd + v[:, None]; pk = np.abs(mix).max(); mix *= .8 / max(pk, 1e-9) if pk > .8 else 1
sf.write(OUT, mix.astype(np.float32), SR, subtype='PCM_24')
db = lambda x: round(20 * np.log10(max(x, 1e-9)), 1)
print('voix', db(V0), 'musique sous la voix', db(rms(mus.mean(1), sp & act)), 'bruitages (crête)', db(np.abs(fxd).max()), 'crête', db(pk))
for a in range(0, 91, 7): m = slice(a * SR, min(N, (a + 7) * SR)); print(a, 'mus', db(rms(mus[m].mean(1))), 'fx', db(rms(fxd[m].mean(1))), 'voix', db(rms(v[m])))
if len(sys.argv) > 4: sf.write(sys.argv[4], (mus * .8).astype(np.float32), SR); sf.write(sys.argv[4].replace('mus', 'fx'), (fxd).astype(np.float32), SR)
