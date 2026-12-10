"""Check combo files against the format in docs/combos/format.md and the limits in docs/combos/style-guide.md.

python3 scripts/validate_combos.py [files...]   (default: every combos/*.json)
From a notebook: from validate_combos import validate; errors = validate(obj, 'm19-m21')
Stdlib only, so it can be copied to Kaggle as is.
"""
import json
import re
import sys
from pathlib import Path

RANKS = range(1, 15)
CARDS = [f'm{i:02d}' for i in range(22)] + [f'{s}{r:02d}' for s in ('wands', 'cups', 'swords', 'pents') for r in RANKS]
ORDER = {c: i for i, c in enumerate(CARDS)}
MAJORS = ['Fool', 'Magician', 'High Priestess', 'Empress', 'Emperor', 'Hierophant', 'Lovers', 'Chariot', 'Strength',
          'Hermit', 'Wheel of Fortune', 'Justice', 'Hanged Man', 'Death', 'Temperance', 'Devil', 'Tower', 'Star', 'Moon',
          'Sun', 'Judgement', 'World']
RANK_NAMES = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King']
SUIT_NAMES = {'wands': 'Wands', 'cups': 'Cups', 'swords': 'Swords', 'pents': 'Pentacles'}


def card_name(c):
    if c.startswith('m'):
        return MAJORS[int(c[1:])]
    return f"{RANK_NAMES[int(c[-2:]) - 1]} of {SUIT_NAMES[c[:-2]]}"


def name_pattern(c):
    n = card_name(c)
    if not c.startswith('m'):
        return re.compile(rf'\b{n}\b', re.I)
    return re.compile(rf'\b[Tt]he {n}\b|(?<=[a-z,;:] ){n}\b')


NAME_RE = {c: name_pattern(c) for c in CARDS}

# layer: (min words, max words, min sentences, max sentences)
LIMITS = {
    'title': (2, 6, 0, 1),
    'summary': (30, 70, 2, 3),
    'negative': (15, 45, 1, 2),
    'advice': (12, 40, 1, 2),
    'reversed': (15, 45, 1, 3),
    'jungian': (45, 90, 2, 4),
}
KEYWORDS = (3, 5, 6)  # min items, max items, max words per item
BANNED = [
    '—', '!', 'embrace', 'delve', 'tapestry', 'testament to', 'navigate', 'navigating', 'unlock', 'unleash', 'empower',
    'realm', 'beacon', 'harness', 'journey of self', 'self-discovery', 'transformative', 'synergy', 'vibration',
    'manifest', 'the universe is', 'the universe wants', 'everything happens for a reason', 'meant to be',
    'it is important to', "it's important to", 'remember that', 'ultimately', 'not just', "isn't just", "it's not about",
    'this combination', 'these cards', 'this pairing', 'powerful energy', 'energies', 'divine timing', 'shadow work',
    'deeply', 'profound', 'journey', 'in conclusion', 'a reminder', 'serves as',
]
# The card studies use British spelling; flag American variants so a file never mixes the two.
AMERICAN = re.compile(
    r'\b(colors?|colored|colorful|centers?|centered|gray(ish)?|behaviors?|favors?|favorite|honors?|armor|humor'
    r'|labor|neighbors?|rumors?|vigor|endeavor|judgment|defense|offense|analyz\w*|paralyz\w*|fulfill(s|ment)?|traveled|traveling'
    r'|canceled|modeling|toward|skeptic\w*|catalog|dialog|jewelry|mold|plow|aging)\b'
    r'|\b(?!(?:size|prize|seize|capsize|maize)\w*\b)\w{2,}iz(e|es|ed|ing|ation|ations)\b')
A_AN = re.compile(r"\ba (?!one|once|uni|use|usu|eu|ute)[aeiou]\w*|\ban (?!hour|honest|heir|hono)[b-df-hj-np-tv-z]\w*", re.I)
READING_KEYS = {'first', 'second', 'title', 'keywords', 'summary', 'negative', 'advice', 'reversed', 'jungian'}
FILE_KEYS = {'pair', 'by', 'reviewed', 'readings'}

words = lambda s: len(re.findall(r"[\w'’-]+", s))
sentences = lambda s: len(re.findall(r'[.?](?=\s|$)', s.strip())) or 1


def text(v, path, errs, lst=False):
    if not isinstance(v, dict) or 'en' not in v or set(v) - {'en', 'pt'}:
        errs.append(f'{path}: must be {{"en": ..., "pt"?: ...}}')
        return None
    for lang, s in v.items():
        ok = isinstance(s, list) and s and all(isinstance(x, str) and x.strip() for x in s) if lst else isinstance(s, str) and s.strip()
        if not ok:
            errs.append(f'{path}.{lang}: empty or wrong type')
            return None
    return v['en']


def prose(s, layer, path, errs):
    lo, hi, slo, shi = LIMITS[layer]
    n = words(s)
    if not lo <= n <= hi:
        errs.append(f'{path}: {n} words, want {lo}-{hi}')
    if slo and not slo <= sentences(s) <= shi:
        errs.append(f'{path}: {sentences(s)} sentences, want {slo}-{shi}')
    banned(s, path, errs)
    mechanics(s, path, errs, sentence=layer != 'title')


