import { t as tr, uiLang } from '../../../i18n';
import { useEffect, useReducer, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '../../../components/Pressable';
import { CardPicker } from '../../../components/Cards';
import { ComboCover } from '../../../components/ComboCover';
import { PhotosNote } from '../../../components/PhotosNote';
import { Page } from '../../../components/settings-ui';
import { cardName } from '../../../decks';
import { rwsUri } from '../../../cardStudy';
import { isComboCard, readingOf, T, TOTAL_PAIRS, tx } from '../../../combos';
import { comboStatus, combosVersion, loadCombo, onCombos, syncCombos, writtenPairs } from '../../../comboFiles';
import { c, F, themed } from '../../../theme';

const card = (id?: string) => (id && isComboCard(id) ? id : undefined);

export default function Combos() {
  const params = useLocalSearchParams<{ first?: string; second?: string }>();
  const [first, setFirst] = useState(card(params.first));
  const [second, setSecond] = useState(card(params.second));
  const [picking, setPicking] = useState<0 | 1 | null>(null);
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onCombos(bump), []);
  useEffect(() => void syncCombos(), []);
  const installed = combosVersion() > 0;
  const written = writtenPairs();
  const file = first && second && first !== second ? loadCombo(first, second) : null;
  const r = file && first ? readingOf(file, first) : undefined;
  const lang = uiLang();
  const t = <V,>(x: T<V>) => tx(x, lang);

  const slot = (i: 0 | 1, id?: string) => (
    <Pressable style={s.slot} onPress={() => setPicking(i)} accessibilityLabel={`${i ? tr('Second card') : tr('First card')}, ${id ? cardName(id) : tr('Choose a card')}`}>
      {id ? <Image source={{ uri: rwsUri(id) }} style={s.thumb} /> : <View style={[s.thumb, s.empty]}><Ionicons name="add" size={22} color={c.dim} /></View>}
      <Text style={s.small}>{i ? tr('Second card') : tr('First card')}</Text>
      <Text style={s.slotName} numberOfLines={2}>{id ? cardName(id) : tr('Choose a card')}</Text>
    </Pressable>
  );

  return (
    <Page>
      <View style={s.top}>
        <ComboCover size={200} a={first} b={second} />
        <Text style={s.title}>{tr('Card combinations')}</Text>
        <Text style={s.tag}>{tr('Two cards, in the order they came out')}</Text>
        {installed && <Text style={s.small}>{tr('{0} of {1} pairs written', { 0: written.toLocaleString(), 1: TOTAL_PAIRS.toLocaleString() })}</Text>}
      </View>
      <PhotosNote />

      <View style={s.slots}>
        {slot(0, first)}
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Swap the order')} hitSlop={10} style={s.swap} onPress={() => (setFirst(second), setSecond(first))}>
          <Ionicons name="swap-horizontal" size={22} color={c.gold} />
        </Pressable>
        {slot(1, second)}
      </View>

      {!first || !second ? null : first === second ? (
        <Text style={s.quiet}>{tr('Choose two different cards.')}</Text>
      ) : !installed ? (
        comboStatus() === 'failed' ? (
          <View style={s.note}>
            <Text style={s.quiet}>{tr("The combinations couldn't be downloaded.")}</Text>
            <Pressable onPress={() => syncCombos(true)}>
              <Text style={s.link}>{tr('Try again')}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={s.quiet}>{tr('Downloading the combinations…')}</Text>
        )
      ) : !r ? (
        <View style={s.note}>
          <Text style={s.h4}>{tr('Not written yet')}</Text>
          <Text style={s.quiet}>{tr('This pair is still being written. It shows up here once it is ready.')}</Text>
        </View>
      ) : (
        <View style={{ gap: 14, marginTop: 20 }}>
          <Text style={s.heading}>{t(r.title)}</Text>
          {lang === 'pt' && !r.title.pt && <Text style={s.small}>{tr('Only in English for now.')}</Text>}
          <Text accessibilityRole="header" style={s.h3}>{tr('Keywords')}</Text>
          <View style={{ gap: 2 }}>
            {t(r.keywords).map((k) => (
              <Text key={k} style={s.text}>
                <Text style={s.star}>✦ </Text>
                {k}
              </Text>
            ))}
          </View>
          <Text accessibilityRole="header" style={s.h3}>{tr('Summary')}</Text>
          <Text style={s.text}>{t(r.summary)}</Text>
          <Text accessibilityRole="header" style={s.h3}>{tr('Caution')}</Text>
          <Text style={s.text}>{t(r.negative)}</Text>
          <Text accessibilityRole="header" style={s.h3}>{tr('Advice')}</Text>
          <Text style={s.text}>{t(r.advice)}</Text>
          <Text accessibilityRole="header" style={s.h3}>{tr('When reversed')}</Text>
          {[
            { label: tr('{0} reversed', { 0: cardName(first) }), text: r.reversed.first },
            { label: tr('{0} reversed', { 0: cardName(second) }), text: r.reversed.second },
            { label: tr('Both reversed'), text: r.reversed.both },
          ].map((x) => (
            <View key={x.label} style={s.part}>
              <Text accessibilityRole="header" style={s.h4}>{x.label}</Text>
              <Text style={s.text}>{t(x.text)}</Text>
            </View>
          ))}
          <Text accessibilityRole="header" style={s.h3}>{tr('Jungian reading')}</Text>
          <Text style={s.text}>{t(r.jungian)}</Text>
        </View>
      )}

      <CardPicker
        visible={picking !== null}
        title={picking ? tr('Second card') : tr('First card')}
        onClose={() => setPicking(null)}
        onPick={(id) => (picking ? setSecond(id) : setFirst(id))}
      />
    </Page>
  );
}

const s = themed(() => ({
  top: { alignItems: 'center', gap: 4, marginBottom: 16 },
  title: { color: c.text, fontFamily: F.heading, fontSize: 28, marginTop: 4 },
  tag: { color: c.gold, fontFamily: F.headingItalic, fontSize: 17, textAlign: 'center' },
  small: { color: c.dim, fontSize: 13 },
  slots: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slot: { flex: 1, alignItems: 'center', gap: 4, backgroundColor: c.panel, borderRadius: 12, padding: 12 },
  slotName: { color: c.text, fontSize: 15, textAlign: 'center', minHeight: 40 },
  thumb: { width: 64, height: 110, borderRadius: 5, borderWidth: 1.5, borderColor: c.gold },
  empty: { borderStyle: 'dashed', borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  swap: { padding: 6 },
  note: { gap: 6, marginTop: 24, alignItems: 'center' },
  quiet: { color: c.dim, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 8 },
  link: { fontSize: 15, color: c.gold, fontWeight: '600', marginTop: 4 },
  heading: { color: c.text, fontFamily: F.heading, fontSize: 26, textAlign: 'center' },
  h3: { color: c.gold, fontFamily: F.heading, fontSize: 15, letterSpacing: 2, textTransform: 'uppercase', borderTopWidth: 1, borderTopColor: c.gold, paddingTop: 10, marginTop: 6 },
  h4: { color: c.text, fontFamily: F.heading, fontSize: 17, marginBottom: 3 },
  text: { color: c.text, fontSize: 17, lineHeight: 25 },
  star: { color: c.gold, fontSize: 11 },
  part: { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 },
}));
