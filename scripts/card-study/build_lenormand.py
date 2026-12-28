"""Build the baralho cigano (Lenormand) study booklet: A5 pages (baralho-cigano-<lang>.pdf) and an A4 2-up
saddle-stitch imposition for duplex printing (baralho-cigano-<lang>-print.pdf).

Usage: python3 scripts/card-study/build_lenormand.py [--cards l01,l29] [--no-front] [--out DIR] [--chrome PATH]
Studies are read from src/card-study/lenormand/; pictures are the Dondorf 1910 scans on the deck-lenormand release.
Needs only google-chrome (or chrome-headless-shell): the print imposition is laid out in HTML, not with pypdf.
"""
import argparse, base64, json, subprocess, tempfile, urllib.request
from pathlib import Path
from build_booklet import CSS, STARS_SVG, TINTS, HERE, bullets, crop, e

DATA = HERE.parent.parent / 'src' / 'card-study' / 'lenormand'
URL = 'https://github.com/giovlnv/ios_202610.familiar/releases/download/deck-lenormand'
ORDER = [f'l{i:02d}' for i in range(1, 37)]

EXTRA = '''
.verse{font-family:Playfair;font-style:italic;color:#4a3560;font-size:7.4pt;margin-top:1.6mm}
.verse b{font-style:normal;color:#9a7420}
.rd{display:grid;grid-template-columns:.7fr 1.15fr 1.15fr;gap:2.4mm;margin-top:3mm}
.rd div{border-top:.3mm solid #d9b45b;padding-top:1.4mm}
.rd p{font-size:7.2pt}
.basics{display:grid;grid-template-columns:1fr;gap:4.5mm}
.reading .part p{font-size:8.2pt}
.books{margin:2mm 4mm 0;display:grid;gap:5mm}
.book h4{font-size:10pt}
.book .by{font-family:Playfair;font-style:italic;color:#9a7420;font-size:8.6pt;margin-bottom:1mm}
.book p{font-size:8.4pt}
.book .url{font-size:6.4pt;word-break:break-all}
.book .url a{color:#7a6d8c;text-decoration:none}
.trad{font-size:7pt;margin-top:2.2mm;color:#4a3560}
.trad b{color:#9a7420}
.credit{position:absolute;bottom:12mm;left:14mm;right:14mm;text-align:center;font-size:6.6pt;color:#7a6d8c}
'''
SHEET = '@page{size:296mm 210mm;margin:0}.sheet{display:flex;width:296mm;height:210mm;page-break-after:always}.sheet>.page,.sheet>.blank{page-break-after:auto;flex:none}.blank{width:148mm;height:210mm}'


def jpeg_size(b):
    i = 2
    while i < len(b):
        marker, ln = b[i + 1], int.from_bytes(b[i + 2:i + 4], 'big')
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(b[i + 7:i + 9], 'big'), int.from_bytes(b[i + 5:i + 7], 'big')
        i += 2 + ln
    return 600, 970


def card_image(cid, cache):
    f = cache / f'{cid}.jpg'
    if not f.exists():
        f.write_bytes(urllib.request.urlopen(f'{URL}/{cid}.jpg').read())
    b = f.read_bytes()
    w, h = jpeg_size(b)
    return 'data:image/jpeg;base64,' + base64.b64encode(b).decode(), h / w


def card_pages(d, lang, img, ratio, first):
    t = lambda o: o[lang]
    L = lambda pt, en: pt if lang == 'pt' else en
    r = d['reading']
    syms = ''.join(f'<div class="sym">{crop(img, s["crop"], 13, ratio)}<div><h4>{e(t(s["title"]))}</h4>{bullets(t(s["keywords"]))}</div></div>' for s in d['symbols'])
    cols = ''.join(f'<div class="col"><span class="sw" style="background:{c["hex"]}"></span><div><h4>{e(t(c["name"]))}</h4>{bullets(t(c["keywords"]))}</div></div>' for c in d['colours'])
    planes = ''.join(
        f'<div class="pl {p["id"]}" style="background:{TINTS.get(p["id"], "")}"><h4>{e(t(p["title"]))}</h4>{bullets(t(p["bullets"]))}'
        f'<p class="q">{e(t(p["line"]))}</p></div>' for p in d['planes'])
    rd = (f'<div><h4>{L("Polaridade", "Polarity")}</h4><p>{e(t(r["polarity"]))}</p></div>'
          f'<div><h4>{L("Como pessoa", "As a person")}</h4><p>{e(t(r["person"]))}</p></div>'
          f'<div><h4>{L("Em par", "In a pair")}</h4><p>{e(t(r["pair"]))}</p></div>')
    verse = f'<p class="verse"><b>{L("O verso:", "The verse:")}</b> {e(t(d["verse"]))}</p>' if d.get('verse') else ''
    tr = r['tradition']
    bits = [e(t(tr['entity']))] if tr.get('entity') else []
    if tr.get('herbs'):
        bits.append(f'{L("ervas", "herbs")}: {e(t(tr["herbs"]))}')
    if tr.get('florals'):
        bits.append(f'{L("florais", "flower remedies")}: {e(t(tr["florals"]))}')
    trad = (f'<p class="trad"><b>{L("Na tradição brasileira:", "In the Brazilian tradition:")}</b> {e(t(tr["text"]))}'
            f'{"<br>" + " · ".join(bits) if bits else ""}</p>')
    return [f'''<section class="page">
  <span class="no">{first}</span>
  <header><img src="{img}"><div><h1>{e(t(d["name"]).upper())}</h1><p class="sub">{e(t(d["subtitle"]))}</p><p>{e(t(d["intro"]))}</p>
  {verse}</div></header>
  <div class="syms">{syms}</div>
  <h3>{L("Cores", "Colours")}</h3>
  <div class="cols">{cols}</div>
  <h3>{L("Na leitura", "In a reading")}</h3>
  <div class="rd">{rd}</div>{trad}
</section>''', f'''<section class="page">
  <span class="no">{first + 1}</span>
  <h2>{e(t(d["name"]))}</h2>
  <div class="sum">{"".join(f"<p>{e(l)}</p>" for l in t(d["summary"]))}</div>
  <div class="planes">{planes}</div>
</section>''']


