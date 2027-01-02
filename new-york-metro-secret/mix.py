#!/usr/bin/env python3
"""Bande-son : partition originale + bruitages de papier (events.json) + voix off. python mix.py <LIB> <voix.mp3> <sortie.wav>"""
import sys, json, os, subprocess
LIB, VOICE, OUT = sys.argv[1:4]; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as F
from core.audio.sfx import SR, add
HERE = os.path.dirname(os.path.abspath(__file__)); DUR = 105.5; B = 96.0 / 152; N = int(DUR * SR); TAIL = 4
S.seed(1870); R = np.random.default_rng(1870)
# ---------- musique : mystère et ragtime, la mineur / do majeur, 95 bpm, environ 42 mesures ----------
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
CH.update({'Em': ('E2', 'B1', ['E3', 'G3', 'B3']), 'E': ('E2', 'B1', ['E3', 'G#3', 'B3']), 'Dm7': ('D2', 'A1', ['F3', 'A3', 'C4']), 'B7': ('B1', 'F#2', ['D#3', 'A3', 'B3'])})
# thème du secret : pas feutrés en la mineur
SEC = [('A4', .5), ('C5', .5), ('E5', .5), ('D#5', .5), ('E5', 1), (None, .5), ('C5', .5), ('B4', .5), ('D5', .5), ('G#4', .5), ('B4', .5), ('A4', 1), (None, 1)]
SEC2 = [('A4', .5), ('C5', .5), ('E5', .5), ('G5', .5), ('F5', 1), (None, .5), ('D5', .5), ('E5', .5), ('C5', .5), ('B4', .5), ('G#4', .5), ('A4', 1), (None, 1)]
def sneak(b0, seq, v=.5, perc=True):
    for i, c in enumerate(seq):
        r, q, up = CH[c]; b = b0 + i * 2; n(b, 'contrabass_pizz', r, .7, v + .08); n(b + 1, 'contrabass_pizz', q, .7, v); n(b + .5, 'violas_pizz', up[1], .4, v * .6, -.25, .7); n(b + 1.5, 'violas_pizz', up[2], .4, v * .6, .25, .7)
        if perc: n(b + 1, 'woodblock', None, .2, .22, .3, .25); n(b + .5, 'shaker', None, .2, .2, -.3, .22); n(b + 1.5, 'shaker', None, .2, .2, -.3, .22)
# 0-19 : la nuit, le secret
sneak(0, ['Am', 'E7', 'Am', 'E7', 'Am', 'Dm', 'E7', 'Am', 'E7']); mel(0, SEC, 'clarinet_stac', .55, -.1, .8); mel(8, SEC2, 'clarinet_stac', .58, -.1, .8); mel(8, SEC2, 'vibraphone', .32, .3, .4)
mel(16, [('E5', .25), ('F5', .25), ('F#5', .25), ('G5', .25), ('G#5', .5), ('A5', 1)], 'flute_stac', .5, .15, .6)
# 19-37 : Broadway, polka bousculée
oompah(19, ['C', 'G7', 'C', 'A7', 'D7', 'G7', 'C'], .58); mel(19, [(p, .5) for p in 'G4 C5 E5 C5 B4 D5 F5 D5 E5 G5 E5 C5 C#5 E5 A4 C#5'.split()], 'clarinet_stac', .6, -.15, .7); mel(27, [(p, .5) for p in 'F#5 D5 A4 D5 B4 D5 G4 B4 C5 E5 G5 E5'.split()], 'trumpet_mute', .42, .2, .45); mel(21.5, [('G4', .25), ('G4', .25), (None, 3), ('A4', .25), ('A4', .25)], 'trumpet_mute', .5, .3, .4)
for p in ('C4', 'E4', 'G4', 'Bb4'): n(33.4, 'violins_trem', p, 1.5, .35, -.1, .35)
mel(35.3, [('C5', .25), ('A4', .25), ('F4', .25), ('D4', .25), ('B3', .7)], 'vibraphone', .4, 0, .5)
# 37-52 : la ruse, basson et pizzicato
for i, c in enumerate(['G7', 'C', 'F', 'C', 'D7', 'G7', 'C']):
    r, q, up = CH[c]; b = 37 + i * 2; n(b, 'cellos_pizz', S.midi(r) + 12, .6, .5); n(b + 1, 'violas_pizz', up[0], .5, .38, -.2, .7); n(b + 1, 'violins_pizz', up[2], .5, .38, .2, .7)
