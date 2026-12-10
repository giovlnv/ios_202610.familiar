"""Check combo files against the format in docs/combos/format.md and the limits in docs/combos/style-guide.md.

python3 scripts/validate_combos.py [--require-pt] [files...]   (default: every combos/*.json)
From a notebook: from validate_combos import validate; errors = validate(obj, 'm19-m21')
Portuguese (`pt`) is optional (--require-pt: every text needs it); any `pt` present gets its own checks
(Brazilian spelling, card names as in src/decks.ts, gender-neutral address, pt banned list); see docs/combos/pt.md.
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

# Portuguese (Brazilian). Card names as the app shows them (PT_MAJOR, PT_RANKS, PT_SUITS in src/decks.ts).
PT_MAJORS = ['Louco', 'Mago', 'Sacerdotisa', 'Imperatriz', 'Imperador', 'Hierofante', 'Enamorados', 'Carro', 'Força',
             'Eremita', 'Roda da Fortuna', 'Justiça', 'Enforcado', 'Morte', 'Temperança', 'Diabo', 'Torre', 'Estrela',
             'Lua', 'Sol', 'Julgamento', 'Mundo']
PT_RANKS = ['Ás', 'Dois', 'Três', 'Quatro', 'Cinco', 'Seis', 'Sete', 'Oito', 'Nove', 'Dez', 'Valete', 'Cavaleiro', 'Rainha', 'Rei']
PT_SUITS = {'wands': 'Paus', 'cups': 'Copas', 'swords': 'Espadas', 'pents': 'Ouros'}
# Articles and contractions that come before a major's name: "a Torre", "da Torre", "na Torre", "pela Torre", "à Torre".
PT_ART = r'(?:[OoAa]s?|[Dd][oa]s?|[Nn][oa]s?|[Pp]el[oa]s?|[Aa]os?|[Àà]s?)'


def pt_name_pattern(c):
    if not c.startswith('m'):
        return re.compile(rf'(?<!\w){PT_RANKS[int(c[-2:]) - 1]} de {PT_SUITS[c[:-2]]}(?!\w)')
    return re.compile(rf'(?<!\w){PT_ART} {PT_MAJORS[int(c[1:])]}(?!\w)')  # case-sensitive: "a Morte" yes, "a morte de um plano" no


PT_NAME_RE = {c: pt_name_pattern(c) for c in CARDS}
# Other decks' or European names for the majors; the app uses the PT_MAJORS forms.
PT_WRONG_NAMES = re.compile(r'(?<!\w)(?:O Mágico|Os Amantes|A Papisa|A Alta Sacerdotisa|O Papa|O Sumo Sacerdote|O Ermitão'
                            r'|O Pendurado|O Juízo|Juízo Final|O Bobo|O Tolo|A Roda(?! da Fortuna)|O Imperatriz)(?!\w)')
# "e A Torre": mid-sentence the article is lowercase, only the name is capitalised.
PT_CAPITAL_ART = re.compile(rf'(?<=[\w,;:] )(?:O|A|Os|As|Do|Da|Dos|Das|No|Na|Nos|Nas|Pelo|Pela|Ao|À) (?:{"|".join(PT_MAJORS)})(?!\w)')
PT_BANNED = [
    '—', '!', 'abrace', 'abraçar', 'abraçando', 'mergulhe fundo', 'tapeçaria', 'navegar', 'navegando', 'navegue',
    'desbloquear', 'desbloqueie', 'empoderar', 'empodera', 'empoderamento', 'reino', 'farol', 'transformador',
    'transformadora', 'sinergia', 'vibração', 'vibrações', 'manifestar', 'manifeste', 'energias', 'profundamente',
    'jornada', 'autodescoberta', 'o universo quer', 'o universo está', 'tudo acontece por um motivo', 'estava escrito',
    'tempo divino', 'energia poderosa', 'trabalho de sombra', 'é importante', 'lembre-se de que', 'lembre-se que',
    'em última análise', 'em conclusão', 'um lembrete', 'serve como', 'não apenas', 'não só', 'não se trata de',
    'esta combinação', 'essa combinação', 'estas cartas', 'essas cartas', 'esta dupla', 'essa dupla', 'este par',
    'esse par', 'querida', 'querido',
]
# European Portuguese or pre-reform spellings, "tu" address, and leftover English.
PT_NOT_BR = re.compile(
    r'(?<!\w)(facto|factos|acção|acções|óptim\w*|actual\w*|direcção|objectiv\w*|receção|equipa|equipas|registo|ecrã'
    r'|telemóvel|contacto|contactos|connosco|tu|teu|tua|teus|tuas|contigo|idéia|idéias|heróico|vôo|enjôo|lingüiça'
    r'|freqüente|conseqüência|the|and|you|your|with|of the|is)(?!\w)', re.I)
# Gendered words about the reader ("você está cansado"). Readers are addressed without grammatical gender.
PT_GENDERED = re.compile(
    r'(?<!\w)(?:(?:você|te)\s+(?:(?:não|já|ainda|nunca)\s+)?(?:está|estava|esteve|estiver|estar|fica|ficou|ficar|fique|é|era|for|seja|sente|sentir|sinta|parece|continua|permanece|anda|vê|mantém|manter|mantenha|torna|tornar|torne|acaba|acabar|acabe)'
    r'|se\s+(?:(?:não|já|ainda|nunca)\s+)?(?:sente|sentir|sinta|vê|mantém|manter|mantenha|torna|tornar|torne|acha))'
    r'(?:-se)?\s+(?:(?:mais|tão|muito|pouco|meio|bem|um pouco|totalmente|sempre)\s+)?'
    r'(\w+(?:ad|id|ud|os|inh|ent)[oa]s?|pront[oa]|pres[oa]|sozinh[oa]|cert[oa]|segur[oa]|lent[oa]|séri[oa]|abert[oa]'
    r'|sujeit[oa]|obrigad[oa]|ocupad[oa]|exaust[oa]|tens[oa]|confus[oa]|ansios[oa]|bonit[oa]|dono|dona)(?!\w)', re.I)
PT_LETTER = r'a-záàâãéêíóôõúüç'
PT_LIMITS = {  # Portuguese runs ~15-25% longer than English; same sentence counts.
    'title': (2, 8, 0, 1),
    'summary': (28, 88, 2, 3),
    'negative': (12, 56, 1, 2),
    'advice': (10, 50, 1, 2),
    'reversed': (12, 56, 1, 3),
    'jungian': (40, 112, 2, 4),
}
PT_KEYWORD_WORDS = 8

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


def prose_pt(s, en, layer, path, errs, pair):
    lo, hi, slo, shi = PT_LIMITS[layer]
    n = words(s)
    if not lo <= n <= hi:
        errs.append(f'{path}: {n} words, want {lo}-{hi}')
    if slo and not slo <= sentences(s) <= shi:
        errs.append(f'{path}: {sentences(s)} sentences, want {slo}-{shi}')
    pt_checks(s, path, errs, sentence=layer != 'title')
    for c in pair:  # a card named in English is named in Portuguese too, with the app's name
        if NAME_RE[c].search(en) and not PT_NAME_RE[c].search(s):
            errs.append(f'{path}: en names {card_name(c)}, pt should name {PT_MAJORS[int(c[1:])] if c[0] == "m" else c}')


def pt_checks(s, path, errs, sentence=True):
    low = s.lower()
    for b in PT_BANNED:
        if re.search(rf'(?<!\w){re.escape(b)}(?!\w)' if b[0].isalnum() else re.escape(b), low):
            errs.append(f'{path}: banned "{b}"')
    checks = [
        (s != s.strip() or '  ' in s, 'extra whitespace'),
        (not s[:1].isupper(), 'starts lowercase'),
        (sentence and not s.rstrip().endswith(('.', '?')), 'missing final punctuation'),
        (not sentence and s.rstrip().endswith('.'), 'ends with a period'),
        (re.search(rf'[.?]\s+[{PT_LETTER}]', s), 'sentence starts lowercase'),
        (re.search(r'\s[,.;:?]', s), 'space before punctuation'),
        (re.search(rf'[,;:?](?=[A-Za-z{PT_LETTER}])|\.(?=[A-Za-z{PT_LETTER}]{{2}})', s, re.I), 'missing space after punctuation'),
        (re.search(r'[,;:.?]{2}', s), 'doubled punctuation'),
        (s.count('(') != s.count(')') or s.count('"') % 2, 'unbalanced brackets or quotes'),
        ('’' in s or '‘' in s or '“' in s or '”' in s, 'curly quote (use straight)'),
        ('{' in s or '}' in s, 'braces (no {a|o|e} variants in combos)'),
    ]
    errs.extend(f'{path}: {msg}' for bad, msg in checks if bad)
    if m := re.search(r'(?<![\w-])(?!para para\b)(\w+)\s+\1(?!\w)', s, re.I):  # "Pergunte-se se", "não para para" are fine
        errs.append(f'{path}: doubled word "{m[0]}"')
    if m := PT_NOT_BR.search(s):
        errs.append(f'{path}: "{m[0]}" is not Brazilian Portuguese (or is English)')
    if m := PT_GENDERED.search(s):
        errs.append(f'{path}: gendered address "{m[0]}" (rephrase without gender)')
    if m := PT_WRONG_NAMES.search(s):
        errs.append(f'{path}: card name "{m[0]}" (use the names in src/decks.ts)')
    if m := PT_CAPITAL_ART.search(s):
        errs.append(f'{path}: "{m[0]}" (article in lowercase mid-sentence: "e a Torre")')


def reading_pt(r, path, errs, pair):
    """Portuguese side of one reading; returns how many texts have pt and how many lack it."""
    have = miss = 0
    texts = [(k, r.get(k)) for k in ('title', 'summary', 'negative', 'advice', 'jungian')]
    rev = r.get('reversed') if isinstance(r.get('reversed'), dict) else {}
    texts += [(f'reversed.{k}', rev.get(k)) for k in ('first', 'second', 'both')]
    for key, v in texts:
        if not isinstance(v, dict) or not isinstance(v.get('en'), str):
            continue
        if not isinstance(v.get('pt'), str) or not v['pt'].strip():
            miss += 1
            continue
        have += 1
        prose_pt(v['pt'], v['en'], key.split('.')[0], f'{path}.{key}.pt', errs, pair)
    kw = r.get('keywords')
    if isinstance(kw, dict) and isinstance(kw.get('en'), list):
        pt = kw.get('pt')
        if not isinstance(pt, list) or not pt:
            miss += 1
        else:
            have += 1
            if len(pt) != len(kw['en']):
                errs.append(f'{path}.keywords.pt: {len(pt)} items, en has {len(kw["en"])}')
            for k in pt:
                if not isinstance(k, str):
                    continue
                if words(k) > PT_KEYWORD_WORDS:
                    errs.append(f'{path}.keywords.pt: "{k}" too long')
                pt_checks(k, f'{path}.keywords.pt', errs, sentence=False)
    return have, miss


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


def validate(data, name=None, require_pt=False):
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
    if not all(isinstance(r, dict) for r in rs):
        return errs
    dump = json.dumps([[v for k, v in sorted(x.items()) if k == 'pt'] for x in _texts(rs)], ensure_ascii=False)
    for c in CARDS:
        if c not in (a, b) and PT_NAME_RE[c].search(dump):
            errs.append(f'readings: name only the two cards; found {c} in pt')
    have = miss = 0
    for i, r in enumerate(rs):
        h, m = reading_pt(r, f'readings[{i}]', errs, (a, b))
        have, miss = have + h, miss + m
    if require_pt and miss:
        errs.append(f'pt: {miss} of {have + miss} texts missing')
    try:
        if have and rs[0]['summary']['pt'].strip() == rs[1]['summary']['pt'].strip():
            errs.append('readings: both orders have the same pt summary')
    except (KeyError, TypeError, AttributeError):
        pass
    return errs


def _texts(o):
    """Every {en, pt?} dict under o."""
    if isinstance(o, dict):
        if 'en' in o:
            yield o
        else:
            for v in o.values():
                yield from _texts(v)
    elif isinstance(o, list):
        for v in o:
            yield from _texts(v)


def main(args):
    require_pt = '--require-pt' in args
    paths = [a for a in args if a != '--require-pt']
    root = Path(__file__).resolve().parent.parent / 'combos'
    files = [Path(p) for p in paths] or sorted(root.glob('*.json'))
    bad = 0
    for f in files:
        try:
            errs = validate(json.loads(f.read_text()), f.stem, require_pt)
        except json.JSONDecodeError as e:
            errs = [f'invalid json: {e}']
        bad += bool(errs)
        print(f'{"ok  " if not errs else "FAIL"} {f.name}' + ''.join(f'\n     {e}' for e in errs))
    print(f'{len(files) - bad}/{len(files)} valid')
    return 1 if bad or not files else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
