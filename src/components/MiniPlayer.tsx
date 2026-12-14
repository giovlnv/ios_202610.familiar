import { t as tr } from '../i18n';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Marquee } from './Marquee';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { usePlayback } from '../playback';
import { c, themed } from '../theme';

export default function MiniPlayer() {
  const { item, sec, t, status, toggle, skip, stop, setMiniH, preparing } = usePlayback();
  const section = item?.book.sections[sec];
  const endT = status.duration || 0;
  if (!item || !section) return null;
  const open = () => router.push({ pathname: '/player/[id]', params: { id: item.folder } });
  return (
    <View style={s.card} onLayout={(e) => setMiniH(e.nativeEvent.layout.height + 16)}>
      <View style={s.bar}>
        <View style={[s.fill, { width: `${endT ? Math.min(1, t / endT) * 100 : 0}%` }]} />
      </View>
      <View style={s.row}>
        <Pressable style={{ flex: 1 }} onPress={open}>
          <Marquee style={s.title}>{section.title}</Marquee>
          <Text style={s.kind}>{tr("Reading")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("Back 15 seconds")} onPress={() => skip(-15)} hitSlop={8}>
          <Ionicons name="arrow-undo" size={22} color={c.text} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? tr("Pause") : tr("Play")} onPress={toggle} hitSlop={8}>
          {preparing ? <ActivityIndicator color={c.gold} /> : <Ionicons name={status.playing ? 'pause' : 'play'} size={28} color={c.gold} />}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("Stop")} onPress={stop} hitSlop={8}>
          <Ionicons name="close" size={22} color={c.dim} />
        </Pressable>
      </View>
    </View>
  );
}

const s = themed(() => ({
  card: {
    marginHorizontal: 8,
    marginBottom: 8,
    backgroundColor: c.panel,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.line,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  bar: { height: 2, backgroundColor: c.line },
  fill: { height: 2, backgroundColor: c.gold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 14, paddingTop: 10 },
  title: { color: c.text, fontSize: 15, fontWeight: '600' },
  kind: { color: c.gold, fontSize: 11, fontWeight: '700', marginTop: 2 },
  text: { color: c.text, fontSize: 15, lineHeight: 21, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 },
}));
