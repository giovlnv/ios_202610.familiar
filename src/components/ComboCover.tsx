import { Image, View } from 'react-native';
import { rwsUri } from '../cardStudy';
import { c, themed } from '../theme';

/** Two cards leaning on each other in front of the booklet's golden moon. */
export function ComboCover({ size, a = 'm19', b = 'm21' }: { size: number; a?: string; b?: string }) {
  const w = size * 0.42;
  const card = { width: w, height: w * 1.72, borderRadius: w * 0.06, top: size * 0.14 };
  return (
    <View style={[s.cover, { width: size, height: size * 1.05 }]}>
      <View style={[s.moon, { width: size * 0.82, height: size * 0.82, borderRadius: size, top: size * 0.08 }]} />
      <Image source={{ uri: rwsUri(a) }} style={[s.card, card, { left: size * 0.16, transform: [{ rotate: '-8deg' }] }]} />
      <Image source={{ uri: rwsUri(b) }} style={[s.card, card, { left: size * 0.42, transform: [{ rotate: '8deg' }] }]} />
    </View>
  );
}

const s = themed(() => ({
  cover: { overflow: 'hidden' },
  moon: { position: 'absolute', alignSelf: 'center', backgroundColor: c.gold, opacity: 0.18 },
  card: { position: 'absolute', borderWidth: 1.5, borderColor: c.gold, backgroundColor: c.panel },
}));
