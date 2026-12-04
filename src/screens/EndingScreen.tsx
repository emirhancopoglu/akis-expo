import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Avatar from '../components/Avatar';
import Scene from '../components/Scene';
import { PrimaryButton } from '../components/ui';
import { arcEndings, endingFor } from '../engine/ending';
import type { GameSave } from '../save';
import { body, colors, fonts } from '../theme';

// GDD: five endings after day 30, plus a summary of how the player moderated.
export default function EndingScreen({ save, onRestart }: { save: GameSave; onRestart: () => void }) {
  const insets = useSafeAreaInsets();
  const ending = endingFor(save);
  const uyum = save.ozgeTotal ? Math.round((save.ozgeAgree / save.ozgeTotal) * 100) : 0;
  const rows: [string, string][] = [
    ['Birikim', `${save.savings} ₺`],
    ['ÖZGE uyumu', `%${uyum}`],
    ['Gerekçeli itiraz', String(save.objections)],
    ['Kurala rağmen bırakılan', String(save.mercy)],
    ['İhbar edilen hesap', String(save.flags.filter((f) => f.startsWith('reported_')).length)],
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <Scene name={ending.image} height={300} label={ending.title} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.kicker}>SON · 30. GÜN</Text>
        <Text style={styles.title}>{ending.title}</Text>
        <Text style={styles.body}>{ending.body}</Text>
        <Text style={styles.section}>ONLARA NE OLDU?</Text>
        {arcEndings(save.flags).map((a) => (
          <View key={a.name} style={styles.arc}>
            <Avatar name={a.name} color={a.color} avatar={a.avatar} size={40} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.arcName}>{a.name}</Text>
              <Text style={styles.arcText}>{a.text}</Text>
            </View>
          </View>
        ))}
        <View style={styles.table}>
          {rows.map(([k, v]) => (
            <View key={k} style={styles.row}>
              <Text style={styles.key}>{k}</Text>
              <Text style={styles.value}>{v}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <PrimaryButton label="BAŞTAN BAŞLA" onPress={onRestart} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  scroll: { padding: 20, gap: 16 },
  kicker: { fontFamily: fonts.regular, fontSize: body(12), letterSpacing: 2, color: colors.muted },
  title: { fontFamily: fonts.bold, fontSize: 30, letterSpacing: 3, color: colors.warm },
  body: { fontFamily: fonts.regular, fontSize: body(15), lineHeight: body(23), color: colors.paper },
  section: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 2, color: colors.muted, marginTop: 8 },
  arc: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  arcName: { fontFamily: fonts.bold, fontSize: 14, color: colors.warm },
  arcText: { fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(20), color: colors.paper },
  table: { borderTopWidth: 3, borderTopColor: colors.line, paddingTop: 12, gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  key: { fontFamily: fonts.regular, fontSize: body(13), color: colors.muted },
  value: { fontFamily: fonts.semibold, fontSize: 13, color: colors.paper },
  footer: { paddingHorizontal: 16 },
});
