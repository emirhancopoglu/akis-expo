import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PixelIcon from '../components/PixelIcon';
import Scene from '../components/Scene';
import { PrimaryButton } from '../components/ui';
import { posts, rules } from '../data';
import {
  applyExpenses,
  closeDay,
  DayClose,
  defaultPaid,
  earnings,
  expensesForDay,
  familyStatus,
  nightFor,
  Status,
} from '../engine/economy';
import { sfx } from '../engine/audio';
import { wrongDecision } from '../engine/haptics';
import { collectEffects, ShiftResult } from '../engine/shift';
import type { Decision } from '../engine/types';
import type { GameSave } from '../save';
import { body, colors, fonts } from '../theme';

const decisionText: Record<Decision, string> = { approve: 'ONAY', delete: 'SİL', tag: 'ETİKET', report: 'İHBAR' };
const toneColor: Record<Status['tone'], string> = { good: colors.ok, warn: colors.warm, bad: colors.danger };

type Props = {
  save: GameSave;
  result: ShiftResult;
  onContinue: (close: DayClose) => void;
};

// GDD day-end (30 s): wage, fines, the family's needs. Choose what to pay for.
export default function DayEndScreen({ save, result, onContinue }: Props) {
  const insets = useSafeAreaInsets();
  const { lines, total } = earnings(result);
  const available = Math.max(0, save.savings + total);
  const expenses = useMemo(() => expensesForDay(result.day), [result.day]);
  const [paid, setPaid] = useState(() => defaultPaid(expenses, available));
  const [showReport, setShowReport] = useState(false);

  const spent = expenses.filter((e) => paid.has(e.id)).reduce((s, e) => s + e.price, 0);
  const remaining = available - spent;
  const status = familyStatus(applyExpenses(save.family, paid));
  const effects = useMemo(() => collectEffects(result.records), [result.records]);
  const messages = nightFor(result.day, [...save.flags, ...effects.flags]);
  const wrong = result.records.filter((r) => !r.correct);
  const unread = messages.filter((m) => m.from !== 'ev').length;
  useEffect(() => {
    if (unread > 0) sfx('notify', 0.6);
  }, [unread]);

  const toggle = (id: string, price: number) => {
    const next = new Set(paid);
    if (next.has(id)) next.delete(id);
    else if (price <= remaining) {
      next.add(id);
      sfx('tap', 0.6);
    }
    else return wrongDecision();
    setPaid(next);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Scene name="S-04" height={120} label="Akşam, pencereden şehrin ışıkları" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>GÜN {result.day} SONU</Text>
          <Text style={styles.caption}>Birikim: {save.savings} ₺</Text>
        </View>

        <View style={styles.paper}>
          {lines.map((l) => (
            <View key={l.id} style={styles.row}>
              <Text style={[styles.rowText, l.amount < 0 && styles.neg, l.amount === 0 && styles.zero]}>{l.label}</Text>
              <Text style={[styles.rowText, l.amount < 0 && styles.neg, l.amount === 0 && styles.zero]}>
                {l.amount > 0 ? `+${l.amount}` : l.amount < 0 ? `−${-l.amount}` : '0'}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.total}>Bugünkü kazanç</Text>
            <Text style={styles.total}>{total} ₺</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>GİDERLER · öde ya da atla</Text>
          {expenses.map((e) => {
            const on = paid.has(e.id);
            const affordable = on || e.price <= remaining;
            return (
              <Pressable
                key={e.id}
                onPress={() => toggle(e.id, e.price)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={[styles.expense, on && styles.expenseOn]}
              >
                <View style={styles.expenseLeft}>
                  <View style={[styles.box, on && styles.boxOn]} />
                  <Text style={[styles.expenseText, !on && styles.expenseOff]}>{e.label}</Text>
                </View>
                <Text style={[styles.expenseText, !on && styles.expenseOff, !affordable && { color: colors.danger }]}>
                  {e.price} ₺
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.balance, { borderColor: remaining > 0 ? colors.ok : colors.warm }]}>
          <Text style={styles.balanceLabel}>Kalan birikim</Text>
          <Text style={[styles.balanceValue, { color: remaining > 0 ? colors.ok : colors.warm }]}>{remaining} ₺</Text>
        </View>

        <View style={styles.statusRow}>
          <StatusTile label="Annen" status={status.mother} />
          <StatusTile label="Ela" status={status.ela} />
          <StatusTile label="Ev" status={status.home} />
        </View>

        {wrong.length > 0 ? (
          <Pressable onPress={() => setShowReport((v) => !v)} style={styles.reportToggle}>
            <Text style={styles.label}>HATA RAPORU ({wrong.length})</Text>
            <PixelIcon name={showReport ? 'up' : 'down'} size={10} color={colors.muted} />
          </Pressable>
        ) : null}
        {showReport
          ? wrong.map((r) => {
              const post = posts.find((p) => p.id === r.postId);
              const rule = rules.find((x) => x.id === r.ruleId);
              return (
                <View key={r.postId} style={styles.mistake}>
                  <Text style={styles.mistakeText} numberOfLines={2}>
                    @{post?.author}: {post?.text}
                  </Text>
                  <Text style={styles.mistakeWhy}>
                    Sen: {r.removedComment != null ? 'YORUM SİL' : decisionText[r.decision]} · Doğrusu:{' '}
                    {r.expectedComment != null ? 'YORUM SİL' : decisionText[r.expected]}
                    {rule ? ` (${rule.code})` : ' (kural yok)'}
                  </Text>
                </View>
              );
            })
          : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {unread > 0 ? (
          <View style={styles.newMsg}>
            <View style={styles.dot} />
            <Text style={styles.newMsgText}>{unread} yeni mesaj</Text>
          </View>
        ) : null}
        <PrimaryButton
          label="GECEYE GEÇ"
          tone="navy"
          onPress={() => onContinue(closeDay(save, result, paid, effects))}
        />
      </View>
    </View>
  );
}

function StatusTile({ label, status }: { label: string; status: Status }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={[styles.tileValue, { color: toneColor[status.tone] }]}>{status.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: 2, color: colors.paper },
  caption: { fontFamily: fonts.regular, fontSize: body(12), color: colors.muted },
  paper: {
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderColor: colors.night,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
    shadowColor: colors.night,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowText: { fontFamily: fonts.regular, fontSize: body(14), color: colors.bg },
  neg: { color: colors.dangerDeep },
  zero: { color: colors.inkMuted },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 3,
    borderStyle: 'dashed',
    borderTopColor: colors.bg,
    marginTop: 4,
    paddingTop: 6,
  },
  total: { fontFamily: fonts.regular, fontSize: body(16), color: colors.bg },
  section: { gap: 6 },
  label: { fontFamily: fonts.regular, fontSize: body(11), letterSpacing: 2, color: colors.muted },
  expense: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.panel,
    borderWidth: 2,
    borderColor: colors.line,
  },
  expenseOn: { borderColor: colors.lineSoft },
  expenseLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 14, height: 14, borderWidth: 2, borderColor: colors.lineSoft },
  boxOn: { backgroundColor: colors.paper, borderColor: colors.paper },
  expenseText: { fontFamily: fonts.regular, fontSize: body(14), color: colors.paper },
  expenseOff: { color: colors.muted, textDecorationLine: 'line-through' },
  balance: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 3,
  },
  balanceLabel: { fontFamily: fonts.regular, fontSize: body(14), color: colors.paper },
  balanceValue: { fontFamily: fonts.regular, fontSize: body(20) },
  statusRow: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    backgroundColor: colors.panel,
    borderWidth: 2,
    borderColor: colors.lineSoft,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 2,
  },
  tileLabel: { fontFamily: fonts.regular, fontSize: body(12), color: colors.muted },
  tileValue: { fontFamily: fonts.semibold, fontSize: 12, textAlign: 'center' },
  reportToggle: { paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 8 },
  mistake: { backgroundColor: colors.panel, borderWidth: 2, borderColor: colors.lineSoft, padding: 10, gap: 4 },
  mistakeText: { fontFamily: fonts.regular, fontSize: body(13), lineHeight: body(18), color: colors.paper },
  mistakeWhy: { fontFamily: fonts.semibold, fontSize: 12, color: colors.dangerText },
  footer: { paddingHorizontal: 16, gap: 10 },
  newMsg: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, backgroundColor: colors.warm },
  newMsgText: { fontFamily: fonts.regular, fontSize: body(13), color: colors.warm },
});
