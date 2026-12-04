import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PixelIcon from '../components/PixelIcon';
import RainWindow from '../components/RainWindow';
import { PrimaryButton } from '../components/ui';
import { playMusic, sfx } from '../engine/audio';
import { body, colors, fonts } from '../theme';

// Short opening before day 1: who Deniz is and why the job matters.
const pages = [
  "Selvara. Üç aydır yağmur dinmiyor.\nRadyo her sabah aynı marşı çalıyor, sonra aynı cümleyi söylüyor: \"Her şey yolunda.\"",
  "Kuzey'den haber gelmiyor. Telefonlar çekmiyor, otobüsler gitmiyor.\nBakanlığa göre barajda \"bakım çalışması\" var.",
  "Şehirde tek bir sosyal ağ kaldı: Akış.\nNe yazılırsa orada yazılıyor. Ne silinirse orada siliniyor.",
  "Adın Deniz. Annen hasta, ilacı her ay daha pahalı.\nKardeşin Ela on yedi yaşında. Dün sokaktan bir kedi buldu, adını Pamuk koydu.",
  "Bu sabah kapının önünde bir zarf vardı. İçinde bir telefon ve bir kart:\n\"Huzur Bakanlığı · Moderatör #0417\"",
  "İşin basit. Gönderiler akar.\nKurala uyanı sağa kaydırıp onayla, uymayanı sola kaydırıp sil.\nKotanı doldur. Soru sorma.",
];

export default function IntroScreen({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;
  // The first page mentions the radio's march, so the radio plays.
  useEffect(() => playMusic(page === 0 ? 'radio_march' : 'title', 0.4), [page]);

  const next = () => {
    sfx('tap', 0.6);
    if (last) onDone();
    else setPage((p) => p + 1);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <RainWindow height={140} />
      <Pressable style={[styles.skip, { top: insets.top + 12 }]} onPress={onDone} accessibilityLabel="Girişi atla">
        <Text style={styles.skipText}>ATLA</Text>
        <PixelIcon name="skip" size={11} color={colors.muted} />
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
  skip: { position: 'absolute', right: 12, padding: 10, zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  skipText: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: colors.muted },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 28 },
  text: { fontFamily: fonts.regular, fontSize: body(18), lineHeight: body(28), color: colors.paper },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 10, height: 10, backgroundColor: colors.line },
  footer: { paddingHorizontal: 16 },
});