def mechanics(s, path, errs, sentence=True):
    checks = [
        (s != s.strip() or '  ' in s, 'extra whitespace'),
        (not s[:1].isupper(), 'starts lowercase'),
        (sentence and not s.rstrip().endswith(('.', '?')), 'missing final punctuation'),
        (not sentence and s.rstrip().endswith('.'), 'ends with a period'),
        (re.search(r'[.?]\s+[a-z]', s), 'sentence starts lowercase'),
        (re.search(r'\s[,.;:?]', s), 'space before punctuation'),
        (re.search(r'[,;:?](?=[A-Za-z])|\.(?=[A-Za-z]{2})', s), 'missing space after punctuation'),
        (re.search(r'[,;:.?]{2}', s), 'doubled punctuation'),
        (s.count('(') != s.count(')') or s.count('"') % 2, 'unbalanced brackets or quotes'),
        ('’' in s or '‘' in s, 'curly apostrophe (use straight)'),
    ]
    errs.extend(f'{path}: {msg}' for bad, msg in checks if bad)
    if m := re.search(r'\b(\w+)\s+\1\b', s, re.I):
        if m[1].lower() not in ('that', 'had'):
            errs.append(f'{path}: doubled word "{m[0]}"')
    if m := AMERICAN.search(s):
        errs.append(f'{path}: American spelling "{m[0]}" (use British, as in the card studies)')
    if m := A_AN.search(s):
        errs.append(f'{path}: check a/an in "{m[0]}"')


def banned(s, path, errs):
    low = s.lower().replace('night sea journey', 'night sea voyage')
    for b in BANNED:
        if re.search(rf'(?<!\w){re.escape(b)}(?!\w)' if b[0].isalnum() else re.escape(b), low):
            errs.append(f'{path}: banned "{b}"')


def reading(r, a, b, path, errs):
    if not isinstance(r, dict):
        return errs.append(f'{path}: not an object')
    if set(r) != READING_KEYS:
        errs.append(f'{path}: keys {sorted(set(r) ^ READING_KEYS)} missing or extra')
    if (r.get('first'), r.get('second')) != (a, b):
        errs.append(f'{path}: want first={a} second={b}')
    for layer in ('title', 'summary', 'negative', 'advice', 'jungian'):
        if (s := text(r.get(layer), f'{path}.{layer}', errs)) is not None:
            prose(s, layer, f'{path}.{layer}', errs)
    kws = text(r.get('keywords'), f'{path}.keywords', errs, lst=True)
    if kws is not None:
        lo, hi, maxw = KEYWORDS
        if not lo <= len(kws) <= hi:
            errs.append(f'{path}.keywords: {len(kws)} items, want {lo}-{hi}')
        for k in kws:
            if words(k) > maxw or k.endswith('.'):
                errs.append(f'{path}.keywords: "{k}" too long or ends with a period')
            banned(k, f'{path}.keywords', errs)
            mechanics(k, f'{path}.keywords', errs, sentence=False)
    rev = r.get('reversed')
    if not isinstance(rev, dict) or set(rev) != {'first', 'second', 'both'}:
        errs.append(f'{path}.reversed: want first, second, both')
    else:
        for k in ('first', 'second', 'both'):
            if (s := text(rev[k], f'{path}.reversed.{k}', errs)) is not None:
                prose(s, 'reversed', f'{path}.reversed.{k}', errs)


def validate(data, name=None):
    errs = []
    if not isinstance(data, dict):
        return ['file: not an object']
    if set(data) != FILE_KEYS:
        errs.append(f'file: keys {sorted(set(data) ^ FILE_KEYS)} missing or extra')
    pair = data.get('pair')
    if not (isinstance(pair, list) and len(pair) == 2 and all(c in ORDER for c in pair)):
        return errs + [f'pair: want two card ids from {CARDS[0]}..{CARDS[-1]}']
    a, b = pair
    if ORDER[a] >= ORDER[b]:
        errs.append(f'pair: {a} must come before {b} in deck order')
    if name is not None and name != f'{a}-{b}':
        errs.append(f'file name {name} should be {a}-{b}')
    if data.get('by') not in ('claude', 'qwen'):
        errs.append('by: want "claude" or "qwen"')
    if not isinstance(data.get('reviewed'), bool):
        errs.append('reviewed: want true or false')
    rs = data.get('readings')
    if not isinstance(rs, list) or len(rs) != 2:
        return errs + ['readings: want exactly two (a then b, b then a)']
    for c in CARDS:
        if c not in (a, b) and NAME_RE[c].search(json.dumps(rs, ensure_ascii=False)):
            errs.append(f'readings: name only the two cards; found {card_name(c)}')
    reading(rs[0], a, b, 'readings[0]', errs)
    reading(rs[1], b, a, 'readings[1]', errs)
    try:
        if rs[0]['summary']['en'].strip() == rs[1]['summary']['en'].strip():
            errs.append('readings: both orders have the same summary')
    except (KeyError, TypeError, AttributeError):
        pass
    return errs


def main(paths):
    root = Path(__file__).resolve().parent.parent / 'combos'
    files = [Path(p) for p in paths] or sorted(root.glob('*.json'))
    bad = 0
    for f in files:
        try:
            errs = validate(json.loads(f.read_text()), f.stem)
        except json.JSONDecodeError as e:
            errs = [f'invalid json: {e}']
        bad += bool(errs)
        print(f'{"ok  " if not errs else "FAIL"} {f.name}' + ''.join(f'\n     {e}' for e in errs))
    print(f'{len(files) - bad}/{len(files)} valid')
    return 1 if bad or not files else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
