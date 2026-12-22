"""S83 (22 December 2026): the sounds the bought libraries were meant to bring, made in-house. Builds the pack loya_field.

Two kinds of sound:
- ElevenLabs Sound Effects v3 takes (flow https://elevenlabs.io/app/flows/shXSL9EQN8DurI1RgGRy, generation ids in TAKES), trimmed, levelled
  and faded here;
- our own: assembled and synthesized from recordings already in the repository (CC0 Free Firearm Sound Library shots, the C21 AK takes, the
  engine's blasts) with numpy: the suppressed AK, the blast at middle distance and the distant firefights.

Usage (from the repository root): python3 tools/sfx/loya_field.py <folder with the downloaded takes, named <bank>-<n>.mp3>
Writes assets/sfx/loya_field/*.mp3 and meta.json, and the two ledger sources in assets/sfx/credits.json. Deterministic.
Played by src/efc/97-efc-loya-sounds.js.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import common as C  # noqa: E402
from c21_recovery import encode_capped  # noqa: E402

PACK = 'loya_field'
SFX = encoder.OUT
SR = C.SR
FLOW = 'https://elevenlabs.io/app/flows/shXSL9EQN8DurI1RgGRy'
SRC_EL, SRC_OWN = 'elevenlabs-loya-field', 'loya-field-own'

# bank -> (kept length in s, fade out in s, prompt gist, generation ids in take order)
TAKES = {
    'fire_burst': (1.76, 0.4, 'petrol bomb igniting, whoosh', ['UlIp8vEVt3dmZOUaeKvP', 'VJs6AzabhZGMNFvhsHv6']),
    'car': (0.6, 0.2, 'single bullet punching through a car door', ['0wrWRWpG87IVqkISLrsa', 'rRyERRxiOvfji3TRYQDj', 'asof2qoRVPmRrjDWruUn', 'fIN3vaIwBUZUCmn5sidu']),
    'sand': (0.5, 0.2, 'single bullet hitting a full sandbag', ['icq9zMTtuopghoabPEVm', 'oIxPP9d0UBqVfuREgnSF', 'fDDAenKearDiASX2jS3m', '1SwBccrv9Gb0iS49o3rf']),
    'plate': (0.4, 0.12, 'one step of a soldier in a heavy plate carrier', ['oxDQm5ZzMIId3OgrnbYe', 'OqO0XpNSiaSFA80endDN', 'jcTQLHiF69eCElBGgy6R', 'Xnf55Yn9SIzTOqacEpTw']),
    'cloth': (0.55, 0.2, 'canvas jacket and chest rig dropping into a crouch', ['1dloUgcubrdY8jHDK4tN', 'G6uBtEJXIoxW5qLU4hvX', 'tTUbr5xo0IZCbDWyazq2', 'mitUK0LuhgnGSRdeNcEm']),
    'blast_in': (2.6, 0.6, 'hand grenade exploding inside a concrete room', ['dhwhMlTniKIkqskRF4Tr', 'Ny7ZLNbQIzaM9rln9jKn']),
    'war_boom': (5.0, 1.0, 'artillery shell landing far away behind hills', ['btQzQPACghqog4g2Dz6j', 'qGqJHSiENBDENQ8ryqZS']),
}


def lp(x, hz, poles=2):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) / np.sqrt(1 + (f / hz) ** (2 * poles)), len(x))


def hp(x, hz, poles=2):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    r = (f / hz) ** poles
    return np.fft.irfft(np.fft.rfft(x) * r / np.sqrt(1 + r * r), len(x))


def decay(x, hold, tau):
    t = np.arange(len(x)) / SR
    return x * np.where(t < hold, 1, np.exp(-(t - hold) / tau))


def rms(x):
    return float(np.sqrt(np.mean(x ** 2)))


def fire_loop(raw):
    """Rumble and flutter as generated, crackles lifted a little, looped to the sample, bed level (RMS -20 dBFS)."""
    x = hp(raw, 45) + 0.8 * hp(raw, 2500)
    return C.norm_rms(C.loopify(x[int(0.3 * SR):int(7.7 * SR)], 0.8), -20, -3)


def smoke(raw):
    """The take's hiss sits 45 dB under its fuse pop: the pop keeps the peak, the hiss is raised to -24 dBFS and swells in."""
    pop = decay(raw[:int(0.3 * SR)], 0.03, 0.05)
    hiss = lp(raw[int(0.35 * SR):int(5.6 * SR)], 5000, 1)
    air = np.random.default_rng(8309).standard_normal(len(hiss))  # our own low hiss under it: the take alone is all top
    air = hp(lp(air, 1600, 1), 350)
    hiss = hiss / rms(hiss) + 0.9 * air / rms(air)
    hiss = hiss * (10 ** (-24 / 20) / rms(hiss[:int(3 * SR)]))
    hiss = C.fade(np.clip(hiss, -0.35, 0.35), 0.25, 2.2, 1.5)
    return C.mix((C.norm(pop, -4), 0, 1), (hiss, 0.05, 1))


