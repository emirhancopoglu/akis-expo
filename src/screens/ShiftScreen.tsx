import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import InspectSheet from '../components/InspectSheet';
import PixelIcon from '../components/PixelIcon';
import Rulebook from '../components/Rulebook';
import SwipeCard, { SwipeCardHandle } from '../components/SwipeCard';
import SettingsSheet from '../components/SettingsSheet';
import Sheet from '../components/Sheet';
import TagPicker from '../components/TagPicker';
import { sfx } from '../engine/audio';
import { decidedByHiddenTag, findingsFor } from '../engine/findings';
import { agreesWithOzge, OBJECTION_FROM_DAY, OBJECTION_REASONS, ozgeLabel, ozgeSuggest, ozgeTally } from '../engine/ozge';
import { activeRules, newRules, TAG_FROM_DAY } from '../engine/rules';
import { MAX_WARNINGS, ShiftResult, useShift } from '../engine/shift';
import type { Decision, Post, TagLabel } from '../engine/types';
import { body, colors, fonts } from '../theme';

/** Report button unlocks on day 8 (GDD). */
const REPORT_FROM_DAY = 8;
const SHIFT_START_MIN = 9 * 60;
const SHIFT_LENGTH_MIN = 8 * 60;

const pad = (n: number) => String(n).padStart(2, '0');

type Props = {
  day: number;
  flags: string[];
  /** ÖZGE agreement carried over from earlier days. */
  ozgeAgree: number;
  ozgeTotal: number;
  onEnd: (r: ShiftResult) => void;
  /** Leave the shift for the title screen; the day restarts from the save. */
  onQuit: () => void;
};

