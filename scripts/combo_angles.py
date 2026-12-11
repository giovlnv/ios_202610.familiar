"""Per-pair angles for prompt v3: which life area, which side of each card and which planes each order is built on,
plus the card-picture words each pair must not use outside `jungian`. Deterministic per pair (seeded by the pair id).

from combo_angles import angles, picture_words
"""
import json
import random
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# No health or body area: the review found illness as the stock example for any card.
AREAS = ['work and colleagues', 'money and bills', 'parents, siblings or grown-up children', 'a love relationship',
         'friendship', 'home and the people you live with', 'a creative project or hobby', 'studying or learning a skill',
         'neighbours, community or a club', 'a move, a trip or a change of city', 'starting or running a small business',
         'dating or meeting someone new']
LIGHT_PLANES = ('material', 'mental', 'emotional', 'relational', 'physical')
# Overused jungian ideas (qwen pass 2): allowed only where the card itself calls for them.
OVERUSED = {'puer': {'m00', 'm19', 'wands11', 'cups11', 'swords11', 'pents11'},
            'senex': {'m04', 'm05', 'm09', 'wands14', 'cups14', 'swords14', 'pents14'},
            'trickster': {'m00', 'm01'}, 'divine child': {'m19'}, 'transcendent function': {'m14', 'm20'},
            'nigredo': {'m13', 'm15'}, 'persona': set()}
CONCEPTS = ['the shadow', 'the persona', 'anima/animus', 'the Self', 'the ego', 'inflation', 'enantiodromia',
            'projection', 'a complex', 'introversion of libido', 'the four functions (thinking, feeling, sensation, intuition)',
            'individuation', 'the Great Mother', 'the hero', 'compensation', 'the inferior function', 'the mandala']
GENERIC = set('''the and on with in of a an at from to his her him its their behind between away under over into
red white blue black green golden grey yellow purple orange silver dark small young old large raised standing open crossed
falling figure figures man woman men women hand hands head face arms arm foot feet back ground two three four five six seven
eight nine ten eleven twelve one child children house home king queen page knight left right side top bottom front path
walking holding seated sitting calm living legs curly haired naked stone wall shrouded leaves wood
long short tall high low little great than bent'''.split())
EXTRA = {'m17': {'star', 'stars', 'pool'}, 'm18': {'moon', 'dog', 'wolf', 'crayfish', 'pool', 'tide', 'howling'},
         'm19': {'sun', 'sunlight', 'sunshine', 'dance', 'dancing'}, 'm20': {'trumpet', 'angel', 'coffin', 'grave', 'graves'},
         'm16': {'tower', 'lightning'}, 'm10': {'wheel'}, 'm12': {'hanging', 'upside'}, 'm13': {'skeleton', 'reaper'},
         'm21': {'wreath', 'dancer'}, 'm07': {'chariot', 'sphinx', 'sphinxes'}, 'm08': {'lion'}, 'm00': {'cliff', 'precipice'}}
SUIT_WORDS = {'wands', 'wand', 'cups', 'cup', 'swords', 'sword', 'pentacle', 'pentacles'}


def study(cid, root=ROOT):
    return json.loads((root / 'src/card-study' / f'{cid}.json').read_text())


def planes(cid, root=ROOT):
    return {p['id']: p['bullets']['en'] for p in study(cid, root)['planes'] if p['bullets']['en']}


def picture_words(cid, root=ROOT):
    """Nouns from the card's RWS symbol titles (sun, horse, sunflowers…), minus everyday words."""
    words = set()
    for s in study(cid, root)['symbols']:
        for w in re.findall(r'[a-z]+', s['title']['en'].lower()):
            if len(w) > 2 and w not in GENERIC:
                words.add(w)
    return sorted(words | EXTRA.get(cid, set()) | (SUIT_WORDS if not cid.startswith('m') else set()))


def angles(a, b, root=ROOT):
    """One angle per order: area, side of the ground card (light or hard), and the plane bullets to build from."""
    rnd = random.Random(f'{a}-{b}')
    area1, area2 = rnd.sample(AREAS, 2)
    hard_first = rnd.random() < 0.5
    if a.startswith('m') != b.startswith('m'):
        hard_first = a.startswith('m')  # the major's hard side is always read once (pass 2: Sun pairs never were)
    out, used = [], {a: set(), b: set()}
    for (g, d, area, hard) in ((a, b, area1, hard_first), (b, a, area2, not hard_first)):
        pg, pd = planes(g, root), planes(d, root)
        light = [p for p in LIGHT_PLANES if p in pg and p not in used[g]] or [p for p in LIGHT_PLANES if p in pg]
        gp = 'challenge' if hard else rnd.choice(light)
        dp = rnd.choice([p for p in LIGHT_PLANES + ('challenge',) if p in pd and p != gp and p not in used[d]] or ['advice'])
        used[g].add(gp)
        used[d].add(dp)
        out.append({'ground': g, 'direction': d, 'area': area, 'hard': hard,
                    'ground_plane': gp, 'ground_bullets': pg.get(gp, []),
                    'direction_plane': dp, 'direction_bullets': pd.get(dp, [])})
    return out


def banned_concepts(a, b):
    return sorted(k for k, cards in OVERUSED.items() if not ({a, b} & cards))