def sup_ak(n, mech):
    """A suppressed AK is a low thump, a gas puff and the action: the open AK take low-passed and cut short, the engine's suppressed
    crack with its harsh top taken off, and the ElevenLabs take for the bolt and gas after it."""
    body = C.trim(C.load(SFX / 'realism_fire' / f'c21_g3-{n}.mp3'), -20, 0.001)[:int(0.5 * SR)]
    body = C.norm(decay(hp(lp(body, 700), 90), 0.03, 0.045), 0)
    crack = C.trim(C.load(SFX / 'armes' / f'g_sup_rifle_pov-{(n - 1) % 3 + 1}.mp3'), -30)
    crack = C.norm(lp(crack, 3800), 0)
    puff_rng = np.random.default_rng(8300 + n)
    puff = puff_rng.standard_normal(int(0.35 * SR))
    puff = C.norm(decay(hp(lp(puff, 2200), 300), 0.012, 0.05), 0)
    tail = C.norm(C.fade(hp(mech, 250)[:int(0.6 * SR)], 0, 0.3), 0)
    x = C.mix((body, 0, 0.5), (crack, 0, 0.7), (puff, 0.002, 0.55), (tail, 0.03, 0.22))
    return C.fade(np.tanh(1.3 * C.norm(x, 0)), 0.0005, 0.2)


def blast_mid(n):
    """35 to 110 m: the close blast with its crack softened by the air, running into the far blast's roll."""
    near = C.load(next(SFX.glob(f'*/x_near-{n}.mp3')))
    far = C.load(next(SFX.glob(f'*/x_far-{n}.mp3')))
    return C.fade(C.mix((decay(lp(near, 1500), 0.25, 0.3), 0, 0.75), (far, 0.06, 0.75)), 0.001, 0.6)


def war_burst(shots, seed, dur):
    """Rifle and machine-gun fire a few hundred metres off: very-far recordings on a gun's own rhythm, blurred by a long open-air roll.
    shots: (start s, rounds, rounds per minute, take number, gain)."""
    rng = np.random.default_rng(seed)
    dry = np.zeros(int(dur * SR))
    for at, rounds, rpm, take, gain in shots:
        one = C.load(SFX / 'realism_fire' / f'g_vfar_rifle-{take}.mp3')
        one = C.norm(lp(C.trim(one, -30), 1500), 0)
        for i in range(rounds):
            k = int((at + i * 60 / rpm + rng.normal(0, 0.004)) * SR)
            if k >= len(dry): break
            seg = one[:len(dry) - k]
            dry[k:k + len(seg)] += seg * gain * rng.uniform(0.75, 1)
    n = int(1.8 * SR)
    ir = lp(rng.standard_normal(n), 900) * np.exp(-np.arange(n) / SR / 0.45) * np.clip(np.arange(n) / SR / 0.05, 0, 1)
    size = len(dry) + n
    wet = np.fft.irfft(np.fft.rfft(dry, size) * np.fft.rfft(ir, size), size)[:len(dry)]
    return C.fade(C.norm(dry, 0) * 0.55 + C.norm(wet, 0) * 0.45, 0.002, 0.9)


BURSTS = [
    ([(0.05, 4, 620, 1, 1.0), (1.3, 3, 620, 1, 0.9)], 3.4),
    ([(0.05, 11, 700, 11, 0.8), (1.9, 6, 700, 11, 0.7)], 4.6),
    ([(0.05, 1, 60, 2, 1.0), (0.75, 1, 60, 2, 0.9), (1.7, 5, 640, 3, 0.7)], 4.0),
    ([(0.05, 3, 800, 3, 0.8), (0.65, 4, 600, 1, 1.0), (1.8, 2, 100, 2, 0.8), (2.5, 7, 680, 11, 0.6)], 5.0),
]


