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
from combo_angles import OVERUSED, picture_words  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
STOP = set('''a an the and or but of to in on at for with from by is are was were be been it its this that you your
yours they them their what when where which who into out up down so as if then than not no too very can will would
could should has have had do does did more most less one two first second'''.split())
METAPHOR = re.compile(r'\b(fog|mist|storms?|tides?|harvests?|gardens?|seeds?|dances?|dancing|sunrise|dawn)\b'
                      r'|\b(light|sun) (breaks|breaking|pours|floods)\b|\bballs in the air\b', re.I)
LIST3 = re.compile(r'\b(the|a|your) \w+, (the|a|your) \w+,? (or|and) (the|a|your) \w+', re.I)
STOCK_JUNG3 = [r'^Jung\b', r'\bJung (saw|called|said|wrote|described)', r'\bthe shadow of [^.]{1,40} with the gift of']
CONCEPT_RE = {'shadow': r'\bshadow\b', 'persona': r'\bpersona\b', 'anima': r'\banim(a|us)\b', 'self': r'\bthe Self\b',
              'inflation': r'\binflation\b', 'enantiodromia': r'\benantiodromia\b', 'projection': r'\bproject(ion|s|ing)\b',
              'complex': r'\bcomplex\b', 'individuation': r'\bindividuation\b', 'great mother': r'\bGreat Mother\b',
              'hero': r'\bhero\b', 'compensation': r'\bcompensat', 'inferior function': r'\binferior function\b',
              'puer': r'\bpuer\b', 'senex': r'\bsenex\b', 'trickster': r'\btrickster\b',
              'divine child': r'\bdivine child\b', 'transcendent function': r'\btranscendent function\b',
              'nigredo': r'\b(nigredo|albedo|rubedo)\b', 'mandala': r'\bmandala\b'}
_VOCAB = None


def vocab():
    """Words known to be spelt right: card studies, style guide, Claude-written or reviewed combos, and any word
    the qwen files use twice or more (typos rarely repeat)."""
    global _VOCAB
    if _VOCAB is None:
        import collections
        texts, qwen = [], collections.Counter()
        for f in (ROOT / 'src/card-study').glob('*.json'):
            texts.append(json.dumps(json.loads(f.read_text()), ensure_ascii=False))
        texts += [(ROOT / 'docs/combos' / f).read_text() for f in ('style-guide.md', 'prompt.md')]
        for f in (ROOT / 'combos').glob('*.json'):
            d = json.loads(f.read_text())
            t = json.dumps(d['readings'], ensure_ascii=False)
            if d.get('by') != 'qwen' or d.get('reviewed'):
                texts.append(t)
            else:
                qwen.update(re.findall(r'[a-z]+', t.lower()))
        _VOCAB = {w for t in texts for w in re.findall(r'[a-z]+', t.lower())} | {w for w, n in qwen.items() if n >= 2}
    return _VOCAB


def typos(text):
    import difflib
    v = vocab()
    out = []
    for w in re.findall(r'[A-Za-z]+', text):
        if re.search(r'[a-z][A-Z]', w):
            out.append(w)
            continue
        lw = w.lower()
        if len(lw) < 6 or lw in v or any(lw.endswith(x) and lw[:-len(x)] in v for x in ('s', 'es', 'ed', 'd', 'ing', 'ly', 'er', 'ness', 'ful')) \
                or any(lw + x in v for x in ('s', 'es', 'ed', 'd', 'ing', 'ly', 'er')) or (lw.endswith('e') and lw[:-1] + 'ing' in v):
            continue
        if difflib.get_close_matches(lw, [x for x in v if abs(len(x) - len(lw)) <= 2 and x[0] == lw[0]], 1, 0.9):
            out.append(w)
    return out

PROSE = ('title', 'summary', 'negative', 'advice')
FINITE = re.compile(r"\b(is|are|was|were|am|be|can|will|would|could|should|must|may|might|does|do|did|has|have|had)\b"
                    r"|\b\w+(s|ed)\b(?<!\bless\b)|\b(you|it|they|we|both)\s+(?!\w+ing\b)\w+"
                    r"|\b(felt|went|got|made|kept|left|lost|became|took|grew)\b", re.I)
STOCK_JUNG = [r'^(Here|In this order|This order|This pair)\b', r'\brepresents\b', r'\bsenex\b[^.]{0,25}\bold (man|king|ruler)',
              r'\banima\b[^.]{0,25}\binner feminine', r'\banimus\b[^.]{0,25}\binner masculine', r'\bpersona\b[^.]{0,25}\b(public face|mask)', r'\bpuer\b[^.]{0,25}\beternal (youth|boy|child)', r'transcendent function at work']
