import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { trackingApi } from "@/api/endpoints";
import type { ReadingStatus, TrackedManga, TrackedMangaUpdate } from "@/api/types";
import { BackBar } from "@/components/detail/BackBar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Reveal } from "@/components/motion/Reveal";
import { OptionSheet } from "@/components/OptionSheet";
import { Cover } from "@/components/Cover";
import { ProgressCard } from "@/components/detail/ProgressCard";
import { ProgressEditor } from "@/components/detail/ProgressEditor";
import { ReadActions } from "@/components/detail/ReadActions";
import { TagList } from "@/components/detail/TagList";
import { RatingStars } from "@/components/detail/RatingStars";
import { useChapterList } from "@/hooks/useChapterList";
import { useWarmBrowser } from "@/hooks/useWarmBrowser";
import { ErrorNote, Loading, Screen } from "@/components/ui";
import { isWebLink, openInBrowser } from "@/utils/browser";
import { chapterToStore, formatChapter, parseChapter, readProgress, shortChapter } from "@/utils/chapters";
import { chapterAfter, chapterAt, firstChapter } from "@/utils/chapterList";
import { savedChapterUrl } from "@/utils/continueReading";
import { unreadOf } from "@/utils/library";
import { readActions } from "@/utils/readActions";
import { sourceName } from "@/utils/sources";
import { palette } from "@/theme";

const STATUSES: { key: ReadingStatus; label: string }[] = [
  { key: "reading", label: "Reading" },
  { key: "plan_to_read", label: "Plan to read" },
  { key: "on_hold", label: "On hold" },
  { key: "completed", label: "Completed" },
  { key: "dropped", label: "Dropped" },
];

/** How many tags show beside the cover before the rest fold behind "+N". */
const HERO_TAGS = 3;

