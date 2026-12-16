import type { ReactNode } from 'react';
import { Image, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { t as tr } from '../i18n';
import { FamiliarArt } from './Familiar';
import { Pressable } from './Pressable';
import { withYou } from '../familiar';
import { Crop, intro, IntroPage, L, lx, RWS_RATIO, rwsUri, Study, TINTS } from '../cardStudy';
import { c, F, themed } from '../theme';

type Art = { uri?: (id: string) => string | undefined; ratio?: number };

export function SymbolDot({ id, crop, size, uri = rwsUri, ratio = RWS_RATIO }: { id: string; crop: Crop; size: number } & Art) {
  const w = size / (2 * crop.r);
  return (
    <View style={[s.dot, { width: size, height: size, borderRadius: size / 2 }]}>
      <Image
        source={{ uri: uri(id) }}
        resizeMode="stretch"
        style={{ position: 'absolute', width: w, height: w * ratio, left: -(crop.x - crop.r) * w, top: -(crop.y * ratio - crop.r) * w }}
      />
    </View>
  );
}

const Bullets = ({ items }: { items: string[] }) =>
  items.length ? (
    <View style={{ gap: 2 }}>
      {items.map((t) => (
        <Text key={t} style={s.li}>
          <Text style={s.star}>✦ </Text>
          {t}
        </Text>
      ))}
    </View>
  ) : (
    <Text style={s.none}>–</Text>
  );

/** One card's study; `head` goes under the intro, `children` open the "In a reading" section. */
export function CardStudyView({ d, uri = rwsUri, ratio = RWS_RATIO, head, children }: { d: Study; head?: ReactNode; children?: ReactNode } & Art) {
  return (
    <View style={{ gap: 14 }}>
      <View style={s.head}>
        <Image source={{ uri: uri(d.id) }} style={[s.card, { height: 110 * ratio }]} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.name}>{lx(d.name).toUpperCase()}</Text>
          <Text style={s.sub}>{lx(d.subtitle)}</Text>
          <Text style={s.text}>{lx(d.intro)}</Text>
          {head}
        </View>
      </View>

      <Text accessibilityRole="header" style={s.h3}>{lx({ pt: 'Símbolos', en: 'Symbols' })}</Text>
      {d.symbols.map((x) => (
        <View key={x.key} style={s.row}>
          <SymbolDot id={d.id} crop={x.crop} size={64} uri={uri} ratio={ratio} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={s.h4}>{lx(x.title)}</Text>
            <Bullets items={lx(x.keywords)} />
          </View>
        </View>
      ))}

      <Text accessibilityRole="header" style={s.h3}>{lx({ pt: 'Cores', en: 'Colours' })}</Text>
      <View style={s.grid}>
        {d.colours.map((x) => (
          <View key={x.hex} style={[s.row, s.half]}>
            <View style={[s.sw, { backgroundColor: x.hex }]} />
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={s.h4}>{lx(x.name)}</Text>
              <Bullets items={lx(x.keywords)} />
            </View>
          </View>
        ))}
      </View>

      <Text accessibilityRole="header" style={s.h3}>{lx({ pt: 'Na leitura', en: 'In a reading' })}</Text>
      {children}
      <View style={s.sum}>
        {lx(d.summary).map((t) => (
          <Text key={t} style={[s.text, { textAlign: 'center' }]}>
            {t}
          </Text>
        ))}
      </View>
      {d.planes.map((p) => {
        const items = lx(p.bullets);
        const dark = p.id === 'challenge';
        return (
          <View key={p.id} style={[s.plane, { borderLeftColor: TINTS[p.id] ?? c.gold }, dark && s.challenge]}>
            <Text accessibilityRole="header" style={[s.h4, dark && { color: c.gold }]}>{lx(p.title)}</Text>
            <Bullets items={items} />
            {!!items.length && <Text style={s.q}>{lx(p.line)}</Text>}
          </View>
        );
      })}
    </View>
  );
}

export function IntroPartsView({ p }: { p: { title: L; lead: L; parts: { title: L; text: L }[]; dash?: L; credit?: L } }) {
  return (
    <View style={{ gap: 14 }}>
      <Text style={s.title}>{lx(p.title)}</Text>
      <Text style={s.lead}>{lx(p.lead)}</Text>
      {p.parts.map((x) => (
        <View key={x.title.en} style={s.part}>
          <Text accessibilityRole="header" style={s.h4}>{lx(x.title)}</Text>
          <Text style={s.text}>{lx(x.text)}</Text>
        </View>
      ))}
      {!!p.dash && <Text style={s.q}>– {lx(p.dash)}</Text>}
      {!!p.credit && <Text style={s.credit}>{lx(p.credit)}</Text>}
    </View>
  );
}

export function IntroView({ page }: { page: IntroPage }) {
  if (page === 'how-to') return <IntroPartsView p={intro.howTo} />;
  if (page === 'colours') {
    const k = intro.colours;
    return (
      <View style={{ gap: 14 }}>
        <Text style={s.title}>{lx(k.title)}</Text>
        <Text style={s.lead}>{lx(k.lead)}</Text>
        {k.list.map((x) => (
          <View key={x.hex} style={s.row}>
            <View style={[s.sw, { width: 34, height: 34, borderRadius: 17, backgroundColor: x.hex }]} />
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" style={s.h4}>{lx(x.name)}</Text>
              <Text style={s.text}>{lx(x.keywords)}</Text>
            </View>
          </View>
        ))}
        <Text style={s.q}>{lx(k.sky)}</Text>
      </View>
    );
  }
  const p = intro.planes;
  return (
    <View style={{ gap: 12 }}>
      <Text style={s.title}>{lx(p.title)}</Text>
      <Text style={s.lead}>{lx(p.lead)}</Text>
      {p.list.map((x) => (
        <View key={x.id} style={[s.plane, { borderLeftColor: TINTS[x.id] ?? c.gold }, x.id === 'challenge' && s.challenge]}>
          <Text accessibilityRole="header" style={[s.h4, x.id === 'challenge' && { color: c.gold }]}>{lx(x.name)}</Text>
          <Text style={s.text}>{lx(x.text)}</Text>
        </View>
      ))}
    </View>
  );
}

