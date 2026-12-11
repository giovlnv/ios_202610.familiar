"""Generation-time style checks for qwen combo files (stricter than validate_combos, which is the format gate).

from combo_style import style_errors; errors = style_errors(obj)
Catches what the first review (docs/combos/review-log.md on combos-review) found most often and a regex can see:
card names, "energy" and bad possessives in the prose, verbless fragments and stacked hedges in `negative`,
stock jungian openers and glosses, Death/Tower as illness, telling the reader to leave someone, mirrored orders.
Stdlib only. python3 scripts/combo_style.py [files...] prints the hits (default: unreviewed qwen files).
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_combos import NAME_RE, card_name  # noqa: E402

PROSE = ('title', 'summary', 'negative', 'advice')
FINITE = re.compile(r"\b(is|are|was|were|am|be|can|will|would|could|should|must|may|might|does|do|did|has|have|had)\b"
                    r"|\b\w+(s|ed)\b(?<!\bless\b)|\b(you|it|they|we|both)\s+(?!\w+ing\b)\w+"
                    r"|\b(felt|went|got|made|kept|left|lost|became|took|grew)\b", re.I)
STOCK_JUNG = [r'^(Here|In this order|This order|This pair)\b', r'\brepresents\b', r'\bsenex\b[^.]{0,25}\bold man',
              r'\banima\b[^.]{0,25}\binner feminine', r'\bpersona\b[^.]{0,25}\bpublic face', r'transcendent function at work']
STOCK_PROSE = re.compile(r'\b(break the cycle|stuck in a loop|waiting for a sign|cups|swords|wands|pentacles)\b', re.I)
ILLNESS = re.compile(r'\b(ill|illness|diagnos\w*|cancer|hospital\w*|sick\w*|disease|tumou?r|health scare|surgery|dying)\b', re.I)
VERDICT = re.compile(r'\b(leave (him|her|them|your (partner|husband|wife|boyfriend|girlfriend|marriage|job))'
                     r'|end (the|your) (relationship|marriage)|break up with|file for divorce|quit your job)\b', re.I)


def fragment(text):
    """First sentence that opens with a gerund and has no finite verb ("Turning closeness into a ledger.")."""
    for s in re.split(r'(?<=[.?])\s', text):
        if re.match(r'[A-Z]\w+ing\b', s) and not FINITE.search(' '.join(s.split()[1:])):
            return s
    return None


def layers(r):
    out = {k: r[k]['en'] for k in PROSE}
    out['keywords'] = ', '.join(r['keywords']['en'])
    out.update({f'reversed.{k}': r['reversed'][k]['en'] for k in ('first', 'second', 'both')})
    out['jungian'] = r['jungian']['en']
    return out


def style_errors(d):
    errs = []
    a, b = d['pair']
    names = [NAME_RE[a], NAME_RE[b]]
    for i, r in enumerate(d['readings']):
        p = f'readings[{i}]'
        for k, v in layers(r).items():
            if k != 'jungian' and any(n.search(v) for n in names):
                errs.append(f'{p}.{k}: names a card; talk about the situation in the person\'s life, never the card')
            if re.search(r'\benerg(y|ies|etic)\b', v, re.I):
                errs.append(f'{p}.{k}: uses "energy"; say what it actually is (the care, the drive, the money, the attention)')
            if m := re.search(r"\b\w*[^s\W]s's\b", v):
                errs.append(f'{p}.{k}: wrong possessive "{m[0]}"')
            if len(re.findall(r'\byou (may|might)\b', v, re.I)) > 1:
                errs.append(f'{p}.{k}: "you may/might" more than once; say it plainly')
            if ILLNESS.search(v) and {a, b} & {'m13', 'm16'}:
                errs.append(f'{p}.{k}: "{ILLNESS.search(v)[0]}": never show Death or the Tower as illness; use another kind of ending or break')
            if k != 'jungian' and (m := STOCK_PROSE.search(v)):
                errs.append(f'{p}.{k}: "{m[0]}" is a stock phrase or card picture; describe the concrete situation instead')
            if m := VERDICT.search(v):
                errs.append(f'{p}.{k}: "{m[0]}" is a verdict; never tell the reader to leave someone or something')
        jung = r['jungian']['en']
        if sum(len(n.findall(jung)) for n in names) > 1:
            errs.append(f'{p}.jungian: names the cards more than once; map the person, not the card images')
        for t in STOCK_JUNG:
            if m := re.search(t, jung, re.I):
                errs.append(f'{p}.jungian: stock phrase "{m[0]}"; open on the person and explain the concept in your own words')
        if f := fragment(r['negative']['en']):
            errs.append(f'{p}.negative: "{f}" has no verb; write full sentences with a subject and verb')
        if re.match(r'Neither\b', r['reversed']['both']['en']):
            errs.append(f'{p}.reversed.both: starts with "Neither"; open on what actually happens when both are reversed')
        if re.match(r'You (may|might)\b', r['negative']['en']):
            errs.append(f'{p}.negative: starts with "You may/might"; state the risk directly')
    w = [set(re.findall(r'[a-z]+', r['summary']['en'].lower())) for r in d['readings']]
    if len(w[0] & w[1]) / len(w[0] | w[1]) > 0.4:
        errs.append('readings: the two summaries share too many words; the second order must tell a different story')
    return errs


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'combos'
    files = [Path(p) for p in sys.argv[1:]] or sorted(root.glob('*.json'))
    hit = n = 0
    for f in files:
        d = json.loads(f.read_text())
        if not sys.argv[1:] and (d['by'] != 'qwen' or d['reviewed']):
            continue
        n += 1
        errs = style_errors(d)
        hit += bool(errs)
        for e in errs:
            print(f'{f.name} {e}')
    print(f'{hit}/{n} files with style errors', file=sys.stderr)
