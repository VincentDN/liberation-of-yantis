"""Walkie-talkie key beeps and power-on for the enemy radio and listening mode (Vincent, 11 December 2026: "your radio on sound is
weak, replace them with these actual cc0 walkie talkie sounds mixing in an in and out pattern").

Usage (from the repository root):
  python3 tools/sfx/c52_radio_beeps.py [folder]   (default assets-incoming/radio-beeps, not committed)

Vincent simplified it the same night: one in sound and one out sound, the rest deprecated (power-on 70107 and radio beep 170608
dropped). The folder holds the Freesound files he supplied (CC0 by his word; freesound.org is not reachable from the cloud to check).
Keys in pack barks:
  radio_key_in-1     key-up: 701326 sef7 "walkie-talkie famous beep"
  radio_key_out-1    key-down: 732209 soundbitersfx "walkie-talkie beep"
Each cut is trimmed to its sound, made mono 48 kHz, faded at both ends and set to -20 LUFS (true peak capped like the other packs).
The script merges into the pack meta.json and writes the sources and entries in assets/sfx/credits.json.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import c16_barks as c16  # noqa: E402
import c21_recovery as c21  # noqa: E402

PACK = 'barks'
TARGET_LUFS = -20.0
SOURCES = {
    'fs-soundbitersfx-732209': ('« Walkie Talkie Beep » (freesound 732209)', 'soundbitersfx', 732209),
    'fs-sef7-701326': ('« Walkie talkie famous beep » (freesound 701326)', 'sef7', 701326),
}
DEPRECATED = ['radio_on-1', 'radio_key_in-2', 'radio_key_out-2'], ['fs-justinbw-70107', 'fs-kijadzel-170608']
# key: (file, source, start s, end s or None)
CUTS = {
    'radio_key_in-1': ('701326__sef7__walkie-talkie-famous-beep.wav', 'fs-sef7-701326', 0.0, None),
    'radio_key_out-1': ('732209__soundbitersfx__walkie-talkie-beep.wav', 'fs-soundbitersfx-732209', 0.0, None),
}
TRIM = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.005,'
        'areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,'
        'afade=t=in:d=0.004,areverse,afade=t=in:d=0.02,areverse')


def main():
    folder = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else encoder.ROOT / 'assets-incoming' / 'radio-beeps'
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    old_keys, old_sources = DEPRECATED
    for key in old_keys:
        meta['s'].pop(key, None)
        (encoder.OUT / PACK / f'{key}.mp3').unlink(missing_ok=True)
    for sid in old_sources:
        ledger['sources'].pop(sid, None)
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in old_keys]
    for sid, (nom, author, num) in SOURCES.items():
        ledger['sources'][sid] = dict(nom=nom, auteur=author, licence='CC0 1.0', url=f'https://freesound.org/s/{num}/',
                                      preuve='Supplied by the owner as CC0 on 11 December 2026 (LoYa radio beeps); '
                                             'the Freesound page could not be opened from the cloud to confirm.')
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        for key, (name, sid, start, end) in CUTS.items():
            cut = ['-ss', f'{start:.3f}'] + (['-to', f'{end:.3f}'] if end else [])
            mid, wav = pathlib.Path(tmp) / f'{key}.wav', c16.MASTERS.parent / 'beeps' / f'{key}.wav'
            wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', *cut, '-i', str(folder / name), '-ac', '1', '-ar', '48000', '-af', TRIM,
                            '-c:a', 'pcm_f32le', str(mid)], check=True)
            gain = 0.0
            for _ in range(2):
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mid), '-af',
                                f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=1:release=30:level=0', '-c:a', 'pcm_s24le', str(wav)],
                               check=True)
                gain += TARGET_LUFS - c16.loudness(wav)
            c21.encode_capped(wav, encoder.OUT / PACK / f'{key}.mp3', rate, quality)
            meta['s'][key] = encoder.meta_of(wav)
            entries.append(dict(id=key, pack=PACK, source=sid, fichier=name, detail='walkie-talkie beep, trimmed and levelled'))
    keys = {e['id'] for e in entries}
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(entries), 'beeps written:', ', '.join(sorted(keys)))


if __name__ == '__main__':
    main()
