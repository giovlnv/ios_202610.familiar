import { router, Stack, useLocalSearchParams } from 'expo-router';
import { IntroPartsView, StudyNav } from '../../../../components/CardStudy';
import { CiganoStudyView, DondorfNote } from '../../../../components/cigano';
import { lx } from '../../../../cardStudy';
import { ciganoIntro, ciganoOrder, ciganoStudy, introPage } from '../../../../cigano';
import { Page } from '../../../../components/settings-ui';

const label = (id: string) => lx(introPage(id)?.title ?? ciganoStudy(id)?.name ?? { pt: id, en: id });

export default function CiganoPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const all = ciganoOrder();
  const i = all.indexOf(id);
  const p = introPage(id);
  const d = ciganoStudy(id);
  const go = (to: string) => router.replace({ pathname: '/cigano/[id]', params: { id: to } });

  return (
    <Page>
      <DondorfNote />
      <Stack.Screen options={{ title: p ? lx(ciganoIntro.title) : label(id) }} />
      {p ? <IntroPartsView p={p} /> : d && <CiganoStudyView d={d} />}
      <StudyNav prev={all[i - 1]} next={all[i + 1]} label={label} go={go} />
    </Page>
  );
}
