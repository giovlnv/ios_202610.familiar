import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

const SPEED = 40;
const HOLD_START = 2500;
const HOLD_END = 1800;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** One-line title: scrolls horizontally only when it overflows (ellipsis with reduced motion). */
export function Marquee({ children, style, containerStyle }: { children: ReactNode; style?: StyleProp<TextStyle>; containerStyle?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [box, setBox] = useState(0);
  const [full, setFull] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const dist = Math.ceil(full - box);
  const scroll = !reduce && box > 0 && dist > 1;

  useEffect(() => {
    x.setValue(0);
    fade.setValue(1);
    if (!scroll) return;
    const t = (v: Animated.Value, toValue: number, duration: number, easing = Easing.bezier(0.65, 0, 0.35, 1)) =>
      Animated.timing(v, { toValue, duration, easing, useNativeDriver: true });
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(HOLD_START),
        t(x, -dist, Math.max(1200, (dist / SPEED) * 1000)),
        Animated.delay(HOLD_END),
        t(fade, 0, 160, Easing.bezier(0.4, 0, 1, 1)),
        t(x, 0, 0),
        t(fade, 1, 240, Easing.bezier(0.22, 1, 0.36, 1)),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scroll, dist, x, fade]);

  return (
    <View style={[s.box, containerStyle]} onLayout={(e) => setBox(e.nativeEvent.layout.width)}>
      <View style={s.measure} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={[style, s.natural]} onLayout={(e) => setFull(e.nativeEvent.layout.width)}>
          {children}
        </Text>
      </View>
      {scroll ? (
        <Animated.Text style={[style, s.natural, { width: full + 1, opacity: fade, transform: [{ translateX: x }] }]} numberOfLines={1}>
          {children}
        </Animated.Text>
      ) : (
        <Text style={style} numberOfLines={1}>
          {children}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { overflow: 'hidden', minWidth: 0 },
  measure: { position: 'absolute', left: 0, top: 0, width: 10000, flexDirection: 'row', opacity: 0 },
  natural: { flexShrink: 0, flexGrow: 0, flex: 0, alignSelf: 'flex-start', textAlign: 'left', marginHorizontal: 0 },
});