mel(37.5, [('D3', .5), ('F3', .5), ('B3', 1), (None, .5), ('C4', .5), ('G3', .5), ('E3', 1), (None, .5), ('A3', .5), ('C4', .5), ('F3', 1)], 'bassoon_stac', .52, .1, .75); mel(48, [('C5', .5), ('E5', .5), ('G5', .5), ('C6', 1)], 'glockenspiel', .28, .25, .35)
# 52-69 : les nuits dans la cave, presque rien
for i in range(8):
    b = 52 + i * 2; r = ['A1', 'A1', 'F1', 'E1', 'A1', 'D2', 'E1', 'E1'][i]; n(b, 'contrabass_pizz', r if r[1] != '1' or r[0] in 'AEF' else r, .9, .42)
    if i > 0: n(b + 1, 'vibraphone', ['E4', 'C5', 'A4', 'B4', 'E4', 'F4', 'D5', 'B4'][i], .9, .26, .25, .4)
for p in ('A3', 'C4'): n(57, 'violas', p, 9, .2, -.1, .26, attack=1.5, release=1.2)
mel(66.5, [('E4', .5), ('G#4', .5), ('B4', .5), ('D5', .5)], 'clarinet_stac', .5, 0, .6); n(67.5, 'sus_cymbal', None, 1.3, .35, 0, .25)
# 69-89 : la station, valse de salon au piano (mesures à trois temps)
VA = ['C', 'G7', 'C', 'F', 'D7', 'G7']; vb = 71.9
for p in ('C3', 'G3', 'C4', 'E4', 'G4', 'C5'): n(vb, 'upright', p, 2.2, .6, 0, .5)
n(vb, 'crash', None, 2, .3, 0, .22)
for i, c in enumerate(VA):
    r, q, up = CH[c]; b = vb + i * 2.85; n(b, 'upright', r, .9, .6, -.2, 1.1)
    for k in (.95, 1.9): [n(b + k, 'upright', p, .5, .5, -.1, .85) for p in up]
    n(b, 'cellos', S.midi(r) + 12, 2.6, .34, .1, .35, attack=.15)
mel(vb + .95, [('G5', .95), ('E5', .95), ('F5', 1.9), ('D5', .95), ('E5', .95), ('G5', .95), ('C6', .95), ('A5', 1.9), ('F5', .95), ('F#5', .95), ('A5', .95), ('D6', .95), ('B5', 1.6)], 'violins', .5, .15, .75, leg=.98)
mel(83, [(p, .25) for p in 'E6 C6 G5 E5 C6 G5 E5 C5'.split()], 'harp', .4, .3, .5)
# 89-107 : le wagon, tout accélère puis repart à l'envers
for i, c in enumerate(['Am', 'Am', 'Dm', 'E7']): sneak(89 + i * 2, [c], .5 + i * .04)
RI = 'A3 C4 E4 A4 B3 D4 E4 G#4 C4 E4 A4 C5 D4 F4 A4 D5'.split(); up_ = [(p, .25) for p in RI]
for i, c in enumerate(['Am', 'F', 'C', 'G7']):
    r, q, u = CH[c]; b = 95.6 + i; [n(b + k * .25, 'cellos_spic', S.midi(r) + (12 if k % 2 else 0), .2, .55, 0, .6) for k in range(4)]; [n(b, 'horn', p, .9, .4, .2, .35) for p in u[:2]]; n(b + .5, 'snare', None, .2, .3, .1, .35)
