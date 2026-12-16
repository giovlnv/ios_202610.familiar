"""Benchmark Qwen thinking off vs on for the combo prompt (docs/combos/prompt.md) on four test pairs.

python3 scripts/combos_bench.py [base_url]        (or KAGGLE_LLM_URL; OpenAI-compatible, e.g. https://…/v1)
API key: ~/.config/kaggle-llm/api_key. Output: /tmp/combos-bench/{off,on}/ and summary.md (COMBOS_BENCH_OUT to move it).
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from combo_prompt import build
from validate_combos import ORDER, validate

MODEL = 'qwen3.6-35b-heretic'
PAIRS = [('m01', 'pents10'), ('wands03', 'cups06'), ('swords08', 'm18'), ('cups02', 'pents13')]
RETRIES = 2
MAX_TOKENS = 16000


def chat(url, key, messages, thinking, extra=None):
    body = {'model': MODEL, 'messages': messages, 'temperature': 0.7, 'top_p': 0.9, 'max_tokens': MAX_TOKENS,
            'chat_template_kwargs': {'enable_thinking': thinking},
            'stream': True, 'stream_options': {'include_usage': True}, **(extra or {})}
    req = urllib.request.Request(f'{url.rstrip("/")}/chat/completions', json.dumps(body).encode(),
                                 {'Content-Type': 'application/json', 'Authorization': f'Bearer {key}'})
    content, reasoning, usage = [], [], {}
    with urllib.request.urlopen(req, timeout=1800) as r:
        for line in r:
            line = line.decode().strip()
            if not line.startswith('data:') or line == 'data: [DONE]':
                continue
            chunk = json.loads(line[5:])
            usage = chunk.get('usage') or usage
            for c in chunk.get('choices', []):
                d = c.get('delta', {})
                content.append(d.get('content') or '')
                reasoning.append(d.get('reasoning_content') or '')
    return ''.join(content), ''.join(reasoning), usage


def parse(content):
    content = re.sub(r'<think>.*?</think>', '', content, flags=re.S).strip()
    content = re.sub(r'^```(?:json)?\s*|\s*```$', '', content)
    try:
        return json.loads(content), None
    except json.JSONDecodeError as e:
        return None, f'invalid json: {e}'


def run_pair(url, key, a, b, thinking, out):
    system, user, retry = build(a, b)
    messages = [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}]
    row = {'pair': f'{a}-{b}', 'prompt_tokens': 0, 'completion_tokens': 0, 'attempts': 0, 'first_try': False, 'passed': False}
    t0 = time.monotonic()
    for attempt in range(1 + RETRIES):
        try:
            content, reasoning, usage = chat(url, key, messages, thinking)
        except (urllib.error.URLError, TimeoutError, KeyError, IndexError) as e:
            row['errors'] = [f'request failed: {e}']
            break
        row['attempts'] += 1
        row['prompt_tokens'] += usage.get('prompt_tokens', 0)
        row['completion_tokens'] += usage.get('completion_tokens', 0)
        (out / f'{a}-{b}.try{attempt + 1}.txt').write_text((f'<reasoning>\n{reasoning}\n</reasoning>\n' if reasoning else '') + content)
        data, err = parse(content)
        errors = [err] if err else validate(data, f'{a}-{b}')
        if not errors:
            row['passed'] = True
            row['first_try'] = attempt == 0
            (out / f'{a}-{b}.json').write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
            break
        row['errors'] = errors
        messages += [{'role': 'assistant', 'content': content},
                     {'role': 'user', 'content': retry.replace('{{ERRORS}}', '\n'.join(f'- {e}' for e in errors))}]
    row['seconds'] = round(time.monotonic() - t0, 1)
    if row['passed']:
        row.pop('errors', None)
    return row


def summary(results):
    lines = ['# combos bench: thinking off vs on', '', f'model `{MODEL}`, {len(PAIRS)} pairs, up to {RETRIES} retries', '',
             '| mode | pair | seconds | prompt tok | completion tok | tok/s | tries | first try | passed |', '|---|---|---|---|---|---|---|---|---|']
    for mode, rows in results.items():
        for r in rows:
            tps = round(r['completion_tokens'] / r['seconds'], 1) if r['seconds'] else 0
            lines.append(f"| {mode} | {r['pair']} | {r['seconds']} | {r['prompt_tokens']} | {r['completion_tokens']} | {tps} | {r['attempts']} | "
                         f"{'yes' if r['first_try'] else 'no'} | {'yes' if r['passed'] else 'no'} |")
    lines += ['', '| mode | total seconds | completion tok | first-try passes | final passes |', '|---|---|---|---|---|']
    for mode, rows in results.items():
        lines.append(f"| {mode} | {round(sum(r['seconds'] for r in rows), 1)} | {sum(r['completion_tokens'] for r in rows)} | "
                     f"{sum(r['first_try'] for r in rows)}/{len(rows)} | {sum(r['passed'] for r in rows)}/{len(rows)} |")
    failed = [(m, r) for m, rows in results.items() for r in rows if not r['passed']]
    if failed:
        lines += ['', '## still failing after retries', '']
        lines += [f"- {m} {r['pair']}: " + '; '.join(r['errors'][:5]) for m, r in failed]
    lines += ['', 'Read the passing files side by side before choosing: the validator only checks shape, length and wording.', '']
    return '\n'.join(lines)


def main():
    url = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get('KAGGLE_LLM_URL', '')).strip()
    if not url:
        sys.exit('usage: combos_bench.py <base_url>  (or set KAGGLE_LLM_URL)')
    key = (Path.home() / '.config/kaggle-llm/api_key').read_text().strip()
    root = Path(os.environ.get('COMBOS_BENCH_OUT', '/tmp/combos-bench'))
    results = {}
    for mode, thinking in (('off', False), ('on', True)):
        out = root / mode
        out.mkdir(parents=True, exist_ok=True)
        results[mode] = []
        for a, b in PAIRS:
            a, b = sorted((a, b), key=ORDER.get)
            print(f'{mode} {a}-{b} …', flush=True)
            r = run_pair(url, key, a, b, thinking, out)
            print(f"  {r['seconds']}s, {r['completion_tokens']} tokens, {r['attempts']} tries, {'ok' if r['passed'] else 'FAIL'}", flush=True)
            results[mode].append(r)
    (root / 'results.json').write_text(json.dumps(results, indent=2) + '\n')
    (root / 'summary.md').write_text(summary(results))
    print(f'summary: {root / "summary.md"}')


if __name__ == '__main__':
    main()
