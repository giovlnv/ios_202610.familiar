import { useRef, useState } from 'react';
import { GestureResponderEvent, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Ionicons from '@expo/vector-icons/Ionicons';
import { t as tr } from '../i18n';
import { c, themed } from '../theme';
import { LARGE, NAMED } from '../cardSize';

const THUMB = 26;

export default function CardSizeSlider({ value, onChange }: { value: number; onChange: (stop: number) => void }) {
  const [w, setW] = useState(0);
  const offset = useRef(0);
  const go = (e: GestureResponderEvent) => {
    if (!w) return;
    const stop = Math.max(0, Math.min(LARGE, Math.round(((e.nativeEvent.pageX + offset.current) / w) * LARGE)));
    if (stop === value) return;
    Haptics.selectionAsync();
    onChange(stop);
  };
  const label = NAMED.find((n) => n.stop === value)?.label;
  const step = (d: number) => {
    const v = value + d;
    if (v >= 0 && v <= LARGE) onChange(v);
  };

  return (
    <View style={{ gap: 6 }}>
      <View style={s.row}>
        <Ionicons name="tablet-portrait-outline" size={18} color={c.dim} />
        <Text style={s.label}>{tr('Card size')}</Text>
      </View>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          offset.current = e.nativeEvent.locationX - THUMB / 2 - e.nativeEvent.pageX;
          go(e);
        }}
        onResponderMove={go}
        style={s.hit}
        onLayout={(e) => setW(e.nativeEvent.layout.width - THUMB)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={tr('Card size')}
        accessibilityValue={{ text: label ? tr(label) : `${value + 1} / ${LARGE + 1}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <View pointerEvents="none" style={s.track} />
        {Array.from({ length: LARGE + 1 }, (_, i) => (
          <View key={i} pointerEvents="none" style={[s.dot, { left: (w * i) / LARGE + THUMB / 2 - 3 }, i <= value && s.dotOn]} />
        ))}
        <View pointerEvents="none" style={[s.thumb, { left: (w * value) / LARGE }]} />
      </View>
      <View style={{ height: 18 }}>
        {NAMED.map((n) => (
          <Text
            key={n.stop}
            style={[s.stop, { left: (w * n.stop) / LARGE + THUMB / 2 - 40 }, n.stop === value && s.stopOn]}
          >
            {tr(n.label)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const s = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { flex: 1, color: c.text, fontSize: 15 },
  hit: { height: 40, justifyContent: 'center' },
  track: { position: 'absolute', left: THUMB / 2, right: THUMB / 2, height: 4, borderRadius: 2, backgroundColor: c.raised },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3, backgroundColor: c.line },
  dotOn: { backgroundColor: c.gold },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: c.gold, borderWidth: 3, borderColor: c.panel },
  stop: { position: 'absolute', width: 80, textAlign: 'center', color: c.dim, fontSize: 12 },
  stopOn: { color: c.gold, fontWeight: '700' },
}));