mel(95.6, [(p, .25) for p in 'A4 C5 E5 A5 F5 A5 C6 A5 G5 C6 E6 C6 D6 B5 G5 B5'.split()], 'violins_spic', .55, -.2, .7); n(99.1, 'crash', None, 1.5, .3, 0, .22)
mel(99.6, [('E5', .5), (None, .5), ('D#5', .5)], 'vibraphone', .35, .2, .45)
mel(101.6, [(p, .25) for p in 'B5 G5 D5 B4 C6 G5 E5 C5 A5 F5 C5 A4'.split()], 'violins_spic', .5, -.2, .65); [n(101.6 + i, 'cellos_spic', p, .4, .5, 0, .7) for i, p in enumerate(('G2', 'C3', 'F2'))]
mel(104.5, [('G4', .33), ('A4', .33), ('B4', .33), ('C5', .33), ('D5', .33), ('E5', .33), ('G5', .5)], 'clarinet_stac', .55, .1, .7)
# 107-116 : la foule, ragtime
oompah(107, ['C', 'A7', 'D7', 'G7'], .62); mel(107, [('E5', .25), ('G5', .5), ('E5', .25), ('C5', .5), ('A4', .5), ('C#5', .25), ('E5', .5), ('G5', .25), ('E5', 1), ('F#5', .25), ('A5', .5), ('F#5', .25), ('D5', .5), ('C5', .5), ('B4', .5), ('D5', .5), ('G4', 1)], 'honky_tonk' if 0 else 'upright', .55, .1, .7); mel(107, [('E4', 1), ('G4', 1), ('E4', 2), ('F#4', 1), ('D4', 1), ('B3', 1), ('D4', .8)], 'trombone', .38, .25, .4)
n(115, 'violins_pizz', 'C5', .5, .5)
# 116-126 : la politique, basson sournois ; cuivres graves sur les deux vetos
bt = lambda sec: sec / B
for i, c in enumerate(['Am', 'Dm', 'Am', 'E7', 'Am']):
    r, q, up = CH[c]; b = 116.6 + i * 2; n(b, 'cellos_pizz', S.midi(r) + 12, .6, .5); n(b + 1, 'violas_pizz', up[0], .5, .36, -.2, .7); n(b + 1, 'violins_pizz', up[2], .5, .36, .2, .7)
mel(117.1, [('A3', .5), ('C4', .5), ('E4', 1), (None, .5), ('D4', .5), ('F4', .5), ('D4', 1), (None, .5), ('C4', .5), ('A3', .5), ('E4', 1)], 'bassoon_stac', .5, .1, .75)
for s_, p in ((78.2, 'E2'), (79.51, 'D#2')): [n(bt(s_), k, q, .9, .55, 0, .6) for k, q in (('trombone', p), ('cellos_spic', p))]; n(bt(s_), 'snare', None, .3, .4, 0, .4)
# 127-131 : 1873, c'est oui
oompah(127, ['C', 'G7'], .6); mel(127, [('G4', .5), ('C5', .5), ('E5', .5), ('G5', 1), ('E5', .5), ('G5', 1.2)], 'trumpet_mute', .5, .2, .5); mel(130.2, [(p, .25) for p in 'C5 E5 G5 C6'.split()], 'glockenspiel', .3, .25, .35)
# 131-134 : le krach, tout dégringole
for p in ('E4', 'G4', 'C#5'): n(131.5, 'violins_trem', p, 1.6, .42, -.1, .4)
n(bt(84.04), 'crash', None, 2, .42, 0, .3); [n(bt(84.04), 'cellos_spic', p, .6, .6, 0, .7) for p in ('A2', 'E2')]; mel(bt(84.1), [(p, .2) for p in 'A5 G5 E5 D5 C5 A4 G4 E4'.split()], 'violins_spic', .5, -.2, .6)
# 134-141 : l'oubli ; la musique s'éteint avec la lumière
for i, (p, q) in enumerate([('A2', 'E3'), ('D2', 'A2'), ('E2', 'B2')]): n(134.6 + i * 2, 'cellos', p, 2.1, .4 - i * .04, .05, .5, attack=.3); n(134.6 + i * 2, 'violas', q, 2.1, .3 - i * .03, -.1, .4, attack=.3)
mel(135, [('E4', 1.5), ('C4', .5), ('A3', 1.5), ('F4', 1), ('E4', 1)], 'clarinet', .4, 0, .55)
# 142-153 : 1912, suspense puis découverte
for i in range(3): n(143 + i * 2, 'contrabass_pizz', 'E1' if i == 2 else 'A1', .7, .5); n(144 + i * 2, 'violas_pizz', ['E3', 'G#3', 'B3'][i], .5, .4)
for p in ('E4', 'G#4', 'B4'): n(146, 'violins_trem', p, 2.9, .34, -.1, .35, attack=1.2)
for p in ('A3', 'C#4', 'E4', 'A4'): n(150.2, 'violins', p, 3, .38, -.1, .42, attack=.5)
for p in ('A2', 'E3'): n(150.2, 'cellos', p, 3, .4, .1, .45, attack=.4)
mel(150.4, [(p, .33) for p in 'E5 A5 C#6 E6 C#6 A5'.split()], 'harp', .4, .2, .5)
# 153-163 : aujourd'hui, le thème du début passe en majeur
for i, c in enumerate(['C', 'G7', 'C', 'F', 'C']):
    r, q, up = CH[c]; b = 153.4 + i * 2; n(b, 'contrabass_pizz', r, .7, .55); n(b + 1, 'contrabass_pizz', q, .7, .48); [n(b + k, 'upright', p, .4, .38, -.15, .5) for k in (.5, 1.5) for p in up]; n(b + 1, 'woodblock', None, .2, .22, .3, .25); n(b + .5, 'shaker', None, .2, .2, -.3, .22)
