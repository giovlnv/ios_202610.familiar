import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { t as tr } from '../i18n';
import { L, lx } from '../cardStudy';
import { CiganoStudy, ciganoReading, DONDORF_RATIO, dondorfUri, hasDondorf } from '../cigano';
import { useDecks } from './Cards';
import { CardStudyView, s as cs } from './CardStudy';
import { FamiliarArt } from './Familiar';
import { Pressable } from './Pressable';
import { SHADOW } from '../familiar';
import { c, F, themed } from '../theme';

/** The printed cover: Shadow reading on a framed cream page, the same in light and dark palettes. */
export function CiganoCover({ size }: { size: number }) {
  const h = size * 1.05;
  const w = h / Math.SQRT2;
  const f = w * 0.05;
  return (
    <View style={[s.paper, { width: w, height: h, borderRadius: w * 0.03 }]}>
      <View style={[s.frame, { inset: f, borderWidth: Math.max(1, w * 0.004), borderRadius: w * 0.02 }]} />
      <View style={[s.frame, { inset: f * 1.3, opacity: 0.5, borderRadius: w * 0.014 }]} />
      <Text style={[s.word, { marginTop: h * 0.1, fontSize: w * 0.05, letterSpacing: w * 0.02 }]}>FAMILIAR</Text>
      <View style={{ marginTop: h * 0.03 }}>
        <FamiliarArt familiar={SHADOW} pose="reading" size={w} alive />
      </View>
    </View>
  );
}

/** Quiet line when the Dondorf deck the study is drawn on isn't on the phone. */
export function DondorfNote() {
  useDecks();
  if (hasDondorf()) return null;
  return (
    <View style={s.note}>
      <Text style={s.noteText}>{tr("The Dondorf (1910) card photos are not on this phone yet.")}</Text>
      <Pressable accessibilityRole="button" onPress={() => router.push('/settings/decks/lenormand')}>
        <Text style={s.link}>{tr("Download them in Settings → Lenormand")}</Text>
      </Pressable>
    </View>
  );
}

export function CiganoStudyView({ d }: { d: CiganoStudy }) {
  const r = d.reading;
  const t = r.tradition;
  const trad = [
    t?.entity && lx(t.entity),
    t?.herbs && `${tr("herbs")}: ${lx(t.herbs)}`,
    t?.florals && `${tr("flower remedies")}: ${lx(t.florals)}`,
  ].filter(Boolean);
  const rows: [string, L][] = [
    [tr("Polarity"), r.polarity],
    [tr("As a person"), r.person],
    [tr("In a pair"), r.pair],
  ];
  const verse = d.verse && (
    <Text style={s.verse}>
      <Text style={s.label}>{tr("The verse:")} </Text>
      {lx(d.verse)}
    </Text>
  );
  return (
    <CardStudyView d={d} uri={dondorfUri} ratio={DONDORF_RATIO} head={verse}>
      {rows.map(([title, text]) => (
        <View key={title}>
          <Text accessibilityRole="header" style={cs.h4}>{title}</Text>
          <Text style={cs.text}>{lx(text)}</Text>
        </View>
      ))}
      {!!trad.length && (
        <Text style={[cs.text, s.trad]}>
          <Text style={s.label}>{tr("In the Brazilian tradition:")} </Text>
          {trad.join(' · ')}
        </Text>
      )}
    </CardStudyView>
  );
}

export function ReadingList() {
  const r = ciganoReading;
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={s.h2}>{lx(r.title)}</Text>
      <Text style={cs.text}>{lx(r.lead)}</Text>
      {r.books.map((b) => (
        <View key={b.title} style={cs.part}>
          <Text style={cs.h4}>{b.title}</Text>
          <Text style={s.by}>{b.author}</Text>
          <Text style={cs.text}>{lx(b.note)}</Text>
        </View>
      ))}
    </View>
  );
}

const s = themed(() => ({
  paper: { backgroundColor: '#FBF7EF', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: c.line },
  frame: { position: 'absolute', borderWidth: 1, borderColor: '#D9B45B' },
  word: { color: '#9A7420', fontFamily: F.heading },
  note: { alignItems: 'center', gap: 4, paddingVertical: 10 },
  noteText: { color: c.dim, fontSize: 14, textAlign: 'center' },
  link: { color: c.gold, fontSize: 15, fontWeight: '600' },
  verse: { color: c.text, fontFamily: F.headingItalic, fontSize: 15, lineHeight: 21, marginTop: 4 },
  label: { color: c.gold, fontFamily: F.heading, fontStyle: 'normal' },
  trad: { backgroundColor: c.panel, borderRadius: 12, padding: 14 },
  h2: { color: c.text, fontSize: 22, marginTop: 24, fontFamily: F.heading },
  by: { color: c.gold, fontFamily: F.headingItalic, fontSize: 15, marginBottom: 2 },
}));
