import { t as tr } from '../../../../i18n';
import { Image, Text } from 'react-native';
import { Pressable } from '../../../../components/Pressable';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { lx } from '../../../../cardStudy';
import { ciganoIntro, ciganoOrder, ciganoStudy, dondorfUri, pageId } from '../../../../cigano';
import { BookletHead } from '../../../../components/CardStudy';
import { CiganoCover, DondorfNote, ReadingList } from '../../../../components/cigano';
import { Page } from '../../../../components/settings-ui';
import { c, F, themed } from '../../../../theme';

const open = (id: string) => router.push({ pathname: '/cigano/[id]', params: { id } });

export default function CiganoBooklet() {
  const cards = ciganoOrder().slice(ciganoIntro.pages.length);
  return (
    <Page>
      <DondorfNote />
      <BookletHead cover={<CiganoCover size={260} />} title={ciganoIntro.title} tagline={ciganoIntro.tagline} onStart={() => open(pageId(0))} onCards={() => open(cards[0])} />

      <Text accessibilityRole="header" style={s.h2}>{tr("Introduction")}</Text>
      {ciganoIntro.pages.map((p, i) => (
        <Pressable key={p.title.en} style={s.row} onPress={() => open(pageId(i))}>
          <Text style={[s.rowText, { flex: 1 }]}>{lx(p.title)}</Text>
          <Ionicons name="chevron-forward" size={16} color={c.dim} />
        </Pressable>
      ))}

      <Text accessibilityRole="header" style={s.h2}>{tr("The 36 cards")}</Text>
      {cards.map((id) => {
        const d = ciganoStudy(id)!;
        return (
          <Pressable key={id} style={s.row} onPress={() => open(id)}>
            <Image source={{ uri: dondorfUri(id) }} style={s.thumb} />
            <Text style={s.num}>{d.number}</Text>
            <Text style={[s.rowText, { flex: 1 }]}>{lx(d.name)}</Text>
            <Ionicons name="chevron-forward" size={16} color={c.dim} />
          </Pressable>
        );
      })}

      <ReadingList />
    </Page>
  );
}

const s = themed(() => ({
  h2: { color: c.text, fontSize: 22, marginTop: 24, marginBottom: 8, fontFamily: F.heading },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.panel, borderRadius: 12, padding: 12, marginBottom: 6 },
  rowText: { color: c.text, fontSize: 15 },
  num: { color: c.dim, fontSize: 13, width: 18, textAlign: 'right' },
  thumb: { width: 27, height: 44, borderRadius: 3 },
}));