def main():
    if len(sys.argv) != 2: sys.exit(__doc__)
    src = pathlib.Path(sys.argv[1])
    out, el, own = {}, {}, {}
    for bank, (dur, fout, _, gens) in TAKES.items():
        for n, gen in enumerate(gens, 1):
            x = C.trim(C.load(src / f'{bank}-{n}.mp3'), -26, 0.004)
            out[f'lx_{bank}-{n}'] = C.norm(C.fade(x[:int(dur * SR)], 0.001, fout), -1)
            el[f'lx_{bank}-{n}'] = (f'{bank}-{n}.mp3', f'generation {gen}; trimmed, levelled, faded')
    out['lx_fire_loop-1'] = fire_loop(C.load(src / 'fire_loop-1.mp3'))
    el['lx_fire_loop-1'] = ('fire_loop-1.mp3', 'generation ilvdirtExxfJIhQCQAkH; looped, crackles lifted, RMS -20 dBFS')
    out['lx_smoke-1'] = C.norm(smoke(C.load(src / 'smoke-1.mp3')), -3)
    el['lx_smoke-1'] = ('smoke-1.mp3', 'generation kew4dwrHXJtjI7skWwQN; hiss raised under the fuse pop')
    mech = C.load(src / 'sup_ak-2.mp3')
    for n in (1, 2, 3, 4):
        out[f'lx_sup_ak-{n}'] = C.norm(sup_ak(n, mech), -1)
        own[f'lx_sup_ak-{n}'] = (f'realism_fire/c21_g3-{n}.mp3', 'low-passed AK take, engine suppressed crack, synthesized gas puff, bolt from ElevenLabs generation N4eWXMcpPiyzgWT4CecI')
    for n in (1, 2):
        out[f'lx_blast_mid-{n}'] = C.norm(blast_mid(n), -1)
        own[f'lx_blast_mid-{n}'] = (f'x_near-{n}.mp3, x_far-{n}.mp3', "the engine's close and far blasts joined for 35 to 110 m")
    for n, (shots, dur) in enumerate(BURSTS, 1):
        out[f'lx_war_burst-{n}'] = C.norm(war_burst(shots, 8310 + n, dur), -1)
        own[f'lx_war_burst-{n}'] = ('realism_fire/g_vfar_rifle-1, 2, 3, 11.mp3', 'very-far recordings sequenced as bursts, with a synthesized open-air roll')

    rate, quality = encoder.enc_of(PACK)
    folder = SFX / PACK
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob('*.mp3'): old.unlink()
    meta = {}
    with tempfile.TemporaryDirectory() as tmp:
        for key, x in sorted(out.items()):
            wav = pathlib.Path(tmp) / f'{key}.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s24le', str(wav)],
                             check=True, input=x.astype(np.float32).tobytes())
            if key.startswith('lx_fire_loop'): encoder.encode(wav, folder / f'{key}.mp3', rate, quality)
            else: encode_capped(wav, folder / f'{key}.mp3', rate, quality)
            meta[key] = encoder.meta_of(wav)
    (folder / 'meta.json').write_text(json.dumps(dict(rate=rate, s=meta), separators=(',', ':')) + '\n')

    path = SFX / 'credits.json'
    ledger = json.loads(path.read_text(encoding='utf-8'))
    prompts = '; '.join(f'{b}: {t[2]}' for b, t in TAKES.items())
    ask = 'Vincent asked for self-made synths and some ElevenLabs work instead of bought libraries on 22 December 2026 (roadmap S83). '
    ledger['sources'][SRC_EL] = dict(nom='S83 field sounds', auteur='ElevenLabs for Liberation of Yantis', licence='ElevenLabs generated-output terms',
                                     url=FLOW, preuve=ask + 'Sound Effects v3, prompts: ' + prompts + '; fire_loop: petrol fire burning; smoke: smoke grenade, fuse pop then hiss')
    ledger['sources'][SRC_OWN] = dict(nom='S83 field sounds, own work', auteur='Liberation of Yantis (generated by tools/sfx/loya_field.py)',
                                      licence='Own work on recordings credited in this ledger', url='tools/sfx/loya_field.py',
                                      preuve=ask + 'Assembled and synthesized by tools/sfx/loya_field.py from files named per sound; their own ledger entries give their terms')
    entries = [dict(id=k, pack=PACK, source=s, fichier=f, detail=d) for s, group in ((SRC_EL, el), (SRC_OWN, own)) for k, (f, d) in sorted(group.items())]
    ledger['sons'] = [e for e in ledger['sons'] if e['pack'] != PACK] + entries
    path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(out)} sounds in {folder}')


if __name__ == '__main__':
    main()
