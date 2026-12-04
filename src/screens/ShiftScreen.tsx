import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import InspectSheet from '../components/InspectSheet';
import Rulebook from '../components/Rulebook';
import SwipeCard, { SwipeCardHandle } from '../components/SwipeCard';
import SettingsSheet from '../components/SettingsSheet';
import Sheet from '../components/Sheet';
import TagPicker from '../components/TagPicker';
import { sfx, startLoop, stopLoop } from '../engine/audio';
import { agreesWithOzge, OBJECTION_FROM_DAY, OBJECTION_REASONS, ozgeLabel, ozgeSuggest, ozgeTally } from '../engine/ozge';
import { activeRules, newRules } from '../engine/rules';
import { INSPECT_COST_MS, MAX_WARNINGS, ShiftResult, useShift } from '../engine/shift';
import type { Decision, Post, TagLabel } from '../engine/types';
import { colors, fonts } from '../theme';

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
  const [objection, setObjection] = useState<{ decision: Decision; tagLabel?: TagLabel } | null>(null);
  const cardRef = useRef<SwipeCardHandle>(null);

  // Inspecting, tagging and objecting pause the clock; the rulebook does not (pressure stays on).
  const shift = useShift(day, inspecting !== null || tagOpen || objection !== null || menuOpen, onEnd, flags);
  const suggestion = shift.current ? ozgeSuggest(shift.current, day) : null;
  const tally = ozgeTally(shift.records);
  const uyumTotal = ozgeTotal + tally.total;
  const uyum = uyumTotal ? Math.round(((ozgeAgree + tally.agree) / uyumTotal) * 100) : 100;

  // Day 23+ (K23): overruling ÖZGE asks for a reason before the decision counts.
  const commit = (decision: Decision, tagLabel?: TagLabel) => {
    if (day >= OBJECTION_FROM_DAY && suggestion && !agreesWithOzge(decision, suggestion.decision)) {
      setObjection({ decision, tagLabel });
    } else {
      shift.decide(decision, tagLabel);
    }
  };
  const rules = activeRules(day);

  // GDD: a minimal pulse during the shift; AKIŞ's notification opens it.
  useEffect(() => {
    sfx('notify', 0.8);
    startLoop('pulse', 0.5);
    return () => stopLoop('pulse');
  }, []);

  // Wrong decisions flash the rule that was broken, then fade after a moment.
  const [hiddenToast, setHiddenToast] = useState(0);
  const fb = shift.feedback;
  const toast =
    fb && !fb.correct && hiddenToast !== fb.id
      ? `UYARI · ${fb.verdict.rule ? `${fb.verdict.rule.code}: ${fb.verdict.rule.text}` : 'Hiçbir kurala aykırı değildi, onaylanmalıydı.'}`
      : null;
  useEffect(() => {
    if (!fb || fb.correct) return;
    const id = setTimeout(() => setHiddenToast(fb.id), 2200);
    return () => clearTimeout(id);
  }, [fb]);

  const elapsed = 1 - shift.timeLeftMs / shift.durationMs;
  const clockMin = Math.floor(SHIFT_START_MIN + elapsed * SHIFT_LENGTH_MIN);
  const clock = `${pad(Math.floor(clockMin / 60))}:${pad(clockMin % 60)}`;

  const cardBusy = () => cardRef.current?.isBusy() ?? false;

  const openInspect = () => {
    if (!shift.current || inspecting || cardBusy()) return;
    shift.spendTime(INSPECT_COST_MS);
    setInspecting(shift.current);
  };

  const reportLocked = day < REPORT_FROM_DAY;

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
          <Text style={styles.pauseText}>II</Text>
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

      <View style={styles.timerTrack} accessibilityLabel="Vardiya süresi">
        <View style={[styles.timerFill, { width: `${(shift.timeLeftMs / shift.durationMs) * 100}%` }]} />
      </View>

      <View style={styles.stage}>
        <Text style={[styles.sideLabel, styles.sideLeft]}>◀ SİL</Text>
        <Text style={[styles.sideLabel, styles.sideRight]}>ONAYLA ▶</Text>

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
            onTagRequest={() => setTagOpen(true)}
            onInspect={openInspect}
          />
        ) : null}

        {toast ? (
          <View style={styles.toast} pointerEvents="none">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.hint}>▲ yukarı kaydır: ETİKETLE · basılı tut: İNCELE</Text>

      <View style={styles.buttons}>
        <ActionButton label="SİL" tone="danger" onPress={() => cardRef.current?.fling('delete')} />
        <ActionButton label="İNCELE" onPress={openInspect} />
        <ActionButton label="ETİKET" onPress={() => !cardBusy() && setTagOpen(true)} />
        <ActionButton label="İHBAR" tone="warm" disabled={reportLocked} onPress={() => cardRef.current?.fling('report')} />
        <ActionButton label="ONAY" tone="ok" onPress={() => cardRef.current?.fling('approve')} />
      </View>

      <Pressable style={[styles.rulebookBar, { paddingBottom: insets.bottom + 18 }]} onPress={() => setRulebookOpen(true)}>
        <Text style={styles.rulebookTitle}>KURAL KİTAPÇIĞI</Text>
        <Text style={styles.rulebookMeta}>
          {rules.length} kural{newRules(day).length ? ` · ${newRules(day).length} yeni` : ''} ▲
        </Text>
      </Pressable>

      <Rulebook visible={rulebookOpen} day={day} rules={rules} onClose={() => setRulebookOpen(false)} />
      <InspectSheet post={inspecting} costSec={INSPECT_COST_MS / 1000} onClose={() => setInspecting(null)} />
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
        subtitle="devam ▼"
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
              if (objection) shift.decide(objection.decision, objection.tagLabel, r);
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
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, letterSpacing: 1 },
  logo: { fontFamily: fonts.bold, fontSize: 20, letterSpacing: 2, color: colors.paper },
  quota: { fontFamily: fonts.semibold, color: colors.paper },
  pause: { width: 44, height: 44, borderWidth: 3, borderColor: colors.lineSoft, alignItems: 'center', justifyContent: 'center' },
  pauseText: { fontFamily: fonts.bold, fontSize: 16, color: colors.paper, letterSpacing: 2 },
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
  objectionNote: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.inkMuted },
  reason: { borderWidth: 3, borderColor: colors.ozge, backgroundColor: colors.ozgeBg, padding: 12 },
  reasonText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ozgeText },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  warnBox: { width: 12, height: 12, backgroundColor: colors.line },
  timerTrack: { height: 8, backgroundColor: colors.line },
  timerFill: { height: 8, backgroundColor: colors.warm },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  sideLabel: {
    position: 'absolute',
    top: '50%',
    fontFamily: fonts.regular,
    fontSize: 13,
    letterSpacing: 3,
    width: 120,
    textAlign: 'center',
  },
  sideLeft: { left: -48, color: colors.danger, transform: [{ rotate: '-90deg' }] },
  sideRight: { right: -48, color: colors.ok, transform: [{ rotate: '90deg' }] },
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
  hint: { textAlign: 'center', fontFamily: fonts.regular, fontSize: 11, color: colors.muted, letterSpacing: 1, paddingBottom: 8 },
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
