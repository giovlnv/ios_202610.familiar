/** Tester build: the calliope address and token, and the books there. Books with audio come in by themselves; the others are imported and voiced on this iPhone. */
import { t as tr, errorText } from '../../../../i18n';
import { useCallback, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { CalliopeBook, downloadEpub, idOf, listCalliope, loadConnection } from '../../../../calliope';
import { getAres, setAres } from '../../../../sync';
import { listBooks, refreshStreamingBooks } from '../../../../storage';
import { syncAudioBooks } from '../../../../tracker';
import { c } from '../../../../theme';
import { Btn, Page, ss } from '../../../../components/settings-ui';

export default function Calliope() {
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  const [books, setBooks] = useState<CalliopeBook[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const a = await getAres('calliope');
    setSaved(!!a);
    if (a) setUrl((u) => u || a.url);
    await loadConnection();
    if (a) setBooks(await listCalliope().catch((e) => (Alert.alert(tr('Something went wrong'), errorText(e)), null)));
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      Alert.alert(tr('Something went wrong'), errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run(tr('Working…'), async () => {
      await setAres(url, token || (await getAres('calliope'))?.token || '', 'calliope');
      setToken('');
      await load();
      await refreshStreamingBooks();
      syncAudioBooks();
      setBooks((x) => x && [...x]);
    });

  const lib = listBooks();
  const local = (b: CalliopeBook) => lib.find((x) => (b.audio ? idOf(x.folder, x.book) === b.id : x.book.title === b.title));
  const get = (b: CalliopeBook) =>
    b.audio
      ? run(tr('Working…'), async () => (await refreshStreamingBooks(), syncAudioBooks(), setBooks((x) => x && [...x])))
      : run(tr('Getting {0}…', { 0: b.title }), async () =>
          router.push({ pathname: '/import', params: { file: await downloadEpub(b.id), title: b.title, calliope: '1' } }),
        );

  return (
    <Page>
      <Text accessibilityRole="header" style={ss.h2}>{tr('Connection')}</Text>
      <Text style={ss.p}>{tr('Paste the address and token you were given. Only books come from there: your notes and readings stay on this iPhone.')}</Text>
      <View style={ss.card}>
        <TextInput style={ss.input} placeholder={tr('Address (https://…)')} placeholderTextColor={c.dim} autoCapitalize="none" autoCorrect={false} keyboardType="url" value={url} onChangeText={setUrl} />
        <TextInput
          style={ss.input}
          placeholder={saved ? tr('Saved — paste a new token to replace') : tr('Token')}
          placeholderTextColor={c.dim}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
          value={token}
          onChangeText={setToken}
        />
        <View style={ss.row}>
          <Btn label={tr('Save')} primary onPress={save} />
        </View>
      </View>
      {busy && <Text style={ss.meta}>{busy}</Text>}
      {books && (
        <>
          <Text accessibilityRole="header" style={ss.h2}>{tr('Books')}</Text>
          <Text style={ss.p}>{tr('Books with audio come into your library by themselves. The others are voiced on this iPhone once you get them.')}</Text>
          {books.map((b) => {
            const have = local(b);
            return (
              <View key={b.id} style={ss.card}>
                <Text style={{ color: c.text, fontSize: 16, fontWeight: '600' }}>{b.title}</Text>
                <Text style={ss.meta}>{[b.authors.join(', '), b.audio ? tr('Audio') : tr('Text, voiced on this iPhone')].filter(Boolean).join(' · ')}</Text>
                <View style={ss.row}>
                  {have ? (
                    <Btn label={tr('Open')} onPress={() => router.push({ pathname: '/book/[id]', params: { id: have.folder } })} />
                  ) : (
                    <Btn label={b.audio ? tr('Add to library') : tr('Get the book')} primary onPress={() => get(b)} />
                  )}
                </View>
              </View>
            );
          })}
        </>
      )}
    </Page>
  );
}
