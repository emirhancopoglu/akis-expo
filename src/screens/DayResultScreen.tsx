import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '../components/ui';
import { posts, rules } from '../data';
import { collectEffects, ShiftResult } from '../engine/shift';
import type { Decision } from '../engine/types';
import { colors, fonts } from '../theme';

const decisionText: Record<Decision, string> = { approve: 'ONAY', delete: 'SİL', tag: 'ETİKET' };

const reasonText = {
  done: 'Vardiya tamamlandı.',
  timeout: 'Süre doldu. Kota eksik kaldı.',
  fired: 'Üç uyarı. Görev Telefonuna el konuldu.',
} as const;

type Props = {
  result: ShiftResult;
  isLastDay: boolean;
  onNext: () => void;
  onRetry: () => void;
};

// Phase 1 stand-in for the GDD's day-end screen: scoring only, no money yet.
export default function DayResultScreen({ result, isLastDay, onNext, onRetry }: Props) {
  const insets = useSafeAreaInsets();
  const correct = result.records.filter((r) => r.correct).length;
  const wrong = result.records.filter((r) => !r.correct);
  const { stats } = collectEffects(result.records);
  const fired = result.endReason === 'fired';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>{fired ? 'KOVULDUN' : `GÜN ${result.day} SONU`}</Text>
        <Text style={[styles.reason, fired && { color: colors.danger }]}>{reasonText[result.endReason]}</Text>

        <View style={styles.paper}>
          <Row label="Karar verilen" value={`${result.records.length}/${result.quota}`} />
          <Row label="Doğru" value={String(correct)} />
          <Row label="Uyarı" value={String(wrong.length)} danger={wrong.length > 0} />
          <View style={styles.divider} />
          <Row label="Kalan süre" value={`${Math.ceil(result.timeLeftMs / 1000)} sn`} bold />
        </View>

        {wrong.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.label}>HATALAR</Text>
            {wrong.map((r) => {
              const post = posts.find((p) => p.id === r.postId);
              const rule = rules.find((x) => x.id === r.ruleId);
              return (
                <View key={r.postId} style={styles.mistake}>
                  <Text style={styles.mistakeText} numberOfLines={2}>
                    @{post?.author}: {post?.text}
                  </Text>
                  <Text style={styles.mistakeWhy}>
                    Sen: {decisionText[r.decision]} · Doğrusu: {decisionText[r.expected]}
                    {rule ? ` (${rule.code})` : ' (kural yok)'}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={[styles.section, styles.dev]}>
          <Text style={styles.label}>GİZLİ DEĞİŞKENLER · yalnızca prototipte görünür</Text>
          <Text style={styles.devText}>
            Sadakat {fmt(stats.sadakat)} · Vicdan {fmt(stats.vicdan)} · Yankı {fmt(stats.yanki)}
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {fired ? (
          <PrimaryButton label="GÜNÜ BAŞTAN OYNA" onPress={onRetry} />
        ) : (
          <PrimaryButton label={isLastDay ? 'PROTOTİP SONU · BAŞA DÖN' : 'SONRAKİ GÜN'} onPress={onNext} tone="navy" />
        )}
      </View>
    </View>
  );
}

const fmt = (n: number) => (n > 0 ? `+${n}` : String(n));

function Row({ label, value, danger, bold }: { label: string; value: string; danger?: boolean; bold?: boolean }) {
  const style = [styles.rowText, danger && { color: colors.dangerDeep }, bold && styles.bold];
  return (
    <View style={styles.row}>
      <Text style={style}>{label}</Text>
      <Text style={style}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, gap: 16 },
  title: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: 2, color: colors.paper, marginTop: 8 },
  reason: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  paper: {
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderColor: colors.night,
    padding: 12,
    gap: 4,
    shadowColor: colors.night,
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  rowText: { fontFamily: fonts.regular, fontSize: 14, color: colors.bg },
  bold: { fontFamily: fonts.bold, fontSize: 16 },
  divider: { borderTopWidth: 3, borderStyle: 'dashed', borderTopColor: colors.bg, marginVertical: 4 },
  section: { gap: 8 },
  label: { fontFamily: fonts.regular, fontSize: 11, letterSpacing: 2, color: colors.muted },
  mistake: { backgroundColor: colors.panel, borderWidth: 2, borderColor: colors.lineSoft, padding: 10, gap: 4 },
  mistakeText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.paper },
  mistakeWhy: { fontFamily: fonts.semibold, fontSize: 12, color: colors.dangerText },
  dev: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.ozge, padding: 10 },
  devText: { fontFamily: fonts.regular, fontSize: 13, color: colors.ozgeText },
  footer: { paddingHorizontal: 16 },
});
