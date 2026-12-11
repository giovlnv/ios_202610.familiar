"""Write every missing combo file with the Kaggle model, commit and push in batches. Resumable.

python3 scripts/combos_run.py <base_url> [limit]
"""
import collections
import itertools
import json
import re
import subprocess
import sys
import time
import urllib.error
from pathlib import Path

from combo_prompt import build
from combos_bench import chat, parse
from combo_style import style_errors
from validate_combos import CARDS, validate

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'combos'
LOG = Path.home() / 'combos-runs/full.jsonl'
RETRIES, MAX_OPENING, BATCH = 5, 8, 20
REMINDER = ('Also checked automatically: never write "not just", "journey", "this pairing", "this combination", "these cards", "remember that", '
            '"embrace" or "navigate"; advice and negative are at most 2 sentences each; jungian is 2-4 sentences; '
            'British spelling (towards, judgement, centre, -ise). Outside jungian: no card names, no "energy". '
            'negative: full sentences, not "You may…". jungian: no "Here…", no "represents".')
BRITISH = {r'\btoward\b': 'towards', r'\bjudgment': 'judgement', r'\bcenter': 'centre', r'\btraveling': 'travelling',
           r'\btraveled': 'travelled', r'\bcolor': 'colour', r'\bbehavior': 'behaviour', r'\bfavor': 'favour',
           r'\bhonor': 'honour', r'\bgray\b': 'grey', r'\bfulfill(?!ed|ing)': 'fulfil', r'\b(\w+)iz(e|es|ed|ing|ation)\b': r'\1is\2',
           '\u2019': "'", '\u2018': "'"}
BLOCK = ['journey', 'journeys', 'deeply', 'just', 'profound', 'profoundly', 'embrace', 'embraces', 'embracing',
         'navigate', 'navigating', 'realm', 'tapestry', 'delve', 'pairing', 'transformative', 'manifest', 'ultimately']
LOGIT_BIAS = {'logit_bias': [[w, False] for b in BLOCK for w in (f' {b}', f' {b.title()}', b.title())]}
KEEP_IZE = ('size', 'prize', 'seize', 'capsize', 'citizen')


def british(t):
    def fix(m, rep):
        w = m.group(0)
        if w.lower().startswith(KEEP_IZE):
            return w
        out = m.expand(rep)
        return out[:1].upper() + out[1:] if w[:1].isupper() else out
    for pat, rep in BRITISH.items():
        t = re.sub(pat, lambda m, rep=rep: fix(m, rep), t, flags=re.I)
    return t


def wrap(v):
    return {'en': v} if isinstance(v, (str, list)) else v


def normalise(data):
    for r in data.get('readings', []) if isinstance(data.get('readings'), list) else []:
        if isinstance(r, dict):
            for k in ('title', 'keywords', 'summary', 'negative', 'advice', 'jungian'):
                if k in r:
                    r[k] = wrap(r[k])
            if isinstance(r.get('reversed'), dict):
                r['reversed'] = {k: wrap(v) for k, v in r['reversed'].items()}
    return json.loads(british(json.dumps(data, ensure_ascii=False)))


def opening(r):
    return ' '.join(r['summary']['en'].lower().split()[:3])


def git(*args):
    for _ in range(5):
        if subprocess.run(['git', '-C', str(ROOT), *args]).returncode == 0:
            return
        time.sleep(10)


def commit(files):
    git('add', *files)
    git('commit', '-q', '-m', f'combos: qwen batch ({len(files)} pairs)\n\nCo-authored-by: Mars <108755610+giovlnv@users.noreply.github.com>')
    git('push', '-q')


def write_pair(url, key, a, b, openings):
    system, user, retry = build(a, b, ROOT)
    overused = [o for o, n in openings.items() if n >= MAX_OPENING - 1]
    if overused:
        user += '\n\nDo not start a summary with any of: ' + '; '.join(f'"{o}…"' for o in overused)
    user += '\n\n' + REMINDER
    messages = [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}]
    seen, known = [], set()
    for attempt in range(1 + RETRIES):
        content, _, _ = chat(url, key, messages, False, LOGIT_BIAS)
        data, err = parse(content)
        if data is not None:
            data = normalise(data)
            data['by'], data['reviewed'] = 'qwen', False
        errors = [err] if err else validate(data, f'{a}-{b}')
        if not errors:
            errors = style_errors(data, known) + [
                f'summary starts with "{opening(r)}…", already used {openings[opening(r)]} times: start differently'
                for r in data['readings'] if openings[opening(r)] >= MAX_OPENING]
        if not errors:
            return data, attempt + 1, seen
        seen += errors
        known |= {m.lower() for e in errors for m in re.findall(r'"(\w+)" looks misspelt', e)}
        messages += [{'role': 'assistant', 'content': content},
                     {'role': 'user', 'content': retry.replace('{{ERRORS}}', '\n'.join(f'- {e}' for e in errors))}]
    return None, 1 + RETRIES, seen


def main():
    url, limit = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else None
    key = (Path.home() / '.config/kaggle-llm/api_key').read_text().strip()
    LOG.parent.mkdir(exist_ok=True)
    openings = collections.Counter(opening(r) for f in OUT.glob('*.json')
                                   if (d := json.loads(f.read_text())).get('by') == 'qwen' for r in d['readings'])
    failed = {r['pair'] for l in LOG.read_text().splitlines() if (r := json.loads(l)).get('failed')} if LOG.exists() else set()
    todo = [(a, b) for a, b in itertools.combinations(CARDS, 2)
            if not (OUT / f'{a}-{b}.json').exists() and f'{a}-{b}' not in failed][:limit]
    print(f'{len(todo)} pairs to write', flush=True)
    pending, down = [], 0
    for i, (a, b) in enumerate(todo, 1):
        t0 = time.monotonic()
        try:
            data, tries, errors = write_pair(url, key, a, b, openings)
            down = 0
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as e:
            down += 1
            print(f'{a}-{b}: server error {e}', flush=True)
            if down >= 3:
                print('server down, stopping', flush=True)
                break
            time.sleep(60)
            continue
        row = {'pair': f'{a}-{b}', 'tries': tries, 'seconds': round(time.monotonic() - t0, 1), 'errors': errors}
        if data:
            (OUT / f'{a}-{b}.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
            openings.update(opening(r) for r in data['readings'])
            pending.append(f'combos/{a}-{b}.json')
        else:
            row['failed'] = True
        with LOG.open('a') as f:
            f.write(json.dumps(row) + '\n')
        print(f"[{i}/{len(todo)}] {a}-{b} {row['seconds']}s {tries} tries {'FAIL' if not data else 'ok'}", flush=True)
        if len(pending) >= BATCH:
            commit(pending)
            pending = []
    if pending:
        commit(pending)


if __name__ == '__main__':
    main()
