import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AudioPlayer, AudioStatus, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { retireGithubLeftovers } from './retired';
import { AppState } from 'react-native';
import { remoteListen } from './calliope';
import { newest, stamp } from './positions';
import { flush, share } from './shared';
import { audioSource, clearOldExplanationAudio, LibraryItem, loadProgress, playable, refreshStreamingBooks, saveProgress } from './storage';
import { write } from './theme';
import { addListening } from './tracker';
import { isPhoneBook, liveFor, needsVoice, onVoicer, prepareBook, snapshot, want } from './voicer';
import VoicerHost from './components/VoicerHost';

export type SleepKind = 'off' | 'section' | number;
type Sleep = { kind: 'min'; until: number } | { kind: 'section' } | null;

type Playback = {
  item: LibraryItem | null;
  sec: number;
  rate: number;
  t: number;
  status: AudioStatus;
  player: AudioPlayer;
  open: (item: LibraryItem, start?: number, play?: boolean) => void;
  goTo: (i: number, time: number, play?: boolean) => void;
  skip: (d: number) => void;
  toggle: () => void;
  setRate: (r: number) => void;
  stop: () => void;
  miniH: number;
  setMiniH: (h: number) => void;
  sleep: Sleep;
  sleepLeft: number | null;
  setSleep: (k: SleepKind) => void;
  preparing: boolean;
};

const setVolume = (p: AudioPlayer, v: number) => {
  p.volume = v;
};