export default function ShiftScreen({ day, flags, ozgeAgree, ozgeTotal, onEnd, onQuit }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 56, 340);

  const [rulebookOpen, setRulebookOpen] = useState(false);
  const [inspecting, setInspecting] = useState<Post | null>(null);
  const [tagOpen, setTagOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [objection, setObjection] = useState<{ decision: Decision; tagLabel?: TagLabel; removed?: number } | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const cardRef = useRef<SwipeCardHandle>(null);
  /** The comment picked in the comments sheet; the card then flies out as approved. */
  const removal = useRef<number | undefined>(undefined);

  const shift = useShift(day, onEnd, flags);
  const suggestion = shift.current ? ozgeSuggest(shift.current, day) : null;
  const tally = ozgeTally(shift.records);
  const uyumTotal = ozgeTotal + tally.total;
  const uyum = uyumTotal ? Math.round(((ozgeAgree + tally.agree) / uyumTotal) * 100) : 100;

  // Day 23+ (K23): overruling ÖZGE asks for a reason before the decision counts.
  const commit = (decision: Decision, tagLabel?: TagLabel) => {
    const removed = removal.current;
    removal.current = undefined;
    if (day >= OBJECTION_FROM_DAY && suggestion && !agreesWithOzge(decision, suggestion.decision)) {
      setObjection({ decision, tagLabel, removed });
    } else {
      shift.decide(decision, tagLabel, undefined, removed);
    }
  };
  const rules = activeRules(day);

  // AKIŞ's notification opens the shift; the music itself is set by App per screen.
  useEffect(() => {
    sfx('notify', 0.8);
  }, []);

  // Wrong decisions flash the rule that was broken, then fade after a moment.
  const [hiddenToast, setHiddenToast] = useState(0);
  const fb = shift.feedback;
  const missedHidden = fb && decidedByHiddenTag(fb.post, fb.verdict) && !shift.records.at(-1)?.inspected;
  const ruleLine = fb?.verdict.rule
    ? `${fb.verdict.rule.code}: ${fb.verdict.rule.text}`
    : fb?.note ?? 'Hiçbir kurala aykırı değildi, onaylanmalıydı.';
  const toast =
    fb && !fb.correct && hiddenToast !== fb.id
      ? `UYARI · ${ruleLine}` +
        (fb.note && fb.verdict.rule ? `
${fb.note}` : '') +
        (missedHidden ? `
İncelemedin: ${findingsFor(fb.post)[0]}` : '')
      : null;
  useEffect(() => {
    if (!fb || fb.correct) return;
    const id = setTimeout(() => setHiddenToast(fb.id), 3200);
    return () => clearTimeout(id);
  }, [fb]);

  // The wall clock moves with the work done, not with real time.
  const elapsed = shift.queue.length ? shift.records.length / shift.queue.length : 0;
  const clockMin = Math.floor(SHIFT_START_MIN + elapsed * SHIFT_LENGTH_MIN);
  const clock = `${pad(Math.floor(clockMin / 60))}:${pad(clockMin % 60)}`;

  const cardBusy = () => cardRef.current?.isBusy() ?? false;

  const openInspect = () => {
    if (!shift.current || inspecting || cardBusy()) return;
    shift.markInspected(shift.current.id);
    setInspecting(shift.current);
  };

  const reportLocked = day < REPORT_FROM_DAY;
  // Tagging only exists once a rule asks for a tag (K6).
  const tagLocked = day < TAG_FROM_DAY;
  const openTag = () => !tagLocked && !cardBusy() && setTagOpen(true);
  const hasComments = Boolean(shift.current?.comments?.length);
  const openComments = () => hasComments && !cardBusy() && setCommentsOpen(true);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={{ gap: 2 }}>
          <Text style={styles.caption}>
            GÜN {day} · {clock}
          </Text>
          <Text style={styles.logo}>AKIŞ</Text>
          {suggestion || uyumTotal ? <Text style={styles.uyum}>ÖZGE UYUMU %{uyum}</Text> : null}
        </View>
        <Pressable
          style={({ pressed }) => [styles.pause, pressed && { opacity: 0.6 }]}
          onPress={() => setMenuOpen(true)}
          accessibilityLabel="Duraklat"
        >
          <PixelIcon name="pause" size={16} color={colors.paper} />
        </Pressable>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Text style={styles.caption}>
            KOTA{' '}
            <Text style={styles.quota}>
              {shift.records.length}/{shift.queue.length}
            </Text>
          </Text>
          <View style={styles.warnRow} accessibilityLabel={`Uyarılar: ${shift.warnings} / ${MAX_WARNINGS}`}>
            <Text style={[styles.caption, { fontSize: 11, marginRight: 2 }]}>UYARI</Text>
            {Array.from({ length: MAX_WARNINGS }, (_, i) => (
              <View key={i} style={[styles.warnBox, i < shift.warnings && { backgroundColor: colors.danger }]} />
            ))}
          </View>
        </View>
      </View>

      <View style={styles.timerTrack} accessibilityLabel="Kota ilerlemesi">
        <View style={[styles.timerFill, { width: `${elapsed * 100}%` }]} />
      </View>

      <View style={styles.stage}>
        <View style={[styles.side, styles.sideLeft]}>
          <PixelIcon name="left" size={12} color={colors.danger} />
          <Text style={[styles.sideLabel, { color: colors.danger }]}>SİL</Text>
        </View>
        <View style={[styles.side, styles.sideRight]}>
          <Text style={[styles.sideLabel, { color: colors.ok }]}>ONAYLA</Text>
          <PixelIcon name="right" size={12} color={colors.ok} />
        </View>

        {suggestion ? (
          <View style={styles.ozgeChip} accessibilityLabel={`ÖZGE önerisi ${ozgeLabel[suggestion.decision]}, yüzde ${suggestion.confidence}`}>
            <Text style={styles.ozgeChipText}>
              ÖZGE önerisi: {ozgeLabel[suggestion.decision]} · %{suggestion.confidence}
            </Text>
          </View>
        ) : null}

        {shift.current ? (
          <SwipeCard
            key={shift.current.id}
            ref={cardRef}
            post={shift.current}
            width={cardWidth}
            onDecide={(d) => commit(d)}
            onTagRequest={openTag}
            canTag={!tagLocked}
            onInspect={openInspect}
            onTap={openComments}
          />
        ) : null}

        {toast ? (
          <View style={styles.toast} pointerEvents="none">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.hintRow}>
        <PixelIcon name="left" size={10} color={colors.muted} />
        <Text style={styles.hint}>sil</Text>
        <PixelIcon name="right" size={10} color={colors.muted} />
        <Text style={styles.hint}>onayla</Text>
        {!tagLocked ? (
          <>
            <PixelIcon name="up" size={10} color={colors.muted} />
            <Text style={styles.hint}>etiketle</Text>
          </>
        ) : null}
        <PixelIcon name="hold" size={10} color={colors.muted} />
        <Text style={styles.hint}>basılı tut: incele</Text>
      </View>

      <View style={styles.buttons}>
        <ActionButton label="İNCELE" onPress={openInspect} />
        <ActionButton label="ETİKET" disabled={tagLocked} onPress={openTag} />
        <ActionButton label="YORUM" disabled={!hasComments} onPress={openComments} />
        <ActionButton label="İHBAR" tone="warm" disabled={reportLocked} onPress={() => cardRef.current?.fling('report')} />
      </View>

      <Pressable style={[styles.rulebookBar, { paddingBottom: insets.bottom + 18 }]} onPress={() => setRulebookOpen(true)}>
        <Text style={styles.rulebookTitle}>KURAL KİTAPÇIĞI</Text>
        <View style={styles.rulebookRight}>
          <Text style={styles.rulebookMeta}>
            {rules.length} kural{newRules(day).length ? ` · ${newRules(day).length} yeni` : ''}
          </Text>
          <PixelIcon name="up" size={12} color={colors.bg} />
        </View>
      </Pressable>

      <Rulebook visible={rulebookOpen} day={day} rules={rules} onClose={() => setRulebookOpen(false)} />
      <InspectSheet post={inspecting} day={day} onClose={() => setInspecting(null)} />
      <TagPicker
        visible={tagOpen}
        onClose={() => setTagOpen(false)}
        onPick={(label) => {
          setTagOpen(false);
          commit('tag', label);
        }}
      />
      <SettingsSheet
        visible={menuOpen}
        title="DURAKLATILDI"
        subtitle="devam"
        onClose={() => {
          setMenuOpen(false);
          setConfirmQuit(false);
        }}
      >
        <Pressable
          style={({ pressed }) => [styles.quit, pressed && { opacity: 0.7 }]}
          onPress={() => (confirmQuit ? onQuit() : setConfirmQuit(true))}
        >
          <Text style={styles.quitText}>{confirmQuit ? 'EMİN MİSİN? BUGÜN BAŞTAN BAŞLAR' : 'ANA MENÜYE DÖN'}</Text>
        </Pressable>
      </SettingsSheet>
      <Sheet visible={commentsOpen} title="YORUMLAR" subtitle="vazgeç" onClose={() => setCommentsOpen(false)}>
        <Text style={styles.objectionNote}>
          Gönderi temizse kurala aykırı yorumu tek başına silebilirsin; gönderi onaylanır. Gönderinin kendisi kurala aykırıysa
          kartı sola kaydır.
        </Text>
        {shift.current?.comments?.map((c, i) => (
          <View key={i} style={styles.commentRow}>
            <Text style={styles.commentText}>
              <Text style={styles.commentAuthor}>@{c.author} </Text>
              {c.text}
            </Text>
            <Pressable
              accessibilityLabel={`@${c.author} yorumunu sil`}
              style={({ pressed }) => [styles.commentDelete, pressed && { opacity: 0.7 }]}
              onPress={() => {
                setCommentsOpen(false);
                removal.current = i;
                cardRef.current?.fling('approve');
              }}
            >
              <Text style={styles.commentDeleteText}>SİL</Text>
            </Pressable>
          </View>
        ))}
      </Sheet>
      <Sheet
        visible={objection !== null}
        title="GEREKÇE"
        subtitle={suggestion ? `ÖZGE: ${ozgeLabel[suggestion.decision]} · sen: ${objection ? ozgeLabel[objection.decision] : ''}` : ''}
        onClose={() => {
          // Backing out means going along with ÖZGE after all.
          if (suggestion) shift.decide(suggestion.decision);
          setObjection(null);
        }}
      >
        <Text style={styles.objectionNote}>K23: İtirazlar denetçiye iletilir. Vazgeçersen ÖZGE’nin önerisi uygulanır.</Text>
        {OBJECTION_REASONS.map((r) => (
          <Pressable
            key={r}
            style={({ pressed }) => [styles.reason, pressed && { opacity: 0.7 }]}
            onPress={() => {
              if (objection) shift.decide(objection.decision, objection.tagLabel, r, objection.removed);
              setObjection(null);
            }}
          >
            <Text style={styles.reasonText}>{r}</Text>
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}

type Tone = 'danger' | 'ok' | 'warm' | 'plain';
const toneStyle: Record<Tone, { bg: string; border: string; text: string }> = {
  danger: { bg: colors.dangerBg, border: colors.danger, text: colors.dangerText },
  ok: { bg: colors.okBg, border: colors.ok, text: colors.okText },
  warm: { bg: colors.panel, border: colors.lineSoft, text: colors.warm },
  plain: { bg: colors.panel, border: colors.lineSoft, text: colors.paper },
};

function ActionButton({ label, onPress, tone = 'plain', disabled }: { label: string; onPress: () => void; tone?: Tone; disabled?: boolean }) {
  const t = toneStyle[tone];
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: t.bg, borderColor: t.border },
        disabled && { opacity: 0.35 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.actionText, { color: t.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: colors.night,
    borderBottomWidth: 4,
    borderBottomColor: colors.line,
  },
  caption: { fontFamily: fonts.regular, fontSize: body(12), color: colors.muted, letterSpacing: 1 },
  logo: { fontFamily: fonts.bold, fontSize: 20, letterSpacing: 2, color: colors.paper },
  quota: { fontFamily: fonts.semibold, color: colors.paper },
  pause: { width: 44, height: 44, borderWidth: 3, borderColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  quit: { borderWidth: 3, borderColor: colors.danger, backgroundColor: colors.dangerBg, padding: 14, alignItems: 'center' },
  quitText: { fontFamily: fonts.bold, fontSize: 13, letterSpacing: 1, color: colors.dangerText },
  uyum: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1, color: colors.ozge },
  ozgeChip: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    backgroundColor: colors.ozgeBg,
    borderWidth: 2,
    borderColor: colors.ozge,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ozgeChipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.ozgeText, letterSpacing: 1 },
  objectionNote: { fontFamily: fonts.regular, fontSize: body(12), lineHeight: body(17), color: colors.inkMuted },
  reason: { borderWidth: 3, borderColor: colors.ozge, backgroundColor: colors.ozgeBg, padding: 12 },
  reasonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ozgeText },
  commentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 2, borderBottomColor: '#d4cebd', paddingVertical: 8 },
  commentText: { flex: 1, fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(19), color: colors.bg },
  commentAuthor: { fontFamily: fonts.semibold, fontSize: 12, color: colors.inkMuted },
  commentDelete: { borderWidth: 3, borderColor: colors.danger, backgroundColor: colors.dangerBg, paddingHorizontal: 12, paddingVertical: 8 },
  commentDeleteText: { fontFamily: fonts.bold, fontSize: 12, color: colors.dangerText },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  warnBox: { width: 12, height: 12, backgroundColor: colors.line },
  timerTrack: { height: 8, backgroundColor: colors.line },
  timerFill: { height: 8, backgroundColor: colors.warm },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  side: {
    position: 'absolute',
    top: '50%',
    width: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sideLabel: { fontFamily: fonts.regular, fontSize: body(13), letterSpacing: 3 },
  sideLeft: { left: -48, transform: [{ rotate: '-90deg' }] },
  sideRight: { right: -48, transform: [{ rotate: '90deg' }] },
  toast: {
    position: 'absolute',
    top: 12,
    left: 16,
    right: 16,
    backgroundColor: colors.dangerBg,
    borderWidth: 3,
    borderColor: colors.danger,
    padding: 10,
  },
  toastText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.dangerText },
  hintRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingBottom: 8 },
  hint: { fontFamily: fonts.regular, fontSize: body(10), color: colors.muted, marginRight: 4 },
  rulebookRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  buttons: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  action: { flex: 1, height: 52, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: fonts.semibold, fontSize: 12 },
  rulebookBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    backgroundColor: colors.paper,
    borderTopWidth: 4,
    borderTopColor: colors.night,
  },
  rulebookTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.bg },
  rulebookMeta: { fontFamily: fonts.semibold, fontSize: 12, color: colors.bg },
});
