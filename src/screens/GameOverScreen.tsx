import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Scene from '../components/Scene';
import { PrimaryButton } from '../components/ui';
import { body, colors, fonts } from '../theme';

export type GameOverReason = 'fired' | 'evicted' | 'demo_end';

const copy: Record<GameOverReason, { title: string; body: string; button: string }> = {
  fired: {
    title: 'KOVULDUN',
    body: 'Bir günde üç uyarı. Ertesi sabah kapı çalındı. Görev Telefonuna el konuldu.',
    button: 'SON KAYITTAN DEVAM',
  },
  evicted: {
    title: 'TAHLİYE',
    body: 'Üç gündür kira ödenmedi. Ev sahibi kapıya kilit vurdu. Görev Telefonu bir koliye kaldırıldı.',
    button: 'SON KAYITTAN DEVAM',
  },
  demo_end: {
    title: 'PROTOTİP SONU',
    body: 'Şimdilik bu kadar. Deniz telefonu şarja takıyor. Yağmur dinmiyor.',
    button: 'BAŞTAN BAŞLA',
  },
};

// GDD early ending: the phone is taken; the last saved day reopens.
export default function GameOverScreen({ reason, day, onRestart }: { reason: GameOverReason; day: number; onRestart: () => void }) {
  const insets = useSafeAreaInsets();
  const c = copy[reason];
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
      <Scene name="E-01" height={280} label="Boş oda, masada bırakılmış telefon" />
      <View style={styles.body}>
        <Text style={[styles.title, reason !== 'demo_end' && { color: colors.danger }]}>{c.title}</Text>
        <Text style={styles.day}>Gün {day}</Text>
        <Text style={styles.text}>{c.body}</Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton label={c.button} onPress={onRestart} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night, justifyContent: 'space-between' },
  body: { paddingHorizontal: 24, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 36, letterSpacing: 4, color: colors.paper },
  day: { fontFamily: fonts.regular, fontSize: body(13), color: colors.muted, letterSpacing: 2 },
  text: { fontFamily: fonts.regular, fontSize: body(16), lineHeight: body(24), color: colors.paper },
  footer: { paddingHorizontal: 16 },
});
