import { Linking, Text, View } from 'react-native';
import { router } from 'expo-router';
import { t as tr } from '../i18n';
import { L, lx } from '../cardStudy';
import { CiganoStudy, ciganoReading, ReadingGroup, DONDORF_RATIO, dondorfUri, hasDondorf } from '../cigano';
import { useDecks } from './Cards';
import { CardStudyView, CoverPage, s as cs } from './CardStudy';
import { FamiliarArt } from './Familiar';
import { Pressable } from './Pressable';
import { SHADOW } from '../familiar';
import { c, F, themed } from '../theme';

/** Shadow reading on a cream page. */
export function CiganoCover({ size }: { size: number }) {
  const h = size * 1.05;
  return (
    <CoverPage size={size} paper="#FBF7EF" word="#9A7420">
      <View style={{ marginTop: h * 0.03 }}>
        <FamiliarArt familiar={SHADOW} pose="reading" size={h / Math.SQRT2} alive />
      </View>
    </CoverPage>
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
    t.entity && lx(t.entity),
    t.herbs && `${tr("herbs")}: ${lx(t.herbs)}`,
    t.florals && `${tr("flower remedies")}: ${lx(t.florals)}`,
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
      <View style={s.trad}>
        <Text style={cs.text}>
          <Text style={s.label}>{tr("In the Brazilian tradition:")} </Text>
          {lx(t.text)}
        </Text>
        {!!trad.length && <Text style={s.links}>{trad.join(' · ')}</Text>}
      </View>
    </CardStudyView>
  );
}

function Reading({ g }: { g: ReadingGroup }) {
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={s.h2}>{lx(g.title)}</Text>
      <Text style={cs.text}>{lx(g.lead)}</Text>
      {g.books.map((b) => (
        <View key={b.title} style={cs.part}>
          <Text style={cs.h4}>{b.title}</Text>
          <Text style={s.by}>{b.author}</Text>
          <Text style={cs.text}>{lx(b.note)}</Text>
          {!!b.url && (
            <Pressable accessibilityRole="link" accessibilityLabel={tr("Read online") + ': ' + b.title} onPress={() => Linking.openURL(b.url!)}>
              <Text style={[s.link, { marginTop: 6 }]}>{tr("Read online")}</Text>
            </Pressable>
          )}
        </View>
      ))}
    </View>
  );
}

export function ReadingList() {
  return (
    <>
      <Reading g={ciganoReading} />
      <Reading g={ciganoReading.online} />
    </>
  );
}

const s = themed(() => ({
  note: { alignItems: 'center', gap: 4, paddingVertical: 10 },
  noteText: { color: c.dim, fontSize: 14, textAlign: 'center' },
  link: { color: c.gold, fontSize: 15, fontWeight: '600' },
  verse: { color: c.text, fontFamily: F.headingItalic, fontSize: 15, lineHeight: 21, marginTop: 4 },
  label: { color: c.gold, fontFamily: F.heading, fontStyle: 'normal' },
  trad: { backgroundColor: c.panel, borderRadius: 12, padding: 14, gap: 8 },
  links: { color: c.dim, fontSize: 14, lineHeight: 20 },
  h2: { color: c.text, fontSize: 22, marginTop: 24, fontFamily: F.heading },
  by: { color: c.gold, fontFamily: F.headingItalic, fontSize: 15, marginBottom: 2 },
}));
