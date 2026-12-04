import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import RainWindow from '../components/RainWindow';
import { PrimaryButton } from '../components/ui';
import { sfx } from '../engine/audio';
import { colors, fonts } from '../theme';

// Short opening before day 1: who Deniz is and why the job matters.
const pages = [
  'Selvara. Üç aydır yağmur dinmiyor.\nRadyo her sabah aynı şeyi söylüyor: "Her şey yolunda."',
  'Adın Deniz. Annen hasta, ilacı her ay pahalanıyor.\nKız kardeşin Ela on yedi yaşında, okula gidiyor. Bir de kedisi var: Pamuk.',
  'Dün kapına bir zarf bırakıldı. İçinde bir telefon ve bir kart:\n"Huzur Bakanlığı · Moderatör #0417"',
  'İşin basit. Gönderiler akar.\nSağa kaydır: onayla. Sola kaydır: sil.\nKurallara uy. Kotanı doldur. Soru sorma.',
];

export default function IntroScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;

  const next = () => {
    sfx('tap', 0.6);
    if (last) onDone();
    else setPage((p) => p + 1);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <RainWindow height={140} />
      <Pressable style={[styles.skip, { top: insets.top + 12 }]} onPress={onDone} accessibilityLabel="Girişi atla">
        <Text style={styles.skipText}>ATLA ▶▶</Text>
      </Pressable>
      <Pressable style={styles.body} onPress={next}>
        <Text style={styles.text}>{pages[page]}</Text>
        <View style={styles.dots}>
          {pages.map((_, i) => (
            <View key={i} style={[styles.dot, i <= page && { backgroundColor: colors.warm }]} />
          ))}
        </View>
      </Pressable>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <PrimaryButton label={last ? 'TELEFONU AÇ' : 'DEVAM'} onPress={next} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  skip: { position: 'absolute', right: 12, padding: 8, zIndex: 1 },
  skipText: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: colors.muted },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 28 },
  text: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 28, color: colors.paper },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 10, height: 10, backgroundColor: colors.line },
  footer: { paddingHorizontal: 16 },
});
