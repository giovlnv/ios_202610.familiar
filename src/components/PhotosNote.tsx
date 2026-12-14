import { useEffect, useReducer } from 'react';
import { Text, View } from 'react-native';
import { t as tr } from '../i18n';
import { listDecks } from '../decks';
import { hasRws } from '../cardStudy';
import { getPhotos, onPhotos, photosSize, photoStatus } from '../photoFiles';
import { useDecks } from './Cards';
import { Pressable } from './Pressable';
import { c, themed } from '../theme';

/** Quiet line where card photos are missing: the study and combos need Rider-Waite-Smith, readings any tarot deck. */
export function PhotosNote({ any }: { any?: boolean }) {
  useDecks();
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onPhotos(bump), []);
  if (any ? listDecks('tarot').length : hasRws()) return null;
  const st = photoStatus();
  return (
    <View style={s.note}>
      <Text style={s.text}>
        {st.state === 'downloading'
          ? st.total ? tr('Downloading {0} of {1}…', { 0: st.done, 1: st.total }) : tr('Downloading the card photos…')
          : st.state === 'failed'
            ? tr("The card photos couldn't be downloaded.")
            : tr('The card photos are not on this phone yet.')}
      </Text>
      {st.state !== 'downloading' && (
        <Pressable accessibilityRole="button" onPress={getPhotos}>
          <Text style={s.link}>{tr('Download ({0})', { 0: photosSize() })}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = themed(() => ({
  note: { alignItems: 'center', gap: 4, paddingVertical: 10 },
  text: { color: c.dim, fontSize: 14, textAlign: 'center' },
  link: { color: c.gold, fontSize: 15, fontWeight: '600' },
}));
