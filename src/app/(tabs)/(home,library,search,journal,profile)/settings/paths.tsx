import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable } from '../../../../components/Pressable';
import { allPaths, getOnboarding, setOnboarding } from '../../../../familiar';
import { loadJournal, readingSystem, updateJournal } from '../../../../journal';
import { removeSubject, useStudy } from '../../../../study';
import { deleteSystem } from '../../../../decks';
import { getSystem } from '../../../../systems';
import { promptSubject } from '../../../../components/StudyEditors';
import { Page, ss } from '../../../../components/settings-ui';
import { t as tr } from '../../../../i18n';
import { c, themed } from '../../../../theme';

export default function PathsSettings() {
  const study = useStudy();
  const [paths, setPaths] = useState(getOnboarding().paths ?? []);
  const list = allPaths();
  const save = (next: string[]) => (setOnboarding({ paths: next }), setPaths(next));

  const purge = (id: string): { what: string; run: () => void } | undefined => {
    if (id === 'tarot' || id === 'lenormand') {
      const n = loadJournal().readings.filter((r) => readingSystem(r) === id).length;
      if (n) return { what: tr('its {0} readings in the journal', { 0: n }), run: () => updateJournal((j) => (j.readings = j.readings.filter((r) => readingSystem(r) !== id))) };
      return;
    }
    const sys = getSystem(id);
    if (sys) return { what: tr('its {0} cards and their pictures (readings made with it stay in your journal, with the card names gone)', { 0: sys.cards.length }), run: () => deleteSystem(id) };
    const n = study.notes.filter((x) => x.subject === id).length;
    const k = study.cards.filter((x) => x.subject === id).length;
    if (n || k) return { what: tr('its {0} notes and {1} flashcards', { 0: n, 1: k }), run: () => removeSubject(id) };
  };

  const turnOff = (id: string, name: string) => {
    if (list.filter((p) => paths.includes(p.id)).length <= 1) return Alert.alert(tr('Keep at least one path'), tr('Turn another path on first.'));
    const hide = () => save(paths.filter((p) => p !== id));
    const del = purge(id);
    if (!del) return hide();
    Alert.alert(tr('Hide {0}?', { 0: name }), tr('Hide keeps everything, and it comes back when you turn it on. Hide and delete also deletes {0}. Books stay in your library.', { 0: del.what }), [
      { text: tr('Hide'), isPreferred: true, onPress: hide },
      { text: tr('Hide and delete'), style: 'destructive', onPress: () => (hide(), del.run()) },
      { text: tr('Cancel'), style: 'cancel' },
    ]);
  };

  return (
    <Page>
      <Text style={ss.p}>{tr('The paths your familiar walks with you. A hidden path keeps its notes, readings and books, and comes back when you turn it on.')}</Text>
      {list.map((p) => {
        const on = paths.includes(p.id);
        return (
          <Pressable key={p.id} style={s.row} onPress={() => (on ? turnOff(p.id, p.name) : save([...paths, p.id]))} accessibilityState={{ checked: on }}>
            <View style={[s.chip, { backgroundColor: p.color + '29' }]}>
              <View style={[s.dot, { backgroundColor: p.color }]} />
            </View>
            <Text style={s.title}>{p.name}</Text>
            <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? c.gold : c.line} />
          </Pressable>
        );
      })}
      <Pressable style={s.row} onPress={() => promptSubject(() => setPaths(getOnboarding().paths ?? []))}>
        <View style={[s.chip, { backgroundColor: c.raised }]}>
          <Ionicons name="add" size={16} color={c.gold} />
        </View>
        <Text style={s.title}>{tr('Something else…')}</Text>
      </Pressable>
    </Page>
  );
}

const s = themed(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.panel, borderRadius: 14, padding: 12, marginBottom: 10 },
  chip: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  title: { color: c.text, fontSize: 15, fontWeight: '600', flex: 1 },
}));