STOCK_PROSE = re.compile(r'\b(break the cycle|stuck in a loop|waiting for a sign|cups|swords|wands|pentacles)\b', re.I)
ILLNESS = re.compile(r'\b(ill|illness|diagnos\w*|cancer|hospital\w*|sick\w*|disease|tumou?r|health|surgery|dying|medical|doctors?|symptoms?|injur\w*|therap(y|ist))\b', re.I)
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


def style_errors(d, known=()):
    """`known`: words already flagged once as typos and kept by the model on retry (rare words, not typos)."""
    errs = []
    a, b = d['pair']
    names = [NAME_RE[a], NAME_RE[b]]
    pics = re.compile(r'\b(' + '|'.join(picture_words(a) + picture_words(b)) + r')\b', re.I)
    banned = [c for c, cards in OVERUSED.items() if not ({a, b} & cards)]
    used = []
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
            if ILLNESS.search(v):
                errs.append(f'{p}.{k}: "{ILLNESS.search(v)[0]}": no health or illness examples for any card; use another area of life')
            if k != 'jungian' and (m := pics.search(v)):
                errs.append(f'{p}.{k}: "{m[0]}" is from the card picture; describe what happens in the person\'s life instead')
            if k != 'jungian' and (m := METAPHOR.search(v)):
                errs.append(f'{p}.{k}: "{m[0]}" is a stock image; say plainly what happens')
            for t in (t for t in typos(v) if t.lower() not in known or not t.islower() and not t.istitle()):
                errs.append(f'{p}.{k}: "{t}" looks misspelt; fix it or use a simpler word')
            if k != 'jungian' and (m := STOCK_PROSE.search(v)):
                errs.append(f'{p}.{k}: "{m[0]}" is a stock phrase or card picture; describe the concrete situation instead')
            if m := VERDICT.search(v):
                errs.append(f'{p}.{k}: "{m[0]}" is a verdict; never tell the reader to leave someone or something')
        jung = r['jungian']['en']
        if sum(len(n.findall(jung)) for n in names) > 1:
            errs.append(f'{p}.jungian: names the cards more than once; map the person, not the card images')
        for t in STOCK_JUNG:
            if m := re.search(t, jung, re.I):
                errs.append(f'{p}.jungian: "{m[0]}" is a stock gloss; delete it and say what this idea does in this person, in words that only fit this pair')
        for t in STOCK_JUNG3:
            if m := re.search(t, jung):
                errs.append(f'{p}.jungian: stock phrase "{m[0]}"; open on the person and say it in your own words')
        hit = {c for c, rx in CONCEPT_RE.items() if re.search(rx, jung, re.I if c not in ('self',) else 0)}
        used.append(hit)
        for c in sorted(hit & set(banned)):
            errs.append(f'{p}.jungian: "{c}" is overused and does not fit this pair; pick another idea')
        if m := LIST3.search(r['summary']['en']):
            errs.append(f'{p}.summary: "{m[0]}" is a list of possibilities; write one specific scene')
        if f := fragment(r['negative']['en']):
            errs.append(f'{p}.negative: "{f}" has no verb; write full sentences with a subject and verb')
        if re.match(r'Neither\b', r['reversed']['both']['en']):
            errs.append(f'{p}.reversed.both: starts with "Neither"; open on what actually happens when both are reversed')
        if re.match(r'You (may|might)\b', r['negative']['en']):
            errs.append(f'{p}.negative: starts with "You may/might"; state the risk directly')
    w = [set(re.findall(r'[a-z]+', r['summary']['en'].lower())) for r in d['readings']]
    if len(w[0] & w[1]) / len(w[0] | w[1]) > 0.4:
        errs.append('readings: the two summaries share too many words; the second order must tell a different story')
    cw = [{x for x in re.findall(r"[a-z']+", ' '.join(r[k]['en'] for k in ('summary', 'negative', 'advice')).lower())
           if x not in STOP and len(x) > 3} for r in d['readings']]
    if (sh := cw[0] & cw[1]) and len(sh) / len(cw[0] | cw[1]) > 0.12:
        errs.append(f'readings: the two orders share {", ".join(sorted(sh)[:8])}: the second reading mirrors the first; '
                    'give it its own scene in its own area of life')
    if len(used) == 2 and (same := (used[0] & used[1]) - {'shadow'}):
        errs.append(f'readings: both jungian layers use {", ".join(sorted(same))}; use a different idea in each order')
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
