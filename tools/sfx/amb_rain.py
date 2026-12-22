"""The rain and thunder of rainy raids (src/efc/96c-efc-loya-weather.js): builds the pack amb_rain from one ElevenLabs take (rain) and the
engine's own two thunder takes (Tephra's, pack amb_tephra, CC0), copied as they are.

Usage (from the repository root): python3 tools/sfx/amb_rain.py [downloaded rain take, 30 s stereo MP3]
Without a take the rain stays as it is and only the thunder is copied. Writes assets/sfx/amb_rain/*.mp3 and meta.json, and its source in assets/sfx/credits.json.
"""
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import common as C  # noqa: E402

PACK, SRC, KEY = 'amb_rain', 'elevenlabs-loya-rain', 'lx_rain'
FLOW, GEN = 'https://elevenlabs.io/app/flows/gOK8q3i7J5epTObc915E', 'qkFAeUW3FrvG7OQqz0Nq'


def shape(x):
    """The take is mostly rumble: its lows come down, its patter (1.5 kHz and up) comes forward."""
    f = np.fft.rfftfreq(len(x), 1 / C.SR)
    r, h = (f / 260) ** 2, (f / 1800) ** 2
    return np.fft.irfft((np.fft.rfft(x, axis=0).T * (r / np.sqrt(1 + r * r)) * (1 + 2.2 * h / (1 + h))).T, len(x), axis=0)


def rain(take, folder):
    x = shape(C.load(take, mono=False))
    x = C.norm_rms(C.loopify(x[2 * C.SR:16 * C.SR], 2.0), -20, -3)
    rate, quality = encoder.enc_of(PACK)
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / f'{KEY}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(C.SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', str(wav)],
                       check=True, input=x.astype(np.float32).tobytes())
        encoder.encode(wav, folder / f'{KEY}.mp3', rate, quality)
        return dict(rate=rate, s={KEY: encoder.meta_of(wav)})


def main():
    if len(sys.argv) > 2: sys.exit(__doc__)
    folder = encoder.OUT / PACK
    folder.mkdir(parents=True, exist_ok=True)
    meta = rain(sys.argv[1], folder) if len(sys.argv) == 2 else json.loads((folder / 'meta.json').read_text())
    tephra = json.loads((encoder.OUT / 'amb_tephra' / 'meta.json').read_text())
    if tephra['rate'] != meta['rate']: sys.exit('amb_tephra and amb_rain are not at the same rate')
    path = encoder.OUT / 'credits.json'
    ledger = json.loads(path.read_text(encoding='utf-8'))
    ledger['sources'][SRC] = dict(nom='Rain of rainy raids', auteur='ElevenLabs for Liberation of Yantis', licence='ElevenLabs generated-output terms', url=FLOW,
                                  preuve='Roadmap W5, 22 December 2026, under Vincent\'s choice of self-made synths and some ElevenLabs work (S83). Sound Effects v3, prompt: steady moderate rain falling on stone paving in an open street')
    sons = [e for e in ledger['sons'] if e['pack'] != PACK]
    sons.append(dict(id=KEY, pack=PACK, source=SRC, fichier='rain.mp3', detail=f'generation {GEN}; lows cut, patter raised, looped, RMS -20 dBFS'))
    for old in ('a_thunder-1', 'a_thunder-2'):
        new = old.replace('a_', 'lx_')
        shutil.copyfile(encoder.OUT / 'amb_tephra' / f'{old}.mp3', folder / f'{new}.mp3')
        meta['s'][new] = tephra['s'][old]
        row = next(e for e in sons if e['pack'] == 'amb_tephra' and e['id'] == old)
        sons.append(dict(row, id=new, pack=PACK))
    ledger['sons'] = sons
    (folder / 'meta.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