/** Cover B: the familiar with you in front of a golden moon. */
export function BookletCover({ size }: { size: number }) {
  return (
    <View style={[s.cover, { height: size * 1.05 }]}>
      <View style={[s.glow, { width: size * 0.82, height: size * 0.82, borderRadius: size, top: size * 0.08 }]} />
      <View style={[s.moon, { width: size * 0.7, height: size * 0.7, borderRadius: size, top: size * 0.14 }]} />
      <View style={{ position: 'absolute', top: size * 0.22 }}>
        <FamiliarArt familiar={withYou()} size={size * 0.72} alive />
      </View>
    </View>
  );
}

/** Cover, title, tagline and the two ways in, at the top of a booklet's list page. */
export function BookletHead({ cover, title, tagline, count, onStart, onCards }: { cover?: ReactNode; title: L; tagline: L; count?: string; onStart: () => void; onCards?: () => void }) {
  return (
    <View style={s.top}>
      {cover ?? <BookletCover size={260} />}
      <Text style={[s.title, { marginTop: 4 }]}>{lx(title)}</Text>
      <Text style={s.tag}>{lx(tagline)}</Text>
      {!!count && <Text style={s.count}>{count}</Text>}
      <Pressable style={s.start} onPress={onStart}>
        <Text style={s.startText}>{tr("Start reading")}</Text>
      </Pressable>
      {!!onCards && (
        <Pressable onPress={onCards}>
          <Text style={s.link}>{tr("Go to the cards")}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Previous / next buttons at the foot of a booklet page. */
export function StudyNav({ prev, next, label, go }: { prev?: string; next?: string; label: (id: string) => string; go: (id: string) => void }) {
  return (
    <View style={s.nav}>
      {prev ? (
        <Pressable style={s.btn} onPress={() => go(prev)}>
          <Ionicons name="chevron-back" size={16} color={c.gold} />
          <Text style={s.btnText} numberOfLines={1}>{label(prev)}</Text>
        </Pressable>
      ) : (
        <View />
      )}
      {next && (
        <Pressable style={[s.btn, { justifyContent: 'flex-end' }]} onPress={() => go(next)}>
          <Text style={s.btnText} numberOfLines={1}>{label(next)}</Text>
          <Ionicons name="chevron-forward" size={16} color={c.gold} />
        </Pressable>
      )}
    </View>
  );
}

export const s = themed(() => ({
  dot: { overflow: 'hidden', borderWidth: 1.5, borderColor: c.gold, backgroundColor: c.panel },
  head: { flexDirection: 'row', gap: 14 },
  card: { width: 110, borderRadius: 6, borderWidth: 1.5, borderColor: c.gold },
  name: { color: c.text, fontFamily: F.heading, fontSize: 28, letterSpacing: 1.5 },
  sub: { color: c.gold, fontFamily: F.headingItalic, fontSize: 15 },
  title: { color: c.text, fontFamily: F.heading, fontSize: 28, textAlign: 'center' },
  lead: { color: c.text, fontSize: 17, lineHeight: 25, textAlign: 'center' },
  text: { color: c.text, fontSize: 17, lineHeight: 25 },
  h3: { color: c.gold, fontFamily: F.heading, fontSize: 15, letterSpacing: 2, textTransform: 'uppercase', borderTopWidth: 1, borderTopColor: c.gold, paddingTop: 10, marginTop: 6 },
  h4: { color: c.text, fontFamily: F.heading, fontSize: 17, marginBottom: 3 },
  li: { color: c.text, fontSize: 17, lineHeight: 25 },
  star: { color: c.gold, fontSize: 11 },
  none: { color: c.dim, fontSize: 17 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  half: { width: '50%', paddingRight: 8 },
  sw: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: c.line },
  sum: { gap: 2, paddingVertical: 4 },
  plane: { backgroundColor: c.panel, borderRadius: 12, padding: 14, borderLeftWidth: 4, gap: 2 },
  challenge: { backgroundColor: c.raised, borderLeftColor: c.gold },
  q: { color: c.dim, fontFamily: F.headingItalic, fontSize: 15, lineHeight: 21, marginTop: 6 },
  part: { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 },
  cover: { alignItems: 'center', overflow: 'hidden' },
  glow: { position: 'absolute', backgroundColor: c.gold, opacity: 0.12 },
  moon: { position: 'absolute', backgroundColor: c.gold },
  credit: { color: c.dim, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  top: { alignItems: 'center', gap: 4, marginBottom: 8 },
  tag: { color: c.gold, fontFamily: F.headingItalic, fontSize: 17 },
  count: { color: c.dim, fontSize: 13, marginTop: 4 },
  start: { backgroundColor: c.gold, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 28, marginTop: 12 },
  startText: { color: c.bg, fontWeight: '700', fontSize: 17 },
  link: { fontSize: 15, color: c.gold, fontWeight: '600', marginTop: 12 },
  nav: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 24 },
  btn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.panel, borderRadius: 12, padding: 12, maxWidth: '50%' },
  btnText: { fontSize: 15, color: c.gold, fontWeight: '600', flexShrink: 1 },
}));
