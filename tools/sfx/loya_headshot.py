"""Import the S42 headshot crunch (ElevenLabs Sound Effects v3, 11 December 2026) into the realism_body pack as loya_hs-<n>.

Usage (from the repository root): python3 tools/sfx/loya_headshot.py take1.mp3 [take2.mp3 ...]

Each take is trimmed of leading silence, peak-levelled to -3 dBFS, faded out over its last 20 ms and encoded like the C21 takes
(encode_capped keeps the MP3 at or under -1 dBTP). Ledger source elevenlabs-loya-headshot in assets/sfx/credits.json.
Flow: https://elevenlabs.io/app/flows/T1eSKGNMnplc8CVSsP1U (generations FQj6CZy5ZKK5jxJN1ixa, OjmixVvZUiXMMfGJpGcl,
Fa91mlIlmMJw3hzf0a70, qVsMWEpZdeDsECdGfAUR). Played by src/efc/45a-efc-loya-headshot.js.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
from c21_recovery import encode_capped  # noqa: E402

PACK = 'realism_body'
SOURCE = 'elevenlabs-loya-headshot'
PROMPT = ('Video game headshot kill confirm: short punchy bone crunch with a sharp metallic tick, dry close-mic, heavy low thump, '
          'under half a second')


def main():
    takes = [pathlib.Path(p) for p in sys.argv[1:]]
    if not takes: sys.exit(__doc__)
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(
        nom='S42 headshot kill crunch', auteur='ElevenLabs for Liberation of Yantis', licence='ElevenLabs generated-output terms',
        url='https://elevenlabs.io/app/flows/T1eSKGNMnplc8CVSsP1U',
        preuve='Vincent asked for a satisfying headshot crunch made with ElevenLabs on 11 December 2026 (roadmap S42). '
               'Sound Effects v3, prompt: ' + PROMPT)
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        for n, src in enumerate(takes, 1):
            key = f'loya_hs-{n}'
            wav = pathlib.Path(tmp) / f'{key}.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-ac', '1', '-ar', '48000', '-af',
                            'silenceremove=start_periods=1:start_threshold=-50dB,areverse,afade=t=in:d=0.02,areverse,'
                            'loudnorm=I=-14:TP=-3:LRA=7,volume=0dB', '-c:a', 'pcm_s24le', str(wav)], check=True)
            encode_capped(wav, encoder.OUT / PACK / f'{key}.mp3', rate, quality)
            meta['s'][key] = encoder.meta_of(wav)
            entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier=src.name, detail='leading silence trimmed, 20 ms fade out, levelled'))
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(entries)} takes encoded into {PACK}')


if __name__ == '__main__':
    main()