mel(153.9, [('G4', .5), ('C5', .5), ('E5', 1), (None, .5), ('D5', .5), ('F5', .5), ('D5', 1), ('E5', .5), ('G5', 1.5), (None, .5), ('A5', .5), ('F5', .5), ('C5', 1)], 'clarinet_stac', .55, -.1, .75)
mel(bt(102.1), [(p, .25) for p in 'C5 E5 G5 C6 E6'.split()], 'harp', .42, .2, .5)
# 163-167 : « c'est là que tout a commencé », vraie cadence, puis le thème repart
for p in ('F3', 'A3', 'C4'): n(162.9, 'violins', p, 1.3, .4, -.1, .45, attack=.2)
for p in ('G3', 'B3', 'F4'): n(164.1, 'violins', p, 1.5, .42, -.1, .45, attack=.2)
n(162.9, 'cellos', 'F2', 1.3, .42, .1, .5, attack=.2); n(164.1, 'cellos', 'G2', 1.5, .42, .1, .5, attack=.2)
for p in ('C3', 'G3', 'E4', 'C5'): n(bt(104.45), 'upright', p, 1.5, .6, 0, .8); n(bt(104.45), 'violins', S.midi(p) + 12 if p != 'C3' else 'C4', 1.5, .36, -.1, .4, attack=.1)
n(bt(104.45), 'glockenspiel', 'C6', 1.5, .3, .2, .35); n(bt(104.45), 'contrabass_pizz', 'C2', 1.2, .6)
def wrap(x):   # la queue de réverbération retombe sur le début : la boucle ne s'entend pas
    y = x[:N].copy(); t = x[N:N + N]; y[:len(t)] += t; return y
