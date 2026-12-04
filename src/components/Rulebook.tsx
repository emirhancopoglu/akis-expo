import { StyleSheet, Text, View } from 'react-native';

import type { Rule } from '../engine/types';
import { body, colors, fonts } from '../theme';
import Sheet from './Sheet';

type Props = { visible: boolean; day: number; rules: Rule[]; onClose: () => void };

// GDD: a drawer pulled up from the bottom; rules pile up and sometimes clash.
// Newest rules are listed first, because the later rule wins a conflict.
export default function Rulebook({ visible, day, rules, onClose }: Props) {
  const ordered = [...rules].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0) || b.from_day - a.from_day);
  return (
    <Sheet visible={visible} title="KURAL KİTAPÇIĞI" onClose={onClose}>
      <Text style={styles.note}>Kurallar çelişirse yeni kural geçerlidir. “Her zaman” diyen kurallar hariç.</Text>
      {ordered.map((r) => {
        const isNew = r.from_day === day;
        return (
          <View key={r.id} style={[styles.rule, isNew && styles.ruleNew]}>
            <View style={styles.ruleHead}>
              <Text style={styles.code}>{r.code}</Text>
              {isNew ? (
                <Text style={styles.newBadge}>YENİ</Text>
              ) : (
                <Text style={styles.since}>{r.priority ? 'HER ZAMAN GEÇERLİ' : `Gün ${r.from_day}`}</Text>
              )}
            </View>
            <Text style={styles.text}>{r.text}</Text>
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.regular, fontSize: body(12), color: colors.inkMuted },
  rule: { borderWidth: 3, borderColor: colors.bg, padding: 10, gap: 4 },
  ruleNew: { borderColor: colors.danger, backgroundColor: '#f6ddd8' },
  ruleHead: { flexDirection: 'row', justifyContent: 'space-between' },
  code: { fontFamily: fonts.bold, fontSize: 12, color: colors.bg },
  newBadge: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: '#fff',
    backgroundColor: colors.danger,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  since: { fontFamily: fonts.regular, fontSize: body(11), color: colors.inkMuted },
  text: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.bg },
});
