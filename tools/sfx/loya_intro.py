"""The friend's whispers in "This is Yantis" (src/efc/97d-efc-loya-intro.js): builds the pack loya_intro from two ElevenLabs takes.

Voice: "Panagiotis" from the ElevenLabs voice library, eleven_v4, whispered. The words are the anthem language's first two lines (YANTIS.md).

Usage (from the repository root): python3 tools/sfx/loya_intro.py <folder with the downloaded takes, ghuro.mp3 and yalla.mp3>
Writes assets/sfx/loya_intro/*.mp3 and meta.json, and its source in assets/sfx/credits.json.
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

PACK, SRC = 'loya_intro', 'elevenlabs-loya-intro'
FLOWS = 'https://elevenlabs.io/app/flows/KTj4r2LaamH2NpX88Bnx'
# bank -> (file, line, generation id)
TAKES = {
    'li_ghuro': ('ghuro.mp3', 'Ghuro, semta Ballarat.', 'esM2jdjmPU8859Q1P7cU'),
    'li_yalla': ('yalla.mp3', 'Yalla, yalla.', 'iKBs95f61SREtv2mmlyf'),
}


def main():
    if len(sys.argv) != 2: sys.exit(__doc__)
    src, folder = pathlib.Path(sys.argv[1]), encoder.OUT / PACK
    rate, quality = encoder.enc_of(PACK)
    folder.mkdir(parents=True, exist_ok=True)
    meta, sounds = {}, []
    with tempfile.TemporaryDirectory() as tmp:
        for bank, (name, line, gen) in TAKES.items():
            x = C.norm_rms(C.fade(C.trim(C.load(src / name), -40, 0.03), 0.01, 0.12), -23, -2)
            wav = pathlib.Path(tmp) / f'{bank}-1.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(C.SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s24le', str(wav)],
                           check=True, input=np.asarray(x).astype(np.float32).tobytes())
            encoder.encode(wav, folder / f'{bank}-1.mp3', rate, quality)
            meta[f'{bank}-1'] = encoder.meta_of(wav)
            sounds.append(dict(id=f'{bank}-1', pack=PACK, source=SRC, fichier=name, detail=f'"{line}", generation {gen}; trimmed, levelled, faded'))
    (folder / 'meta.json').write_text(json.dumps(dict(rate=rate, s=meta), separators=(',', ':')) + '\n')
    path = encoder.OUT / 'credits.json'
    ledger = json.loads(path.read_text(encoding='utf-8'))
    ledger['sources'][SRC] = dict(nom='This is Yantis, whispers', auteur='ElevenLabs for Liberation of Yantis', licence='ElevenLabs generated-output terms', url=FLOWS,
                                  preuve='Vincent asked for the whispers from ElevenLabs on 22 December 2026. Voice "Panagiotis" (library), eleven_v4, tags [whispers] [urgently]')
    ledger['sons'] = [e for e in ledger['sons'] if e['pack'] != PACK] + sounds
    path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
