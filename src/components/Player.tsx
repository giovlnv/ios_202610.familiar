import { isPublic } from '../variant';
import { HIGHLIGHTS, highlightBg, loadMarks, setHighlight, toggleBookmark } from '../marks';
import { t as tr } from '../i18n';
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  View,
} from "react-native";
import { Pressable } from "./Pressable";
import * as Sharing from "expo-sharing";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  exportConsultsFile,
  exportNotesFile,
  loadConsults,
  LibraryItem,
  loadNotes,
  saveConsults,
  saveNotes,
} from "../storage";
import { Consult, Note, Para } from "../types";
import {
  AskDraft,
  AskSheet,
  buildPrompt,
  ConsultList,
  shareToClaude,
} from "./Consults";
import { c, F, read, themed, write } from "../theme";
import { CardImage, CardPicker } from "./Cards";
import CardSheet from "./CardSheet";
import { cardName, reversible } from "../decks";
import TextStyleSheet from "./TextStyleSheet";
import ExplainSheet, { ExplainTarget } from "./ExplainSheet";
import { toast } from "./Toast";
import { loadExplained, markExplainedNoted, saveExplained } from "../explain";
import {
  allExplanationsOn,
  bookOverride,
  explainStart,
  explanationsOn,
  isExplain,
  setAllExplanations,
  setBookExplanations,
  useExplanations,
} from "../explanations";
import { bodyText, lineHeight, TextStyle, useTextStyle } from "../textStyle";
import { Link, loadLinks, sectionCard, setLink } from "../sectionCards";
import { bookPaths, bookSystem } from "../journal";
import { CardDraft, isSubject } from "../study";
import { CardEditor } from "./StudyEditors";
import { SleepKind, usePlayback } from "../playback";
import { FamiliarArt } from "./Familiar";
import { familiarFor } from "../familiar";
import { load as loadTracker } from "../tracker";
import { isRtl } from "../languages";
import { Marquee } from "./Marquee";

const fmt = (t: number) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(Math.floor(t % 60)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};
const RATES = [1, 1.3, 1.5, 2];
const fmtRate = (r: number) =>
  `${r.toFixed(r * 10 === Math.round(r * 10) ? 1 : 2)}x`;

type Draft = {
  id?: string;
  para: number;
  time: number;
  quote: string;
  text: string;
};

