"""Add the S52 escalating radio chatter (ElevenLabs, 11 December 2026) to the bark voice pack (assets/sfx/barks).

Usage (from the repository root):
  python3 tools/sfx/c52_radio_chatter.py <download folder>

The download folder holds urls.tsv (row, take, session, generation, duration, url; written when the takes were made) and the raw
takes as raw/r<row>_t<take>.mp3. Raw takes stay out of git. The lines (exchange, line, speaker, English, prompt in the older bark language; S57 re-records them in Imperial) are in
docs/audio/c52/plan.json; the English text the player decodes lives in src/efc/50b-efc-radio-chatter.js.

Each plan row <exchange>, <line> becomes the bank radio_<exchange>_<line> with takes -1 and -2, mastered through
tools/sfx/radio_far.py like the lost-contact calls (a distant, garbled transmission at -28 LUFS). The script merges into the pack
meta.json, docs/audio/c16 (manifest, durations) and the elevenlabs-c16 ledger entries in assets/sfx/credits.json.
"""
import argparse
import csv
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import c16_barks as c16  # noqa: E402
import c21_recovery as c21  # noqa: E402
import radio_far  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/nvhUBGkzJGHQwF44hD4b'
PACK = 'barks'
PLAN = encoder.ROOT / 'docs' / 'audio' / 'c52' / 'plan.json'
VOICES = {'actual': 'Rich (Actual)', 'unit': 'Akh (Wardens)', 'spotter': 'Q. Patrick (spotter)', 'shield': 'Joe (shield lead)'}
EXPECTED_TAKES = 92


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('download', type=pathlib.Path)
    folder = parser.parse_args().download
    plan = json.loads(PLAN.read_text(encoding='utf-8'))
    with open(folder / 'urls.tsv', newline='', encoding='utf-8') as f:
        takes = list(csv.DictReader(f, delimiter='\t'))
    if len(takes) != EXPECTED_TAKES:
        raise ValueError(f'Expected {EXPECTED_TAKES} takes, found {len(takes)}')
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    src = ledger['sources'][c16.SOURCE]
    if FLOW not in src['preuve']:
        src['preuve'] += f'. S52 escalating radio chatter (11 December 2026, owner request): flow {FLOW}'
    manifest_path, dur_path = c16.DOCS / 'manifest.json', c16.DOCS / 'durations.csv'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    with open(dur_path, newline='', encoding='utf-8') as f:
        durations = list(csv.DictReader(f))
    new_keys, entries, rows_out, dur_out, trims = set(), [], [], [], []
    for t in sorted(takes, key=lambda t: (int(t['row']), int(t['take']))):
        exchange, line, speaker, _english, prompt = plan[int(t['row'])]
        key = f"radio_{exchange}_{line}-{t['take']}"
        raw = folder / 'raw' / f"r{t['row']}_t{t['take']}.mp3"
        wav = c16.MASTERS / f'{key}.wav'
        seconds = radio_far.master(raw, wav, int(t['take']) * 7919 + sum(map(ord, key)))
        mp3 = encoder.OUT / PACK / f'{key}.mp3'
        trim = c21.encode_capped(wav, mp3, rate, quality)
        if trim:
            trims.append((key, trim))
        meta['s'][key] = encoder.meta_of(wav)
        new_keys.add(key)
        entries.append(dict(id=key, pack=PACK, source=c16.SOURCE, fichier=t['generation'], detail=prompt))
        rows_out.append(dict(cue=f"radio_{exchange}_{line}_{t['take']}", id=t['generation'], session=t['session'],
                             voice=VOICES[speaker], prompt=prompt, credits=0))
        dur_out.append(dict(cue=f"radio_{exchange}_{line}_{t['take']}", id=t['generation'], key=key, duration=f'{seconds:.3f}',
                            lufs=f'{c16.loudness(wav):.1f}', peak=f'{c21.true_peak(mp3):.1f}'))
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    ledger['sons'] = [e for e in ledger['sons'] if not (e['source'] == c16.SOURCE and e['id'] in new_keys)] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    ids = {row['id'] for row in rows_out}
    manifest = [m for m in manifest if m['id'] not in ids] + rows_out
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    durations = [d for d in durations if d['key'] not in new_keys] + dur_out
    with open(dur_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['cue', 'id', 'key', 'duration', 'lufs', 'peak'])
        writer.writeheader()
        writer.writerows(sorted(durations, key=lambda d: d['key']))
    print(f'{len(entries)} takes written; peak trims:', ', '.join(f'{k} {t:+.1f} dB' for k, t in trims) or 'none')


if __name__ == '__main__':
    main()
