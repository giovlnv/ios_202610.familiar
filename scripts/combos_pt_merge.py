"""Merge Portuguese translations into combo files.

python3 scripts/combos_pt_merge.py <dir-or-files...> [--combos <dir>]

Each input is `<a>-<b>.pt.json`, the Portuguese side of combos/<a>-<b>.json with plain strings:

    {"readings": [
      {"title": "...", "keywords": ["...", ...], "summary": "...", "negative": "...", "advice": "...",
       "reversed": {"first": "...", "second": "...", "both": "..."}, "jungian": "..."},
      {...second order...}
    ]}

Readings are in the same order as in the combo file. Each text gets a `pt` next to its `en`; the merged file is
validated with --require-pt and only written when it passes, so a failing translation never lands half-done.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_combos import validate  # noqa: E402

LAYERS = ('title', 'keywords', 'summary', 'negative', 'advice', 'jungian')


def put(t, pt):
    """{en, pt?} with pt set, en first."""
    return {'en': t['en'], 'pt': pt}


def merge(data, pt):
    out = json.loads(json.dumps(data))
    if len(pt.get('readings', [])) != 2:
        raise ValueError('want two readings')
    for r, p in zip(out['readings'], pt['readings']):
        for k in LAYERS:
            r[k] = put(r[k], p[k])
        for k in ('first', 'second', 'both'):
            r['reversed'][k] = put(r['reversed'][k], p['reversed'][k])
    return out


def main(args):
    combos = Path(__file__).resolve().parent.parent / 'combos'
    if '--combos' in args:
        i = args.index('--combos')
        combos = Path(args[i + 1])
        args = args[:i] + args[i + 2:]
    files = []
    for a in map(Path, args):
        files += sorted(a.glob('*.pt.json')) if a.is_dir() else [a]
    bad = 0
    for f in files:
        name = f.name.removesuffix('.pt.json')
        target = combos / f'{name}.json'
        try:
            merged = merge(json.loads(target.read_text()), json.loads(f.read_text()))
            errs = validate(merged, name, require_pt=True)
        except (OSError, ValueError, KeyError, TypeError) as e:
            errs = [f'{type(e).__name__}: {e}']
        if errs:
            bad += 1
            print(f'FAIL {f.name}' + ''.join(f'\n     {e}' for e in errs))
            continue
        target.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + '\n')
        print(f'ok   {f.name}')
    print(f'{len(files) - bad}/{len(files)} merged')
    return 1 if bad or not files else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
