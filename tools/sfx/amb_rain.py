"""The rain of rainy raids (src/efc/96c-efc-loya-weather.js): builds the pack amb_rain from one ElevenLabs take.

Usage (from the repository root): python3 tools/sfx/amb_rain.py <downloaded take, 30 s stereo MP3>
Writes assets/sfx/amb_rain/*.mp3 and meta.json, and its source in assets/sfx/credits.json.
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

PACK, SRC, KEY = 'amb_rain', 'elevenlabs-loya-rain', 'lx_rain'
FLOW, GEN = 'https://elevenlabs.io/app/flows/gOK8q3i7J5epTObc915E', 'qkFAeUW3FrvG7OQqz0Nq'


def shape(x):
    """The take is mostly rumble: its lows come down, its patter (1.5 kHz and up) comes forward."""
    f = np.fft.rfftfreq(len(x), 1 / C.SR)
    r, h = (f / 260) ** 2, (f / 1800) ** 2
    return np.fft.irfft((np.fft.rfft(x, axis=0).T * (r / np.sqrt(1 + r * r)) * (1 + 2.2 * h / (1 + h))).T, len(x), axis=0)


def main():
    if len(sys.argv) != 2: sys.exit(__doc__)
    x = shape(C.load(sys.argv[1], mono=False))
    x = C.norm_rms(C.loopify(x[2 * C.SR:16 * C.SR], 2.0), -20, -3)
    rate, quality = encoder.enc_of(PACK)
    folder = encoder.OUT / PACK
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / f'{KEY}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(C.SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', str(wav)],
                       check=True, input=x.astype(np.float32).tobytes())
        encoder.encode(wav, folder / f'{KEY}.mp3', rate, quality)
        meta = {KEY: encoder.meta_of(wav)}
    (folder / 'meta.json').write_text(json.dumps(dict(rate=rate, s=meta), separators=(',', ':')) + '\n')
    path = encoder.OUT / 'credits.json'
    ledger = json.loads(path.read_text(encoding='utf-8'))
    ledger['sources'][SRC] = dict(nom='Rain of rainy raids', auteur='ElevenLabs for Liberation of Yantis', licence='ElevenLabs generated-output terms', url=FLOW,
                                  preuve='Roadmap W5, 22 December 2026, under Vincent\'s choice of self-made synths and some ElevenLabs work (S83). Sound Effects v3, prompt: steady moderate rain falling on stone paving in an open street')
    ledger['sons'] = [e for e in ledger['sons'] if e['pack'] != PACK] + [dict(id=KEY, pack=PACK, source=SRC, fichier='rain.mp3', detail=f'generation {GEN}; lows cut, patter raised, looped, RMS -20 dBFS')]
    path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