const titleCase = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export default function MangaDetail() {
  const qc = useQueryClient();
  const { id } = useLocalSearchParams<{ id: string }>();
  const trackingId = Number(id);
  const [expanded, setExpanded] = useState(false);
  // What is typed in the "I'm up to chapter" field; null while it just follows the saved chapter.
  const [draft, setDraft] = useState<string | null>(null);

  // The list endpoint already carries everything the detail view needs; no extra request.
  const q = useQuery({ queryKey: ["tracked"], queryFn: trackingApi.list });
  const item = q.data?.find((i) => i.id === trackingId);
  // Every chapter with its link, when the server can list them: lets the page open the chapter you are on and the next one.
  const chapterList = useChapterList(trackingId, !!item?.preferred_source_record);
  // The latest chapter is the page most often opened from here, so the browser is told about it ahead of the tap.
  useWarmBrowser(item ? (item.preferred_source_record?.latest_chapter_url ?? item.manga.latest_chapter_url) : null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["tracked"] });
  const update = useMutation({
    mutationFn: (body: Parameters<typeof trackingApi.update>[1]) => trackingApi.update(trackingId, body),
    onSuccess: async () => {
      setDraft(null);
      await invalidate();
      void qc.invalidateQueries({ queryKey: ["recent-chapters"] });
    },
  });
  // Rating a title (or taking the rating back, with null) shows at once and is put back if it cannot be saved.
  const rate = useMutation<unknown, Error, number | null, { previous: TrackedManga[] | undefined }>({
    mutationFn: (rating) => trackingApi.update(trackingId, { rating }),
    onMutate: async (rating) => {
      await qc.cancelQueries({ queryKey: ["tracked"] });
      const previous = qc.getQueryData<TrackedManga[]>(["tracked"]);
      qc.setQueryData<TrackedManga[]>(["tracked"], (list) => list?.map((i) => (i.id === trackingId ? { ...i, rating } : i)));
      return { previous };
    },
    onError: (_error, _rating, context) => {
      if (context?.previous) qc.setQueryData(["tracked"], context.previous);
    },
    onSettled: () => invalidate(),
  });
  // Setting the chapter by hand shows at once and is put back if it cannot be saved. The link to the chapter is only
  // sent when it is known (the latest one); the server cannot clear a saved link, so a stale one is checked on display.
  const setProgress = useMutation<unknown, Error, TrackedMangaUpdate, { previous: TrackedManga[] | undefined }>({
    mutationFn: (body) => trackingApi.update(trackingId, body),
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ["tracked"] });
      const previous = qc.getQueryData<TrackedManga[]>(["tracked"]);
      qc.setQueryData<TrackedManga[]>(["tracked"], (list) => list?.map((i) => (i.id === trackingId ? { ...i, ...body } as TrackedManga : i)));
      return { previous };
    },
    onError: (_error, _body, context) => {
      if (context?.previous) qc.setQueryData(["tracked"], context.previous);
    },
    onSuccess: () => setDraft(null),
    onSettled: async () => {
      await invalidate();
      void qc.invalidateQueries({ queryKey: ["recent-chapters"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => trackingApi.remove(trackingId),
    onSuccess: async () => {
      await invalidate();
      void qc.invalidateQueries({ queryKey: ["recent-chapters"] });
      router.back();
    },
  });

  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [confirmingMark, setConfirmingMark] = useState(false);
  const [pickingStatus, setPickingStatus] = useState(false);

  if (q.isLoading || remove.isSuccess) {
    return (
      <Screen padded={false}>
        <BackBar />
        <Loading />
      </Screen>
    );
  }
  if (q.isError && !q.data) {
    return (
      <Screen padded={false}>
        <BackBar />
        <ErrorNote title="Couldn't load this title" message={q.error.message} onRetry={() => q.refetch()} />
      </Screen>
    );
  }
  if (!item) {
    return (
      <Screen padded={false}>
        <BackBar />
        <ErrorNote title="Not in your library" message="This title is no longer in your library." />
      </Screen>
    );
  }

  const m = item.manga;
  const latestUrl = item.preferred_source_record?.latest_chapter_url ?? m.latest_chapter_url;
  // The first chapter's link is kept by the server (null until it has looked it up); opening it never changes your progress.
  const firstUrl = isWebLink(item.preferred_source_record?.first_chapter_url) ? item.preferred_source_record!.first_chapter_url! : null;
  const status = item.user_status_override ?? m.global_status;
  const site = item.preferred_source_record ? sourceName(item.preferred_source_record.source) : null;
  const read = shortChapter(item.last_chapter_read);
  const latest = shortChapter(m.latest_chapter);
  const progress = readProgress(item.last_chapter_read, m.latest_chapter);
  // "Behind" is judged by chapter number, so "Chapter 700.5" against a saved "700.5" counts as caught up.
  const lr = parseChapter(item.last_chapter_read);
  const ll = parseChapter(m.latest_chapter);
  const behind = !!m.latest_chapter && (lr === null || ll === null ? m.latest_chapter !== item.last_chapter_read : ll > lr);
  // The chapter link saved with the progress, unless it is plainly for another chapter than the one the reader is on.
  const continueUrl = savedChapterUrl(item);
  const sourceUrl = item.preferred_source_record?.manga_details_url ?? null;
  const started = lr !== null && lr > 0;
  const chapters = chapterList.data?.chapters ?? null;
  const currentEntry = chapters && started ? chapterAt(chapters, lr) : null;
  const nextEntry = chapters && lr !== null ? chapterAfter(chapters, lr) : null;
  // A chapter that came out after the saved list was made is missing from it, but the title's latest-chapter link is current: when you
  // are behind and the list has nothing after your chapter, the latest chapter is the next one.
  const newerThanList = !!chapters && behind && latestUrl !== null && lr !== null && ll !== null;
  const nextUrl = nextEntry?.url ?? (newerThanList ? latestUrl : null); // a chapter the list does have always wins
  const nextNumber = nextEntry?.number ?? (newerThanList ? ll : null);
  const numbered = (n: number | null | undefined) => (n === null || n === undefined ? null : `Ch. ${formatChapter(n)}`);
  const { primary, others } = readActions({
    started,
    nextUrl,
    currentUrl: currentEntry?.url ?? null,
    continueUrl,
    firstUrl: firstUrl ?? (chapters ? (firstChapter(chapters)?.url ?? null) : null),
    latestUrl,
    siteUrl: sourceUrl,
  });
  const behindBy = unreadOf(item);
  // Jumping a long way in one tap is asked about first; a chapter or two is not worth a question.
  const BIG_JUMP = 5;
  const markLatest = () => update.mutate({ last_chapter_read: chapterToStore(m.latest_chapter!), last_chapter_url: m.latest_chapter_url });
  const saveProgress = (chapter: number) =>
    setProgress.mutate({
      last_chapter_read: formatChapter(chapter),
      ...(ll !== null && chapter === ll && m.latest_chapter_url ? { last_chapter_url: m.latest_chapter_url } : {}),
    });
  // About shows three lines (about this many characters on a phone) until asked; a longer text gets "Read more".
  const longSummary = (m.summary?.length ?? 0) > 130;
  // The title's genres, as the sites list them; blanks and repeats left out.
  const tags = [...new Set((m.genres ?? []).map((g) => g.trim()).filter(Boolean))];

  return (
    <Screen padded={false}>
      <BackBar />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Reveal scale={0.94} rise={0}>
          <View style={styles.hero}>
            <Cover uri={m.cover_url} style={styles.cover} />
            <View style={styles.heroText}>
              <Text accessibilityRole="header" style={styles.title}>
                {m.canonical_name}
              </Text>
              {m.author ? <Text style={styles.author}>{m.author}</Text> : null}
              <View style={styles.pills}>
                {status && status !== "unknown" ? <Pill label={titleCase(status)} /> : null}
                {site ? <Pill label={site} /> : null}
              </View>
              {tags.length > 0 ? (
                <View style={styles.heroTags}>
                  <TagList tags={tags} limit={HERO_TAGS} />
                </View>
              ) : null}
            </View>
          </View>
        </Reveal>

        <Reveal delay={90} style={styles.group}>
          <ReadActions primary={primary} others={others} currentLabel={started ? read : null} nextLabel={numbered(nextNumber)} latestLabel={latest} siteName={site} onOpen={(url) => openInBrowser(url)} />

          <ProgressCard
            read={lr !== null && lr > 0 ? read : null}
            latest={latest}
            progress={progress}
            behindBy={behindBy}
            markLabel={behind ? `Mark ${latest ?? "latest"} as read` : null}
            markBusy={update.isPending}
            onMark={() => ((behindBy ?? 0) > BIG_JUMP ? setConfirmingMark(true) : markLatest())}
          >
            <ProgressEditor saved={item.last_chapter_read} text={draft ?? (lr === null ? "" : formatChapter(lr))} onText={setDraft} busy={setProgress.isPending} onSave={saveProgress} />
            {setProgress.isError ? (
              <Text accessibilityLiveRegion="polite" style={[styles.error, { marginTop: 10 }]}>
                {setProgress.error.message}
              </Text>
            ) : null}
          </ProgressCard>
        </Reveal>

        <Reveal delay={180} style={styles.group}>
          <View style={styles.shelf}>
            <View style={styles.shelfRow}>
              <Text style={styles.shelfLabel}>Status</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Reading status: ${STATUSES.find((x) => x.key === item.reading_status)?.label ?? item.reading_status}`}
                accessibilityHint="Opens the list of statuses"
                disabled={update.isPending}
                onPress={() => setPickingStatus(true)}
                style={({ pressed }) => [styles.select, (pressed || update.isPending) && { opacity: 0.8 }]}
              >
                <Text style={styles.selectText}>{STATUSES.find((x) => x.key === item.reading_status)?.label ?? titleCase(item.reading_status)}</Text>
                <Ionicons name="chevron-down" size={20} color={palette.muted} />
              </Pressable>
            </View>
            <View style={styles.shelfRow}>
              <Text style={styles.shelfLabel}>Rating</Text>
              <RatingStars compact value={item.rating} busy={rate.isPending} onRate={(n) => rate.mutate(n)} onClear={() => rate.mutate(null)} />
            </View>
            {rate.isError ? (
              <Text accessibilityLiveRegion="polite" style={styles.error}>
                {rate.error.message}
              </Text>
            ) : null}
          </View>

          {m.summary ? (
            <View>
              <Text style={styles.sectionLabel}>ABOUT</Text>
              <Text numberOfLines={expanded ? undefined : 3} style={styles.summary}>
                {m.summary}
              </Text>
              {longSummary ? (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setExpanded((e) => !e)}>
                  <Text style={styles.more}>{expanded ? "Show less" : "Read more"}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>New chapter alerts</Text>
              <Text style={styles.rowHint}>When a new chapter comes out.</Text>
            </View>
            <Switch
              accessibilityLabel="New chapter alerts"
              value={item.notifications_enabled}
              disabled={update.isPending}
              onValueChange={(v) => update.mutate({ notifications_enabled: v })}
              trackColor={{ false: "#2A2A2E", true: palette.primaryDeep }}
              thumbColor={item.notifications_enabled ? palette.primary : "#8E8E93"}
            />
          </View>

          {update.isError ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {update.error.message}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove from library"
            disabled={remove.isPending}
            onPress={() => setConfirmingRemove(true)}
            style={({ pressed }) => [styles.remove, (pressed || remove.isPending) && { opacity: 0.7 }]}
          >
            <Ionicons name="trash-outline" size={18} color={palette.danger} />
            <Text style={styles.removeText}>Remove from library</Text>
          </Pressable>
          {remove.isError ? <Text style={styles.error}>{remove.error.message}</Text> : null}
        </Reveal>
      </ScrollView>
      <OptionSheet
        visible={pickingStatus}
        title="READING STATUS"
        options={STATUSES}
        value={item.reading_status}
        onSelect={(key) => key !== item.reading_status && update.mutate({ reading_status: key })}
        onClose={() => setPickingStatus(false)}
        closeLabel="Close reading status"
      />
      <ConfirmDialog
        visible={confirmingMark}
        icon="checkmark-done"
        title={`Mark ${behindBy} chapters as read?`}
        message={`Your progress moves from ${read ?? "the start"} to ${latest ?? "the latest chapter"}. You can set it back with the chapter box.`}
        confirmLabel="Mark as read"
        onCancel={() => setConfirmingMark(false)}
        onConfirm={() => {
          setConfirmingMark(false);
          markLatest();
        }}
      />
      <ConfirmDialog
        visible={confirmingRemove}
        icon="trash-outline"
        destructive
        title="Remove from library?"
        message="You'll stop getting updates for this title, and your reading progress is deleted."
        confirmLabel="Remove"
        cancelLabel="Keep it"
        onCancel={() => setConfirmingRemove(false)}
        onConfirm={() => {
          setConfirmingRemove(false);
          remove.mutate();
        }}
      >
        <View style={styles.removing}>
          <Cover uri={m.cover_url} style={styles.removingCover} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={2} style={styles.removingTitle}>
              {m.canonical_name}
            </Text>
            {read ? <Text style={styles.removingMeta}>You're on {read}</Text> : null}
          </View>
        </View>
      </ConfirmDialog>
    </Screen>
  );
}

function Pill({ label }: { label: string }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 14 },
  group: { gap: 14 }, // the same spacing as `content`, for the blocks that arrive together
  hero: { flexDirection: "row", gap: 16 },
  cover: { width: 118, height: 170, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  heroText: { flex: 1, justifyContent: "center", gap: 6 },
  title: { color: palette.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5, lineHeight: 28 },
  author: { color: palette.muted, fontSize: 14 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  heroTags: { marginTop: 4 },
  pill: { borderRadius: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { color: "#C8C8CC", fontSize: 12, fontWeight: "700" },
  sectionLabel: { color: palette.muted, fontSize: 12, fontWeight: "800", letterSpacing: 2, marginBottom: 8 },
  summary: { color: "#D7D7DA", fontSize: 15, lineHeight: 22 },
  more: { color: palette.primary, fontSize: 14, fontWeight: "700", marginTop: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.07)" },
  // Status and rating share one card: a label on the left, the control filling the rest of the row.
  shelf: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: palette.card, borderWidth: 1, borderColor: "rgba(255,255,255,0.07)" },
  shelfRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  shelfLabel: { width: 52, color: palette.muted, fontSize: 13, fontWeight: "700" },
  select: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: palette.raised, borderWidth: 1, borderColor: "rgba(255,255,255,0.13)" },
  selectText: { color: palette.text, fontSize: 15.5, fontWeight: "700" },
  rowTitle: { color: palette.text, fontSize: 15.5, fontWeight: "700" },
  rowHint: { color: palette.muted, fontSize: 13, marginTop: 3 },
  error: { color: palette.danger, fontSize: 13.5, lineHeight: 19 },
  remove: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 48, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,90,90,0.4)", backgroundColor: "rgba(255,90,90,0.07)", marginTop: 2 },
  removing: { flexDirection: "row", alignItems: "center", gap: 12, alignSelf: "stretch", borderRadius: 14, backgroundColor: palette.raised, padding: 10 },
  removingCover: { width: 40, height: 58, borderRadius: 7 },
  removingTitle: { color: palette.text, fontSize: 15, fontWeight: "700" },
  removingMeta: { color: palette.muted, fontSize: 12.5, marginTop: 3 },
  removeText: { color: palette.danger, fontSize: 15, fontWeight: "700" },
});