mus = S.render(EV, DUR + TAIL, master=False); mus = S.room(mus, .32, .2)
hush = np.ones(N + int(TAIL * SR), np.float32)
def mute(a, b, f=.08): t = np.arange(len(hush)) / SR; return 1 - np.clip(np.minimum((t - a) / f, (b - t) / .02), 0, 1)
hush *= mute(28.95, 29.45) * mute(88.75, 89.75, .4) * mute(94.0, 94.33); mus = wrap(mus * hush[:, None])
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
    elif k == 'pick': d = .16; u = F.t_(d); put(F.norm(sum(w * np.sin(2 * np.pi * f * u) * np.exp(-u / q) for f, w, q in [(2150, .5, .03), (3480, .3, .018), (310, .6, .02)]) + F.bp(F.noise(d), 500, 3500) * np.exp(-u / .018)), t, .1 * g, .15)
    elif k == 'fan':
        d = e['d']; u = F.t_(d); r = 4 + 15 * (u / d) ** 1.6; ph = 2 * np.pi * np.cumsum(r) / SR; x_ = F.bp(F.noise(d), 120, 1400) * (.45 + .55 * np.maximum(0, np.sin(ph)) ** 2) + .25 * np.sin(2 * np.pi * np.cumsum(45 + 50 * u / d) / SR); put(F.norm(x_ * (u / d) ** .8 * np.minimum((d - u) / .2, 1)), t, .24, -.15)
    elif k in ('gust', 'suck'):
        d = e['d']; u = F.t_(d); z_ = u / d if k == 'gust' else 1 - u / d; lo = F.bp(F.noise(d), 250, 1100); hi_ = F.bp(F.noise(d), 1100, 4800); m_ = np.sin(np.pi * np.clip(z_, 0, 1)) ** .8; x_ = (lo * (1 - .6 * z_) + hi_ * .8 * z_) * m_
        if k == 'suck': x_ = (lo * (1 - u / d) + hi_ * (u / d) ** 1.5) * np.minimum(u / .1, 1) * (1 - np.clip((u - d + .05) / .05, 0, 1))
        put(F.norm(x_), t, .3)
    elif k == 'carin': d = .9; u = F.t_(d); put(F.norm(F.lp(F.brown(d), 420) * np.sin(np.pi * u / d)), t, .2); put(wood(.2, 140), t + .8, .2)
    elif k == 'clunk': put(wood(.25, 105), t, .32); put(S.note('glockenspiel', 'C5', .2, .25), t, .06)
    elif k == 'hooves': [put(tock(300 + 90 * (q % 2), .08), t + q * .17 + (q % 2) * .04, .1, pan) for q in range(5)]
    elif k == 'neigh': d = .7; u = F.t_(d); f = 900 - 420 * u / d + 70 * np.sin(2 * np.pi * 13 * u); ph = 2 * np.pi * np.cumsum(f) / SR; put(F.bp(F.norm((np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * np.sin(np.pi * u / d) + .2 * F.noise(d) * np.sin(np.pi * u / d)), 500, 4000), t, .05, .3)
    elif k == 'ding': put(S.note('glockenspiel', 'G6', 1.0, .5), t, .24, .1)
    elif k == 'muffled': put(F.lp(F.norm(F.noise(.25) * np.exp(-F.t_(.25) / .05)), 260), t, .5, -.2); put(F.lp(tock(140, .15), 400), t + .2, .2, .1)
    elif k == 'snore': d = 1.2; u = F.t_(d); put(F.norm(F.bp(F.noise(d), 120, 700) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 34 * u))) * np.sin(np.pi * u / d) ** 2), t, .05, .35)
    elif k == 'doors': put(F.creak(1), t, .12); put(F.norm(F.lp(F.brown(1.0), 300) * np.sin(np.pi * F.t_(1.0))), t, .16); put(wood(.3, 80), t + 1.0, .3)
    elif k == 'crystal': [put(S.note('glockenspiel', 84 + int(R.integers(0, 16)), .5, .25), t + q * .05 + R.uniform(0, .03), .07, R.uniform(-.5, .5)) for q in range(9)]
    elif k == 'chord': [put(S.note('upright', p, 1.0, .55), t + q * .03, .12, -.3) for q, p in enumerate(('C4', 'E4', 'G4', 'C5'))]
    elif k == 'water': d = e['d']; u = F.t_(d); put(F.norm(F.bp(F.noise(d), 900, 5500) * (.7 + .3 * np.sin(2 * np.pi * 5.3 * u) * np.sin(2 * np.pi * 1.7 * u)) * np.minimum(u / .3, 1) * np.minimum((d - u) / .6, 1)), t, .05, .25)
    elif k == 'plop': d = .16; u = F.t_(d); put(F.norm(np.sin(2 * np.pi * (420 * u + 2600 * u * u)) * np.exp(-u / .04)), t, .2, .25)
    elif k == 'straw': d = e['d']; u = F.t_(d); put(F.norm(F.bp(F.noise(d), 350, 2400) * (.35 + .65 * (np.sin(2 * np.pi * (17 * u + 9 * u * u)) > 0)) * np.minimum(u / .08, 1) * np.minimum((d - u) / .1, 1)), t, .17)
    elif k == 'coin': put(S.note('glockenspiel', 'B6', .4, .5), t, .14, .2); put(S.note('glockenspiel', 'E7', .8, .5), t + .08, .14, .2)
    elif k == 'crowd': d = e['d']; u = F.t_(d); put(F.norm(sum(F.bp(F.noise(d), a_, a_ * 1.5) * (.5 + .5 * np.sin(2 * np.pi * R.uniform(2, 5) * u + R.uniform(0, 6))) for a_ in (260, 420, 680, 1050)) * np.minimum(u / .5, 1) * np.minimum((d - u) / .5, 1)), t, .05)
    elif k == 'barrel': put(wood(.3, 78 + R.random() * 20), t + .2, .2)
    elif k == 'shot': put(F.norm(F.noise(.12) * np.exp(-F.t_(.12) / .014)), t - .02, .16); put(S.note('glockenspiel', 'A5', .3, .3), t + .03, .1)
    elif k == 'brick': put(wood(.14, 190 + R.random() * 60), t + .1, .17, R.uniform(-.3, .3))
    elif k == 'horn': [put(F.norm(F.lp(np.sign(np.sin(2 * np.pi * 233 * F.t_(.16))) + np.sign(np.sin(2 * np.pi * 294 * F.t_(.16))), 1400) * np.sin(np.pi * F.t_(.16) / .16) ** .4), t + o, .05, .35) for o in (0, .24)]
    elif k == 'break': put(wood(.5, 58), t, .5); put(F.norm(F.bp(F.noise(.9), 180, 3800) * np.exp(-F.t_(.9) / .2)), t, .3); [put(wood(.12, 150 + R.random() * 160), t + .08 + R.random() * .7, .13, R.uniform(-.4, .4)) for _ in range(14)]
    elif k == 'shimmer': [put(S.note('glockenspiel', p, 1.2, .25), t + q * .09, .1, .3 - q * .1) for q, p in enumerate(('A5', 'C#6', 'E6', 'A6'))]
    elif k == 'rame':
        d = e['d']; u = F.t_(d); q = u / d; v_ = 1 - q if not e.get('out') else q; x_ = F.lp(F.brown(d), 500) * 1.2 + F.bp(F.noise(d), 700, 2600) * .35 * v_ + .10 * np.sin(2 * np.pi * np.cumsum(260 + 700 * v_) / SR) * v_; put(F.norm(x_ * np.minimum(u / .25, 1) * np.minimum((d - u) / .3, 1)), t, .26)
    elif k == 'stamp': put(F.thump(1, 110), t, .3); put(tock(240), t, .22)
    elif k == 'sign': put(tock(260), t, .13); put(tock(330), t + .09, .07)
# ambiances très basses
def amb(a, b, x, g):
    d = b - a; t = F.t_(d); put(F.norm(x[:len(t)]) * np.minimum(t / .8, 1) * np.minimum((d - t) / .8, 1), a, g)
amb(11.9, 23.2, F.bp(F.noise(11.4), 250, 1200), .016); amb(33, 43.5, F.lp(F.brown(10.6), 170), .05); amb(44.5, 56, F.bp(F.noise(11.6), 300, 900), .01); amb(85, 89.6, F.lp(F.brown(4.7), 200), .045); amb(97, 103.2, F.bp(F.noise(6.3), 250, 900), .012)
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
for a in range(0, 105, 8): m = slice(a * SR, min(N, (a + 7) * SR)); print(a, 'mus', db(rms(mus[m].mean(1))), 'fx', db(rms(fxd[m].mean(1))), 'voix', db(rms(v[m])))
if len(sys.argv) > 4: sf.write(sys.argv[4], (mus * .8).astype(np.float32), SR); sf.write(sys.argv[4].replace('mus', 'fx'), (fxd).astype(np.float32), SR)
