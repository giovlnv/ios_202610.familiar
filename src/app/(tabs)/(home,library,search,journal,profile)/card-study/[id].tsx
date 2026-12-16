import { t as tr } from '../../../../i18n';
import { Text } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { cardName } from '../../../../decks';
import { intro, IntroPage, lx, order, PAGES, study } from '../../../../cardStudy';
import { CardStudyView, IntroView, StudyNav } from '../../../../components/CardStudy';
import { PhotosNote } from '../../../../components/PhotosNote';
import { Page } from '../../../../components/settings-ui';
import { c, themed } from '../../../../theme';

const label = (id: string) =>
  id === 'how-to' ? lx(intro.howTo.title) : id === 'colours' ? lx(intro.colours.title) : id === 'planes' ? lx(intro.planes.title) : cardName(id);

export default function StudyPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const all = order();
  const i = all.indexOf(id);
  const d = study(id);
  const isIntro = (PAGES as readonly string[]).includes(id);
  const go = (to: string) => router.replace({ pathname: '/card-study/[id]', params: { id: to } });

  return (
    <Page>
      <PhotosNote />
      <Stack.Screen options={{ title: isIntro ? lx(intro.title) : label(id) }} />
      {isIntro ? <IntroView page={id as IntroPage} /> : d ? <CardStudyView d={d} /> : <Text style={s.dim}>{tr("This card has no study yet.")}</Text>}
      <StudyNav prev={all[i - 1]} next={all[i + 1]} label={label} go={go} />
    </Page>
  );
}

const s = themed(() => ({
  dim: { fontSize: 15, color: c.dim, lineHeight: 21 },
}));
