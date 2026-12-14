import { Alert } from 'react-native';
import { File, Paths } from 'expo-file-system';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { downloadRws, listDecks } from './decks';
import { t as tr } from './i18n';
import { mb, netKind, photoStep, RWS_BYTES } from './photos';

const PROBE = 'https://github.com/giovlnv/ios_202610.familiar/releases/download/deck-rws/deck.json';
const doneFlag = () => new File(Paths.document, '.first-open-photos');
const waitFlag = () => new File(Paths.document, '.rws-photos-wait');
const mark = (f: File) => (f.create({ overwrite: true }), f.write(String(Date.now())));

/** blob-util's wifiOnly turns cellular access off on the request, so the probe only succeeds on Wi-Fi. */
const probe = (wifiOnly: boolean) =>
  ReactNativeBlobUtil.config({ wifiOnly, timeout: 10_000 })
    .fetch('GET', PROBE)
    .then((r) => r.info().status < 400, () => false);

export type PhotoStatus = { state: 'idle' | 'downloading' | 'failed'; done: number; total: number };
let status: PhotoStatus = { state: 'idle', done: 0, total: 0 };
let asking = false;
const listeners = new Set<() => void>();
export const photoStatus = () => status;
export const onPhotos = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
const set = (s: PhotoStatus) => ((status = s), listeners.forEach((fn) => fn()));
export const photosSize = () => tr('~{0} MB', { 0: mb(RWS_BYTES) });

export async function getPhotos() {
  if (status.state === 'downloading') return;
  set({ state: 'downloading', done: 0, total: 0 });
  try {
    await downloadRws((done, total) => set({ state: 'downloading', done, total }));
    mark(doneFlag());
    if (waitFlag().exists) waitFlag().delete();
    set({ state: 'idle', done: 0, total: 0 });
  } catch {
    set({ state: 'failed', done: 0, total: 0 });
  }
}

/** On launch and foreground: fetch the photos on Wi-Fi, ask first on cellular, wait while offline. */
export async function firstPhotos() {
  if (doneFlag().exists || asking || status.state === 'downloading') return;
  asking = true;
  const hasDeck = listDecks('tarot').length > 0;
  const step = photoStep({ done: false, hasDeck, waiting: waitFlag().exists, net: hasDeck ? 'offline' : await netKind(probe) });
  if (step !== 'ask') asking = false;
  if (step === 'done') mark(doneFlag());
  if (step === 'download') await getPhotos();
  if (step !== 'ask') return;
  Alert.alert(tr('Card photos'), tr('Download the Rider-Waite-Smith card photos ({0})?', { 0: photosSize() }), [
    { text: tr('Wait for Wi-Fi'), style: 'cancel', onPress: () => ((asking = false), mark(waitFlag())) },
    { text: tr('Download now'), onPress: () => ((asking = false), void getPhotos()) },
  ]);
}