const Ctx = createContext<Playback | null>(null);
export const usePlayback = () => useContext(Ctx)!;
export const usePad = () => {
  const { item, miniH } = usePlayback();
  return item ? miniH : 0;
};

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 250 });
  const status = useAudioPlayerStatus(player);
  const [item, setItem] = useState<LibraryItem | null>(null);
  const [sec, setSec] = useState(0);
  const [rate, setRateState] = useState(1);
  const [miniH, setMiniH] = useState(0);
  const [sleep, setSleepState] = useState<Sleep>(null);
  const [now, setNow] = useState(() => Date.now());
  const done = useRef(new Set<string>());
  const pending = useRef<{ time: number; play: boolean } | null>(null);
  const t = status.currentTime ?? 0;
  const section = item?.book.sections[sec];
  const liveDur = useRef<number | null>(null);
  const [liveLen, setLiveLen] = useState<number | null>(null);
  const setLive = (v: number | null) => ((liveDur.current = v), setLiveLen(v));
  const waiting = useRef(false);
  const [, bump] = useState(0);

  const unsent = useRef(0);
  const lastSent = useRef(0);
  const shared = useRef<{ folder: string; i: number; time: number } | null>(null);
  /** keeps the spot (restamped only when it moved) and shares it with Calliope every 15 s, or now when forced */
  const save = (i: number, time: number, force = false) => {
    if (!item) return;
    const old = loadProgress(item.folder);
    const at = old.section !== i || Math.abs(old.time - time) >= 2 || !old.at ? Date.now() : old.at;
    saveProgress(item.folder, { section: i, time, done: [...done.current], at });
    const id = item.book.calibre_id;
    const was = shared.current;
    const moved = !was || was.folder !== item.folder || was.i !== i || Math.abs(was.time - time) >= 2;
    if (!id || !(moved || unsent.current >= 1) || (!force && Date.now() - lastSent.current < 15000)) return;
    lastSent.current = Date.now();
    shared.current = { folder: item.folder, i, time };
    share({ kind: 'listen', id, track: i + 1, seconds: Math.round(time), listened: Math.round(unsent.current), at });
    unsent.current = 0;
  };

  /** a newer spot from Calliope or the Kindle replaces this phone's */
  const catchUp = (it: LibraryItem) => {
    const id = it.book.calibre_id;
    if (!id) return;
    remoteListen(id).then((r) => {
      if (!r || live.current.item?.folder !== it.folder) return;
      const local = loadProgress(it.folder);
      const remote = { section: r.track - 1, time: r.seconds, at: stamp(r.updated) };
      if (remote.section >= it.book.sections.length || newest({ ...local, at: local.at ?? 0 }, remote) !== remote) return;
      saveProgress(it.folder, { ...local, section: remote.section, time: remote.time, at: remote.at });
      shared.current = { folder: it.folder, i: remote.section, time: remote.time };
      live.current.adopt(remote.section, remote.time);
    }, () => {});
  };

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
    refreshStreamingBooks().catch(() => {});
    void retireGithubLeftovers();
    clearOldExplanationAudio();
  }, []);

  const tryLive = () => {
    if (!item || !section || liveDur.current === null) return;
    const l = liveFor(item.folder, section.id) ?? (needsVoice(item.folder, item.book, section) ? null : { done: true, seconds: 0 });
    if (!l) return;
    const at = liveDur.current > 0 ? t : (pending.current?.time ?? 0);
    const play = waiting.current || status.playing || !!pending.current?.play;
    if (l.done) {
      setLive(null);
      waiting.current = false;
      pending.current = { time: at, play };
      return player.replace(audioSource(item.folder, section.audio));
    }
    const first = liveDur.current === 0 && l.seconds >= Math.max(6, at + 6);
    const grow = liveDur.current > 0 && (waiting.current || liveDur.current - t < 4) && l.seconds > liveDur.current + 3;
    if (!first && !grow) return;
    const snap = snapshot(liveFor(item.folder, section.id)!);
    setLive(snap.seconds);
    waiting.current = false;
    pending.current = { time: at, play };
    player.replace({ uri: snap.uri });
  };

  useEffect(
    () =>
      onVoicer(() => {
        bump((n) => n + 1);
        tryLive();
      }),
  );

  useEffect(() => {
    if (!item || !section) return;
    if (isPhoneBook(item.book)) prepareBook(item.book);
    if (needsVoice(item.folder, item.book, section)) {
      if (liveDur.current !== 0) player.pause();
      liveDur.current = 0;
      queueMicrotask(() => (setLiveLen(0), tryLive()));
    } else {
      liveDur.current = null;
      queueMicrotask(() => setLiveLen(null));
      player.replace(audioSource(item.folder, section.audio));
    }
    want(item.folder, item.book, sec);
    player.setActiveForLockScreen(true, { title: section.title, artist: item.book.title, albumTitle: item.book.title });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, sec]);

  const open = (next: LibraryItem, start?: number, play = false) => {
    if (!playable(next.book)) return;
    if (item?.folder === next.folder) {
      if (start !== undefined && start !== sec) goTo(start, 0, play || status.playing);
      else if (play && !status.playing) player.play();
      return;
    }
    if (item) save(sec, t, true);
    flushHeard();
    player.pause();
    const p = loadProgress(next.folder);
    const s = Math.min(start ?? p.section, next.book.sections.length - 1);
    done.current = new Set(p.done ?? []);
    pending.current = { time: start === undefined || start === p.section ? p.time : 0, play };
    setSec(s);
    setItem(next);
    write('last-book.txt', next.folder);
    if (start === undefined) catchUp(next);
  };

  const goTo = (i: number, time: number, play = status.playing) => {
    if (i === sec) {
      player.seekTo(time);
      if (play) player.play();
    } else {
      pending.current = { time, play };
      save(i, time, true);
      setSec(i);
    }
  };

  const ready = !!section && status.isLoaded && Math.abs((status.duration || 0) - (liveLen ?? section.duration)) < 3;
  useEffect(() => {
    if (!ready || !pending.current) return;
    const p = pending.current;
    pending.current = null;
    player.seekTo(p.time).then(() => {
      player.setPlaybackRate(rate, 'high');
      if (p.play) player.play();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sec, item]);

  const fallAsleep = () => {
    player.pause();
    setVolume(player, 1);
    queueMicrotask(() => setSleepState(null));
  };

  useEffect(() => {
    if (!status.didJustFinish || !item || !section) return;
    if (liveDur.current !== null) {
      waiting.current = true;
      return tryLive();
    }
    done.current.add(section.id);
    const stopHere = sleep && sleep.kind !== 'min';
    if (stopHere) queueMicrotask(() => setSleepState(null));
    if (sec < item.book.sections.length - 1) goTo(sec + 1, 0, !stopHere);
    else save(sec, 0, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.didJustFinish]);

  useEffect(() => {
    if (sleep?.kind !== 'min') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sleep]);

  useEffect(() => {
    if (!sleep || !status.playing) return;
    if (sleep.kind === 'min') {
      const left = (sleep.until - now) / 1000;
      if (left <= 0) fallAsleep();
      else setVolume(player, left < 10 ? Math.max(0.05, left / 10) : 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, t, sleep]);

  const setSleep = (k: SleepKind) => {
    setVolume(player, 1);
    if (k === 'off') return setSleepState(null);
    if (k === 'section') return setSleepState({ kind: 'section' });
    setNow(Date.now());
    setSleepState({ kind: 'min', until: Date.now() + k * 60000 });
  };

  const sleepLeft =
    sleep?.kind === 'min'
      ? Math.max(0, Math.round((sleep.until - now) / 1000))
      : sleep?.kind === 'section'
        ? Math.max(0, Math.round(((status.duration || 0) - t) / rate))
        : null;

  const lastSave = useRef(0);
  const prevT = useRef(0);
  const heard = useRef(0);
  const flushHeard = () => {
    if (item) addListening(item.folder, heard.current);
    heard.current = 0;
  };
  useEffect(() => {
    const dt = t - prevT.current;
    prevT.current = t;
    if (status.playing && dt > 0 && dt < 3) {
      heard.current += dt / rate;
      unsent.current += dt / rate;
    }
    if (heard.current > 30) flushHeard();
    if (liveDur.current) tryLive();
    if (Math.abs(t - lastSave.current) > 5) {
      lastSave.current = t;
      save(sec, t);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  useEffect(() => {
    if (status.playing) return;
    flushHeard();
    if (item && status.isLoaded) save(sec, t, true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.playing]);

  const live = useRef({ item, adopt: (_i: number, _t: number) => {}, settle: () => {} });
  useEffect(() => {
    live.current = {
      item,
      adopt: (i, time) => {
        if (i === sec && pending.current) pending.current.time = time;
        else goTo(i, time, status.playing || !!pending.current?.play);
      },
      settle: () => {
        if (!item) return;
        save(sec, t, true);
        if (!status.playing) catchUp(item);
      },
    };
  });
  useEffect(() => {
    const sub = AppState.addEventListener('change', (a) => {
      if (a === 'active') void flush();
      if (a === 'background' || a === 'active') live.current.settle();
    });
    return () => sub.remove();
  }, []);

  const value: Playback = {
    item,
    sec,
    rate,
    t,
    status,
    player,
    open,
    goTo,
    skip: (d) => player.seekTo(Math.max(0, Math.min(t + d, status.duration || t + d))),
    toggle: () => {
      if (liveDur.current === 0) pending.current = { time: pending.current?.time ?? 0, play: !pending.current?.play };
      else if (status.playing) player.pause();
      else player.play();
    },
    setRate: (r) => {
      setRateState(r);
      player.setPlaybackRate(r, 'high');
    },
    miniH,
    setMiniH,
    sleep,
    sleepLeft,
    setSleep,
    preparing: liveLen === 0 || (liveLen !== null && status.didJustFinish),
    stop: () => {
      setSleepState(null);
      setVolume(player, 1);
      flushHeard();
      save(sec, t, true);
      player.pause();
      player.setActiveForLockScreen(false);
      setItem(null);
    },
  };
  return (
    <Ctx.Provider value={value}>
      {item && isPhoneBook(item.book) && <VoicerHost lang={(item.book as { lang?: string }).lang ?? 'en'} />}
      {children}
    </Ctx.Provider>
  );
}