export default function Player({
  item,
  start,
  startPara,
  onClose,
}: {
  item: LibraryItem;
  start?: number;
  startPara?: number;
  onClose: () => void;
}) {
  const { book, folder } = item;
  const rtl = isRtl((book as { lang?: string }).lang);
  const familiar = useMemo(() => familiarFor(loadTracker().books.find((b) => b.audio === folder)?.paths), [folder]);
  const pb = usePlayback();
  const { player, status, t, rate, goTo, skip, toggle, sleep, sleepLeft, setSleep, preparing } = pb;
  const [sleepOpen, setSleepOpen] = useState(false);
  useEffect(() => {
    pb.open(item, start);
    const at = start !== undefined && startPara !== undefined ? item.book.sections[start]?.paras[startPara]?.start : undefined;
    if (at !== undefined && at < 1e8) setTimeout(() => goTo(start!, at + 0.01), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.folder, start, startPara]);
  const [marks, setMarks] = useState(() => loadMarks(folder));
  const sec = pb.item?.folder === folder ? pb.sec : 0;
  const [follow, setFollow] = useState(true);
  const [showText, setShowText] = useState(() => read("player-text.txt") !== "0");
  const toggleText = () => {
    write("player-text.txt", showText ? "0" : "1");
    setShowText(!showText);
    setFollow(true);
  };
  const [links, setLinks] = useState(() => loadLinks(folder));
  const [explained, setExplained] = useState(() => loadExplained(folder));
  const [explain, setExplain] = useState<ExplainTarget | null>(null);
  const [picking, setPicking] = useState(false);
  const [cardInfo, setCardInfo] = useState<string | null>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const ts = useTextStyle();
  useExplanations();
  const expOn = explanationsOn(folder);
  const [styling, setStyling] = useState(false);
  const lineH = lineHeight(ts);
  const lines = Math.max(2, Math.min(3, Math.floor((stage.h * 0.3 - 20) / lineH)));
  const passageH = lineH * lines + 20;
  const [panel, setPanel] = useState<
    "none" | "chapters" | "notes" | "consults"
  >("none");
  const [consults, setConsults] = useState<Consult[]>(() =>
    loadConsults(folder),
  );
  const [ask, setAsk] = useState<AskDraft | null>(null);
  const [notes, setNotes] = useState<Note[]>(() => loadNotes(folder));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [flash, setFlash] = useState<CardDraft | null>(null);
  const list = useRef<FlatList<Para>>(null);
  const section = book.sections[sec];
  const endT = (!expOn && explainStart(section)) || status.duration || 0;
  const shownDuration = (x: typeof section) => (!expOn && explainStart(x)) || x.duration;
  const explainMenu = () =>
    fromMenu(() =>
      Alert.alert(
        tr("Explanations"),
        bookOverride(folder) === undefined
          ? tr("{0} for all books.", { 0: allExplanationsOn() ? "On" : "Off" })
          : tr("{0} for this book (all books: {1}).", { 0: expOn ? "On" : "Off", 1: allExplanationsOn() ? "on" : "off" }),
        [
          { text: allExplanationsOn() ? tr("Turn off for all books") : tr("Turn on for all books"), onPress: () => setAllExplanations(!allExplanationsOn()) },
          { text: expOn ? tr("Turn off for this book only") : tr("Turn on for this book only"), onPress: () => setBookExplanations(folder, !expOn) },
          ...(bookOverride(folder) !== undefined
            ? [{ text: tr("This book follows all books"), onPress: () => setBookExplanations(folder, undefined) }]
            : []),
          { text: tr("Cancel"), style: "cancel" as const },
        ],
      ),
    );
  const sys = useMemo(() => bookSystem(folder), [folder]);
  const card = sectionCard(links, section, sys);
  const link = (l: Link | undefined) => setLinks(setLink(folder, section.id, l));
  const cardActions = () =>
    card
      ? Alert.alert(cardName(card.card), card.auto ? tr("Found in the section title") : undefined, [
          { text: tr("About this card"), onPress: () => setCardInfo(card.card) },
          { text: tr("Change card"), onPress: () => setPicking(true) },
          ...(reversible(sys)
            ? [{ text: card.reversed ? tr("Show upright") : tr("Show reversed"), onPress: () => link({ card: card.card, reversed: !card.reversed }) }]
            : []),
          { text: tr("Remove from this section"), style: "destructive", onPress: () => link({ card: null }) },
          { text: tr("Cancel"), style: "cancel" },
        ])
      : setPicking(true);

  const current = useMemo(() => {
    const ps = section.paras;
    let i = 0;
    while (i + 1 < ps.length && ps[i + 1].start <= t + 0.05) i++;
    return i;
  }, [t, section]);

  useEffect(() => {
    if (follow && showText && panel === "none")
      list.current?.scrollToIndex({
        index: current,
        viewPosition: 0.3,
        animated: true,
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, follow, showText]);

  const [more, setMore] = useState(false);
  const fromMenu = (fn: () => void) => (setMore(false), setTimeout(fn, 450));
  const customRate = () =>
    fromMenu(() =>
      Alert.prompt(
        tr("Custom speed"),
        tr("Between 0.1 and 2.0"),
        (v) => {
          const r = Number(v.replace(",", "."));
          if (r >= 0.1 && r <= 2) pb.setRate(Math.round(r * 100) / 100);
          else Alert.alert(tr("Speed must be between 0.1 and 2.0"));
        },
        "plain-text",
        String(rate),
        "decimal-pad",
      ),
    );

  const newNote = (para: number, time: number) => {
    const p = section.paras[para];
    setDraft({
      para,
      time,
      quote: p.text.slice(0, 140) + (p.text.length > 140 ? "…" : ""),
      text: "",
    });
  };
  const commit = () => {
    if (!draft) return;
    const rest = notes.filter((n) => n.id !== draft.id);
    const next = draft.text.trim()
      ? [
          ...rest,
          {
            id: draft.id ?? String(Date.now()),
            section: section.id,
            time: draft.time,
            para: draft.para,
            quote: draft.quote,
            text: draft.text.trim(),
            created: Date.now(),
          },
        ]
      : rest;
    setNotes(next);
    saveNotes(folder, next);
    setDraft(null);
  };
  const share = async () => {
    const uri = exportNotesFile(folder, book, notes);
    if (await Sharing.isAvailableAsync())
      await Sharing.shareAsync(uri, { UTI: "public.plain-text" });
  };

  const quoteOf = (para: number) => {
    const p = section.paras[para];
    return p.text.slice(0, 280) + (p.text.length > 280 ? "…" : "");
  };
  const storeConsults = (next: Consult[]) => (
    setConsults(next),
    saveConsults(folder, next)
  );
  const startAsk = (para: number, time: number) =>
    setAsk({ section: section.id, para, time, quote: quoteOf(para) });
  const sendAsk = async (question: string) => {
    if (!ask) return;
    const cst: Consult = {
      id: consults.reduce((m, x) => Math.max(m, x.id), 0) + 1,
      section: ask.section,
      para: ask.para,
      time: ask.time,
      quote: ask.quote,
      question,
      parent: ask.parent?.id,
      status: "asked",
      created: Date.now(),
    };
    storeConsults([...consults, cst]);
    setAsk(null);
    player.pause();
    await shareToClaude(buildPrompt(book, cst, notes, ask.parent));
  };
  const answerConsult = (cst: Consult, answer: string) =>
    storeConsults(
      consults.map((x) =>
        x.id === cst.id
          ? { ...x, answer, status: "answered", answered: Date.now() }
          : x,
      ),
    );
  const exportConsults = async () => {
    const uri = exportConsultsFile(folder, book, consults);
    if (await Sharing.isAvailableAsync())
      await Sharing.shareAsync(uri, { UTI: "public.plain-text" });
  };
  const explainPassage = (index: number) =>
    setExplain({
      kind: "passage",
      section,
      para: index,
      text: section.paras[index]?.text,
      card: card?.card,
      saved: explained[section.id]?.passages?.filter((x) => x.para === index).pop(),
    });
  const explainSection = () =>
    setExplain({ kind: "section", section, card: card?.card, saved: explained[section.id]?.section, builtIn: section.explain });
  const highlight = (index: number) =>
    Alert.alert(tr("Highlight"), undefined, [
      ...HIGHLIGHTS.map((h) => ({ text: tr(h.name), onPress: () => setMarks(setHighlight(folder, { section: section.id, para: index, quote: quoteOf(index) }, h.id)) })),
      ...(hl.has(index) ? [{ text: tr("Remove highlight"), style: "destructive" as const, onPress: () => setMarks(setHighlight(folder, { section: section.id, para: index, quote: '' }, null)) }] : []),
      { text: tr("Cancel"), style: "cancel" },
    ]);
  const paraActions = (index: number, time: number) =>
    Alert.alert(tr("This passage"), undefined, [
      { text: tr("Highlight…"), onPress: () => highlight(index) },
      { text: bm.has(index) ? tr("Remove bookmark") : tr("Bookmark here"), onPress: () => setMarks(toggleBookmark(folder, { section: section.id, para: index, quote: quoteOf(index) })) },
      ...(isPublic ? [] : [{ text: tr("Explain this passage"), onPress: () => explainPassage(index) }]),
      { text: tr("Add note"), onPress: () => newNote(index, time) },
      { text: tr("Make a flashcard"), onPress: () => setFlash({ subject: bookPaths(folder).find(isSubject), back: section.paras[index]?.text ?? '', book: folder, section: section.id, para: index }) },
      ...(isPublic ? [] : [{ text: tr("Ask Claude"), onPress: () => startAsk(index, time) }]),
      { text: tr("Cancel"), style: "cancel" },
    ]);

  const asked = useMemo(
    () =>
      new Set(
        consults.filter((x) => x.section === section.id).map((x) => x.para),
      ),
    [consults, section],
  );

  const hl = new Map(marks.filter((m) => m.kind === 'highlight' && m.section === section.id).map((m) => [m.para!, m.colour]));
  const bm = new Set(marks.filter((m) => m.kind === 'bookmark' && m.section === section.id).map((m) => m.para!));
  const lit = useMemo(() => new Set((explained[section.id]?.passages ?? []).map((x) => x.para)), [explained, section]);

  const noted = useMemo(
    () =>
      new Set(notes.filter((n) => n.section === section.id).map((n) => n.para)),
    [notes, section],
  );

  if (pb.item?.folder !== folder) return <SafeAreaView style={s.wrap} />;

  return (
    <SafeAreaView style={s.wrap} edges={["top", "bottom"]}>
      <View style={s.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("Close player")} onPress={onClose} hitSlop={12}>
          <Ionicons name="chevron-down" size={26} color={c.gold} />
        </Pressable>
        <View style={s.topRight}>
          <Pressable
            onPress={toggleText}
            hitSlop={8}
            accessibilityLabel={tr("Follow-along text")}
            accessibilityState={{ selected: showText }}
          >
            <View style={[s.textBtn, showText && s.textBtnOn]}>
              <Ionicons name="text" size={16} color={showText ? c.bg : c.dim} />
            </View>
          </Pressable>
          <Pressable onPress={() => setPanel("consults")} hitSlop={8} style={isPublic && { display: 'none' }}>
            <View style={s.iconLink}>
              <Ionicons name="sparkles-outline" size={17} color={c.claude} />
              <Text style={[s.link, { color: c.claude }]}>
                {consults.length}
              </Text>
            </View>
          </Pressable>
          <Pressable onPress={() => setPanel("notes")} hitSlop={8}>
            <View style={s.iconLink}>
              <Ionicons name="create-outline" size={17} color={c.gold} />
              <Text style={s.link}>{notes.length}</Text>
            </View>
          </Pressable>
        </View>
      </View>

      <Pressable onPress={() => setPanel("chapters")} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <FamiliarArt familiar={familiar} pose={status.playing ? "reading" : "idle"} size={52} />
        <View style={{ flex: 1 }}>
          <Marquee style={s.book} containerStyle={{ marginTop: 4 }}>{book.title}</Marquee>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 }}>
            <Marquee style={s.secLine} containerStyle={{ flexShrink: 1 }}>{section.title}</Marquee>
            <Ionicons name="chevron-down" size={16} color={c.dim} />
          </View>
        </View>
        {showText && card && (
          <Pressable onPress={toggleText} accessibilityLabel={tr("Show {0}", { 0: cardName(card.card) })}>
            <CardImage id={card.card} reversed={card.reversed} width={30} />
          </Pressable>
        )}
      </Pressable>

      {!showText ? (
        <View
          style={s.stage}
          onLayout={(e) => setStage({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        >
          {card ? (
            <View style={{ alignItems: "center", gap: 10, alignSelf: "stretch" }}>
              <Pressable onPress={toggleText} onLongPress={cardActions} accessibilityHint="Tap for the text, hold for card options" style={{ alignItems: "center", gap: 8 }}>
                <CardImage
                  id={card.card}
                  reversed={card.reversed}
                  width={Math.max(70, Math.min(stage.w - 48, (stage.h - 50 - passageH - 10) / 1.72))}
                />
                <Text style={s.cardName}>
                  {cardName(card.card)}
                  {card.reversed ? tr(" · reversed") : ""}
                </Text>
              </Pressable>
              <Passage para={!expOn && isExplain(section.paras[current]?.kind ?? "") ? undefined : section.paras[current]} t={t} ts={ts} height={passageH} rtl={rtl} />
            </View>
          ) : (
            <View style={{ alignItems: "center", gap: 14 }}>
              <FamiliarArt familiar={familiar} pose={status.playing ? "reading" : "idle"} size={160} />
              <Pressable style={s.linkBtn} onPress={() => setPicking(true)}>
                <Ionicons name="add-circle-outline" size={18} color={c.gold} />
                <Text style={s.link}>{tr("Link a card to this section")}</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : (
      <View style={{ flex: 1 }}>
        <FlatList
          ref={list}
          data={section.paras}
          keyExtractor={(_, i) => String(i)}
          onScrollBeginDrag={() => setFollow(false)}
          onScrollToIndexFailed={(e) =>
            setTimeout(
              () =>
                list.current?.scrollToIndex({
                  index: e.index,
                  viewPosition: 0.3,
                }),
              200,
            )
          }
          contentContainerStyle={{ paddingBottom: 200 }}
          renderItem={({ item: p, index }) => !expOn && isExplain(p.kind) ? null : (
            <Pressable
              onPress={() => goTo(sec, p.start + 0.01)}
              onLongPress={() => paraActions(index, p.start)}
              style={[s.para, { marginBottom: ts.gap }, hl.has(index) && { backgroundColor: highlightBg(hl.get(index)) }, index === current && s.paraOn]}
            >
              <Text
                style={[bodyText(ts, index === current), styleFor(p, ts), rtl && s.rtl]}
              >
                {asked.has(index) && (
                  <Ionicons
                    name="sparkles-outline"
                    size={15}
                    color={c.claude}
                  />
                )}
                {noted.has(index) && (
                  <Ionicons name="create-outline" size={15} color={c.gold} />
                )}
                {lit.has(index) && <Ionicons name="bulb-outline" size={15} color={c.explain} />}
                {bm.has(index) && <Ionicons name="bookmark" size={15} color={c.gold} />}
                {(asked.has(index) || noted.has(index) || lit.has(index) || bm.has(index)) && " "}
                {p.text}
              </Text>
            </Pressable>
          )}
        />
        {!follow && (
          <Pressable style={s.follow} onPress={() => setFollow(true)}>
            <Text style={s.followText}>{tr("Follow along")}</Text>
          </Pressable>
        )}
      </View>
      )}

      <View style={s.controls}>
        <View style={s.bar}>
          <View
            style={[
              s.barFill,
              {
                width: `${endT ? Math.min(1, t / endT) * 100 : 0}%`,
              },
            ]}
          />
        </View>
        <View style={s.times}>
          <Text style={s.time}>{fmt(t)}</Text>
          <Text style={s.time}>
            {sec + 1}/{book.sections.length}
          </Text>
          <Text style={s.time}>
            -{fmt(Math.max(0, endT - t))}
          </Text>
        </View>
        <View style={s.row}>
          <Btn
            icon="play-skip-back"
            onPress={() => (t > 5 ? goTo(sec, 0) : sec > 0 && goTo(sec - 1, 0))}
          />
          <Btn icon="arrow-undo" label="15" onPress={() => skip(-15)} />
          <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? tr("Pause") : tr("Play")} style={s.play} onPress={toggle}>
            {preparing ? (
              <ActivityIndicator color={c.bg} />
            ) : (
              <Ionicons
                name={status.playing ? "pause" : "play"}
                size={30}
                color={c.bg}
                style={!status.playing && { marginLeft: 4 }}
              />
            )}
          </Pressable>
          <Btn icon="arrow-redo" label="15" onPress={() => skip(15)} />
          <Btn
            icon="play-skip-forward"
            onPress={() => sec < book.sections.length - 1 && goTo(sec + 1, 0)}
          />
        </View>
        <Pressable style={s.more} onPress={() => setMore(true)} accessibilityLabel={tr("More options")}>
          <Ionicons name="ellipsis-horizontal" size={20} color={c.text} />
          {rate !== 1 && <Text style={s.moreTag}>{fmtRate(rate)}</Text>}
          {!!sleep && (
            <View style={s.iconLink}>
              <Ionicons name="moon" size={13} color={c.gold} />
              {sleepLeft !== null && <Text style={[s.moreTag, { color: c.gold }]}>{fmtLeft(sleepLeft)}</Text>}
            </View>
          )}
        </Pressable>
      </View>

      <Modal visible={sleepOpen} transparent animationType="slide" onRequestClose={() => setSleepOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#0008" }} onPress={() => setSleepOpen(false)} accessibilityLabel={tr("Close")} />
        <View style={s.sleepSheet}>
          <Text accessibilityRole="header" style={s.h2}>{tr("Sleep timer")}</Text>
          {(
            [
              ["off", "Off"],
              [5, "5 minutes"],
              [15, "15 minutes"],
              [30, "30 minutes"],
              [45, "45 minutes"],
              [60, "1 hour"],
              ["section", "End of this section"],
              ["explain", "End of the explanation"],
            ] as [SleepKind, string][]
          ).filter(([k]) => expOn || k !== "explain").map(([k, label]) => {
            const on =
              (k === "off" && !sleep) ||
              (k === "section" && sleep?.kind === "section") ||
              (k === "explain" && sleep?.kind === "explain");
            return (
              <Pressable key={String(k)} style={s.sleepRow} onPress={() => (setSleep(k), setSleepOpen(false))}>
                <Text style={[s.menuText, on && { color: c.gold, fontWeight: "700" }]}>{label}</Text>
                {on && <Ionicons name="checkmark" size={18} color={c.gold} />}
              </Pressable>
            );
          })}
          <Text style={s.sleepNote}>
            {sleep?.kind === "min" ? tr("Fades out over the last 10 seconds · {0} left", { 0: fmtLeft(sleepLeft ?? 0) }) : tr("Timed options fade out over the last 10 seconds.")}
          </Text>
        </View>
      </Modal>

      <Modal visible={more} transparent animationType="slide" onRequestClose={() => setMore(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "#0008" }} onPress={() => setMore(false)} accessibilityLabel={tr("Close")} />
        <View style={s.sleepSheet}>
          <Text style={s.moreHead}>{tr("Speed")}</Text>
          <View style={s.rates}>
            {RATES.map((r) => (
              <Pressable key={r} style={[s.rate, r === rate && s.rateOn]} onPress={() => pb.setRate(r)}>
                <Text style={[s.rateText, r === rate && s.rateTextOn]}>{fmtRate(r)}</Text>
              </Pressable>
            ))}
            <Pressable style={[s.rate, !RATES.includes(rate) && s.rateOn]} onPress={customRate}>
              <Text style={[s.rateText, !RATES.includes(rate) && s.rateTextOn]}>
                {RATES.includes(rate) ? tr("Custom") : fmtRate(rate)}
              </Text>
            </Pressable>
          </View>
          <MenuRow
            icon={sleep ? "moon" : "moon-outline"}
            label={tr("Sleep timer")}
            value={sleep ? (sleepLeft !== null ? fmtLeft(sleepLeft) : sleep.kind === "section" ? "End of section" : "End of explanation") : "Off"}
            onPress={() => fromMenu(() => setSleepOpen(true))}
          />
          {!isPublic && <><MenuRow
            icon="bulb-outline"
            label={tr("Explanations")}
            value={`${expOn ? "On" : "Off"}${bookOverride(folder) !== undefined ? " · this book" : ""}`}
            onPress={explainMenu}
          />
          <MenuRow
            icon="bulb-outline"
            label={tr("Explain this section")}
            value={explained[section.id]?.section || section.explain?.length ? "Saved" : undefined}
            onPress={() => fromMenu(explainSection)}
          /></>}
          <MenuRow icon="text-outline" label={tr("Text size and style")} onPress={() => fromMenu(() => setStyling(true))} />
          <MenuRow icon="create-outline" label={tr("Add a note here")} onPress={() => fromMenu(() => newNote(current, t))} />
          {!isPublic && <MenuRow icon="sparkles-outline" label={tr("Ask Claude about this")} color={c.claude} onPress={() => fromMenu(() => startAsk(current, t))} />}
        </View>
      </Modal>

      <Modal
        visible={panel === "chapters"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPanel("none")}
      >
        <SafeAreaView style={s.wrap} edges={["bottom"]}>
          <Header title={tr("Sections")} onClose={() => setPanel("none")} />
          <FlatList
            data={book.sections}
            keyExtractor={(x) => x.id}
            initialScrollIndex={sec}
            getItemLayout={(_, i) => ({ length: 52, offset: 52 * i, index: i })}
            renderItem={({ item: x, index }) => (
              <Pressable
                style={[s.row2, index === sec && s.paraOn]}
                onPress={() => (goTo(index, 0), setPanel("none"))}
              >
                <Text style={[s.pText, { flex: 1 }]} numberOfLines={1}>
                  {x.title}
                </Text>
                {(() => {
                  const k = sectionCard(links, x, sys);
                  return k ? <CardImage id={k.card} reversed={k.reversed} width={22} /> : null;
                })()}
                <Text style={s.time}>{fmt(shownDuration(x))}</Text>
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>

      <Modal
        visible={panel === "notes"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPanel("none")}
      >
        <SafeAreaView style={s.wrap} edges={["bottom"]}>
          <Header
            title={tr("Notes")}
            onClose={() => setPanel("none")}
            action={notes.length ? ["Export", share] : undefined}
          />
          <FlatList
            data={[...notes].sort(
              (a, b) =>
                book.sections.findIndex((x) => x.id === a.section) -
                  book.sections.findIndex((x) => x.id === b.section) ||
                a.time - b.time,
            )}
            keyExtractor={(n) => n.id}
            ListEmptyComponent={
              <Text style={s.empty}>
                {tr("Tap “Note here” while listening, or long-press any paragraph, to add a note.")}
              </Text>
            }
            renderItem={({ item: n }) => {
              const i = book.sections.findIndex((x) => x.id === n.section);
              return (
                <Pressable
                  style={s.note}
                  onPress={() => (goTo(i, n.time), setPanel("none"))}
                  onLongPress={() => {
                    setPanel("none");
                    setDraft({
                      id: n.id,
                      para: n.para,
                      time: n.time,
                      quote: n.quote,
                      text: n.text,
                    });
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={[s.noteMeta, { flex: 1 }]}>
                      {book.sections[i]?.title} · {fmt(n.time)}
                    </Text>
                    <Pressable
                      hitSlop={10}
                      accessibilityLabel={tr("Make a flashcard")}
                      onPress={() => {
                        setPanel("none");
                        setTimeout(() => setFlash({ subject: bookPaths(folder).find(isSubject), front: n.text, back: n.quote, book: folder, section: n.section, para: n.para }), 450);
                      }}
                    >
                      <Ionicons name="layers-outline" size={17} color={c.gold} />
                    </Pressable>
                  </View>
                  <Text style={s.quote}>“{n.quote}”</Text>
                  <Text style={s.pText}>{n.text}</Text>
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>

      <Modal
        visible={!!draft}
        transparent
        animationType="fade"
        onRequestClose={() => setDraft(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={s.dim}
        >
          <View style={s.sheet}>
            <Text style={s.noteMeta}>
              {section.title} · {fmt(draft?.time ?? 0)}
            </Text>
            <Text style={s.quote} numberOfLines={3}>
              “{draft?.quote}”
            </Text>
            <TextInput
              autoFocus
              multiline
              placeholder={tr("Your note…")}
              placeholderTextColor={c.dim}
              style={s.input}
              value={draft?.text}
              onChangeText={(text) => setDraft((d) => (d ? { ...d, text } : d))}
            />
            <View style={s.row}>
              <Btn label={tr("Cancel")} onPress={() => setDraft(null)} />
              {draft?.id && (
                <Btn
                  label={tr("Delete")}
                  onPress={() => setDraft((d) => (d ? { ...d, text: "" } : d))}
                />
              )}
              <Btn label={tr("Save")} onPress={commit} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <CardPicker
        visible={picking}
        title={tr("Card for this section")}
        system={sys}
        onClose={() => setPicking(false)}
        onPick={(id, reversed) => link({ card: id, reversed })}
      />
      <ExplainSheet
        target={explain}
        book={book}
        onClose={() => setExplain(null)}
        onSave={(tg, text, quote) => setExplained(saveExplained(folder, tg.section.id, { para: tg.para, quote, text, at: Date.now() }, tg.kind))}
      />
      <TextStyleSheet visible={styling} sample={section.paras[current]?.text} onClose={() => setStyling(false)} />
      <CardSheet id={cardInfo} here={folder} onClose={() => setCardInfo(null)} />
      {flash && <CardEditor draft={flash} source={book.title} onClose={() => setFlash(null)} />}
      <AskSheet draft={ask} onCancel={() => setAsk(null)} onSend={sendAsk} />
      <ConsultList
        visible={panel === "consults"}
        book={book}
        consults={consults}
        onClose={() => setPanel("none")}
        onJump={(x) => (
          goTo(
            book.sections.findIndex((y) => y.id === x.section),
            x.time,
          ),
          setPanel("none")
        )}
        onAnswer={answerConsult}
        onResend={(x) =>
          shareToClaude(
            buildPrompt(
              book,
              x,
              notes,
              consults.find((y) => y.id === x.parent),
            ),
          )
        }
        onFollowUp={(x) => {
          setPanel("none");
          setTimeout(
            () =>
              setAsk({
                section: x.section,
                para: x.para,
                time: x.time,
                quote: x.quote,
                parent: x,
              }),
            450,
          );
        }}
        onDelete={(x) => storeConsults(consults.filter((y) => y.id !== x.id))}
        onSaveNote={(x, keep) => {
          const next = [
            ...notes,
            {
              id: String(Date.now()),
              section: x.section,
              time: x.time,
              para: x.para,
              quote: x.quote,
              text: tr("Q: {0}\n\nClaude: {1}", { 0: x.question, 1: x.answer }),
              created: Date.now(),
            },
          ];
          setNotes(next);
          saveNotes(folder, next);
          storeConsults(
            keep
              ? consults.map((y) => (y.id === x.id ? { ...y, noted: true } : y))
              : consults.filter((y) => y.id !== x.id),
          );
        }}
        onExport={exportConsults}
        explained={explained}
        onJumpExplained={(id, x) => {
          const i = book.sections.findIndex((y) => y.id === id);
          goTo(i, x.para !== undefined ? (book.sections[i]?.paras[x.para]?.start ?? 0) : 0);
          setPanel("none");
        }}
        onSaveExplainedNote={(id, x) => {
          const sec = book.sections.find((y) => y.id === id);
          const next = [
            ...notes,
            {
              id: String(Date.now()),
              section: id,
              time: x.para !== undefined ? (sec?.paras[x.para]?.start ?? 0) : 0,
              para: x.para ?? 0,
              quote: x.quote ?? sec?.title ?? "",
              text: tr("Explanation: {0}", { 0: x.text }),
              created: Date.now(),
            },
          ];
          setNotes(next);
          saveNotes(folder, next);
          setExplained(markExplainedNoted(folder, id, x.at));
          toast("Saved as note");
        }}
      />
    </SafeAreaView>
  );
}

const styleFor = (p: Para, t: TextStyle) => {
  const at = (size: number) => ({ fontSize: size, lineHeight: lineHeight(t, size) });
  return p.kind === "title"
    ? [s.kTitle, at(t.size + 5)]
    : p.kind === "head"
      ? [s.kHead, at(t.size - 2)]
      : p.kind === "explainhead"
        ? [s.kExplainHead, at(t.size - 2)]
        : p.kind === "explain"
          ? s.kExplain
          : null;
};

function Passage({ para, t, ts, height, rtl }: { para?: Para; t: number; ts: TextStyle; height: number; rtl: boolean }) {
  const LINE = lineHeight(ts);
  const ref = useRef<ScrollView>(null);
  const [contentH, setContentH] = useState(0);
  const last = useRef(0);
  const frac = para && para.end > para.start ? Math.min(1, Math.max(0, (t - para.start) / (para.end - para.start))) : 0;
  const room = Math.max(0, contentH - (height - 20));
  const target = frac > 0.9 ? room : Math.min(room, Math.floor((room * frac) / LINE) * LINE);
  useEffect(() => {
    if (target === last.current) return;
    last.current = target;
    ref.current?.scrollTo({ y: target, animated: true });
  }, [target]);
  useEffect(() => {
    last.current = 0;
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [para]);
  return (
    <View style={[s.passage, { height }]}>
      <ScrollView ref={ref} scrollEnabled={false} showsVerticalScrollIndicator={false} onContentSizeChange={(_, h) => setContentH(h)}>
        <Text style={[bodyText(ts, true), para && styleFor(para, ts), rtl && s.rtl]}>{para?.text}</Text>
      </ScrollView>
    </View>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;
const fmtLeft = (secs: number) => (secs >= 60 ? `${Math.ceil(secs / 60)}m` : `${secs}s`);

const Btn = ({
  icon,
  label,
  trail,
  color = c.text,
  onPress,
  wide,
}: {
  icon?: IconName;
  label?: string;
  trail?: IconName;
  color?: string;
  onPress: () => void;
  wide?: boolean;
}) => (
  <Pressable style={[s.btn, wide && { flex: 1 }]} onPress={onPress} hitSlop={6}>
    {icon && <Ionicons name={icon} size={20} color={color} />}
    {label && <Text style={[s.btnText, { color }]}>{label}</Text>}
    {trail && <Ionicons name={trail} size={14} color={c.dim} />}
  </Pressable>
);

const MenuRow = ({ icon, label, value, color = c.text, onPress }: { icon: IconName; label: string; value?: string; color?: string; onPress: () => void }) => (
  <Pressable style={s.sleepRow} onPress={onPress}>
    <View style={[s.iconLink, { gap: 12 }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[s.menuText, { color }]}>{label}</Text>
    </View>
    <View style={s.iconLink}>
      {!!value && <Text style={s.time}>{value}</Text>}
      <Ionicons name="chevron-forward" size={16} color={c.dim} />
    </View>
  </Pressable>
);

const Header = ({
  title,
  onClose,
  action,
}: {
  title: string;
  onClose: () => void;
  action?: [string, () => void];
}) => (
  <View style={s.top}>
    <Text accessibilityRole="header" style={s.h2}>{title}</Text>
    <View style={s.topRight}>
      {action && (
        <Pressable onPress={action[1]} hitSlop={8}>
          <Text style={s.link}>{action[0]}</Text>
        </Pressable>
      )}
      <Pressable onPress={onClose} hitSlop={8}>
        <Text style={s.link}>{tr("Done")}</Text>
      </Pressable>
    </View>
  </View>
);

const s = themed(() => ({
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  passage: { alignSelf: "stretch", backgroundColor: c.panel, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, overflow: "hidden" },
  more: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.panel, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 22 },
  moreTag: { color: c.dim, fontSize: 13, fontVariant: ["tabular-nums"] },
  moreHead: { color: c.dim, fontSize: 13, marginBottom: 2 },
  rates: { flexDirection: "row", gap: 8, marginBottom: 10 },
  rate: { flex: 1, alignItems: "center", backgroundColor: c.raised, borderRadius: 10, paddingVertical: 10 },
  rateOn: { backgroundColor: c.gold },
  rateText: { color: c.text, fontSize: 15, fontVariant: ["tabular-nums"] },
  rateTextOn: { color: c.bg, fontWeight: "700" },
  cardName: { color: c.text, fontSize: 17, fontFamily: F.heading, textAlign: "center" },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: c.panel, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20 },
  textBtn: { width: 28, height: 24, borderRadius: 6, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.dim },
  textBtnOn: { backgroundColor: c.gold, borderColor: c.gold },
  sleepSheet: { backgroundColor: c.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 40, gap: 2 },
  sleepRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 },
  sleepNote: { color: c.dim, fontSize: 13, marginTop: 8 },
  wrap: { flex: 1, backgroundColor: c.bg, paddingHorizontal: 16 },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
  },
  topRight: { flexDirection: "row", gap: 18 },
  link: { color: c.gold, fontSize: 17 },
  h2: { color: c.text, fontSize: 22, fontFamily: F.heading },
  book: { color: c.dim, fontSize: 13 },
  secLine: { color: c.text, fontSize: 22, fontWeight: "700" },
  para: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 2,
  },
  paraOn: { backgroundColor: c.raised },
  pText: { color: c.dim, fontSize: 17, lineHeight: 26 },
  pTextOn: { color: c.text },
  kTitle: { fontSize: 22, fontWeight: "700", color: c.gold },
  rtl: { writingDirection: "rtl", textAlign: "right" },
  kHead: {
    fontSize: 15,
    fontWeight: "700",
    color: c.gold,
  },
  kExplainHead: {
    fontSize: 15,
    fontWeight: "700",
    color: c.explain,
  },
  kExplain: { color: c.explain },
  follow: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    backgroundColor: c.gold,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  followText: { fontSize: 15, color: c.bg, fontWeight: "700" },
  controls: {
    borderTopWidth: 1,
    borderColor: c.line,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 10,
  },
  bar: {
    height: 4,
    backgroundColor: c.line,
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: { height: 4, backgroundColor: c.gold },
  times: { flexDirection: "row", justifyContent: "space-between" },
  time: { color: c.dim, fontSize: 13, fontVariant: ["tabular-nums"] },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  row2: {
    height: 52,
    gap: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  btn: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: c.panel,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  menuText: { color: c.text, fontSize: 17, fontVariant: ["tabular-nums"] },
  btnText: { color: c.text, fontSize: 17 },
  play: {
    backgroundColor: c.gold,
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: { color: c.dim, fontSize: 17, lineHeight: 23, marginTop: 20 },
  note: {
    backgroundColor: c.panel,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  noteMeta: { color: c.gold, fontSize: 13, marginBottom: 6 },
  quote: { fontSize: 15, color: c.dim, fontStyle: "italic", marginBottom: 8 },
  dim: { flex: 1, backgroundColor: "#000a", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.panel,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    gap: 8,
  },
  input: {
    minHeight: 110,
    color: c.text,
    fontSize: 17,
    backgroundColor: c.bg,
    borderRadius: 10,
    padding: 12,
    textAlignVertical: "top",
  },
}));