def front(lang):
    t = lambda o: o[lang]
    i = json.loads((DATA / 'intro.json').read_text())
    shadow = (HERE / 'art' / 'shadow-reading.svg').read_text()
    part = lambda x: f'<div class="part"><h4>{e(t(x["title"]))}</h4><p>{e(t(x["text"]))}</p></div>'
    out = [f'''<section class="page cover">
  <div class="frame"></div><div class="frame2"></div>
  <div class="word">FAMILIAR</div>
  <div class="art">{shadow}</div>
  <div class="ttl"><h1>{e(t(i["title"]))}</h1><p>{e(t(i["tagline"]))}</p></div>
</section>''']
    for n, pg in enumerate(i['pages'], 2):
        foot = f'<p class="dash">{e(t(pg["dash"]))}</p>' if 'dash' in pg else ''
        credit = f'<p class="credit">{e(t(pg["credit"]))}</p>' if 'credit' in pg else ''
        out.append(f'<section class="page intro {pg.get("kind", "")}"><span class="no">{n}</span><h2>{e(t(pg["title"]))}</h2>'
                   f'<p class="lead">{e(t(pg["lead"]))}</p><div class="parts">{"".join(part(x) for x in pg["parts"])}</div>{foot}{credit}</section>')
    return out


def reading_list(lang, no):
    t = lambda o: o[lang]
    f = DATA / 'reading.json'
    if not f.exists():
        return []
    r = json.loads(f.read_text())
    out = []
    for i, g in enumerate((r, r['online'])):
        books = ''.join(f'<div class="book"><h4>{e(b["title"])}</h4><p class="by">{e(b["author"])}</p><p>{e(t(b["note"]))}</p>'
                        + (f'<p class="url"><a href="{e(b["url"])}">{e(b["url"])}</a></p>' if 'url' in b else '') + '</div>' for b in g['books'])
        out.append(f'<section class="page intro"><span class="no">{no + i}</span><h2>{e(t(g["title"]))}</h2><p class="lead">{e(t(g["lead"]))}</p><div class="books">{books}</div></section>')
    return out


def impose(pages):
    pg = list(pages)
    while len(pg) % 4:
        pg.append('<div class="blank"></div>')
    n = len(pg)
    sheets = []
    for i in range(n // 2):
        left, right = (pg[n - 1 - i], pg[i]) if i % 2 == 0 else (pg[i], pg[n - 1 - i])
        sheets.append(f'<div class="sheet">{left}{right}</div>')
    return ''.join(sheets)


def render(chrome, body, css, lang, pdf):
    doc = f'<!doctype html><html lang="{lang}"><meta charset="utf-8"><style>{css}</style><body>{body}</body></html>'
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False) as f:
        f.write(doc)
    subprocess.run([chrome, '--headless', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
                    f'--print-to-pdf={pdf}', f'file://{f.name}'], check=True, capture_output=True)
    print(pdf)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cards')
    ap.add_argument('--no-front', action='store_true')
    ap.add_argument('--langs', default='pt,en')
    ap.add_argument('--out', default=str(HERE / 'out'))
    ap.add_argument('--chrome', default='google-chrome')
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    cache = out / 'images-lenormand'; cache.mkdir(exist_ok=True)
    ids = a.cards.split(',') if a.cards else [c for c in ORDER if (DATA / f'{c}.json').exists()]
    css = (CSS + EXTRA).replace('FONTS', (HERE / 'fonts').resolve().as_uri()).replace('STARS', STARS_SVG.replace('#', '%23'))
    for lang in a.langs.split(','):
        pages = [] if a.no_front else front(lang)
        for c in ids:
            img, ratio = card_image(c, cache)
            pages += card_pages(json.loads((DATA / f'{c}.json').read_text()), lang, img, ratio, len(pages) + 1)
        if not a.no_front:
            pages += reading_list(lang, len(pages) + 1)
        render(a.chrome, ''.join(pages), css, lang, out / f'baralho-cigano-{lang}.pdf')
        render(a.chrome, impose(pages), css + SHEET, lang, out / f'baralho-cigano-{lang}-print.pdf')


if __name__ == '__main__':
    main()
