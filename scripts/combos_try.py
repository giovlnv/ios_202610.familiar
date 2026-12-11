"""Try the current prompt on chosen pairs without touching combos/ or git (prompt tests, e.g. prompt v3).

python3 scripts/combos_try.py <base_url> <out_dir> a-b [a-b ...]
Writes <out_dir>/<a>-<b>.json (or .failed.json with the last answer) and <out_dir>/log.jsonl.
"""
import collections
import json
import sys
import time
from pathlib import Path

from combos_run import OUT, opening, write_pair


def main():
    url, out, pairs = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
    key = (Path.home() / '.config/kaggle-llm/api_key').read_text().strip()
    out.mkdir(parents=True, exist_ok=True)
    openings = collections.Counter(opening(r) for f in OUT.glob('*.json')
                                   if (d := json.loads(f.read_text())).get('by') == 'qwen' for r in d['readings'])
    for p in pairs:
        a, b = p.split('-')
        t0 = time.monotonic()
        data, tries, errors = write_pair(url, key, a, b, openings)
        row = {'pair': p, 'tries': tries, 'seconds': round(time.monotonic() - t0, 1), 'errors': errors, 'ok': bool(data)}
        if data:
            (out / f'{p}.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
        with (out / 'log.jsonl').open('a') as f:
            f.write(json.dumps(row) + '\n')
        print(f"{p} {row['seconds']}s {tries} tries {'ok' if data else 'FAIL'}", flush=True)


if __name__ == '__main__':
    main()
