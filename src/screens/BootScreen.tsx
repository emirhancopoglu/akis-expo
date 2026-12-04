import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tapDecision, wrongDecision } from '../engine/haptics';
import { clearSave, GameSave, loadSave, newSave, writeSave } from '../save';
import { colors, fonts } from '../theme';

// Phase 0 check screen: proves fonts, palette, safe area, save and haptics
// work on the device. Replaced by the real day loop in Phase 1.
export default function BootScreen() {
  const insets = useSafeAreaInsets();
  const [save, setSave] = useState<GameSave | null>(null);

  useEffect(() => {
    (async () => {
      const current = (await loadSave()) ?? newSave();
      const next = { ...current, launches: current.launches + 1 };
      await writeSave(next);
      setSave(next);
    })();
  }, []);

  const reset = async () => {
    await clearSave();
    const fresh = newSave();
    await writeSave(fresh);
    setSave(fresh);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <Text style={styles.caption}>GÜN {save?.day ?? '-'} · 07:00</Text>
        <Text style={styles.caption}>Moderatör #0417</Text>
      </View>

      <View style={styles.center}>
        <Text style={styles.logo}>AKIŞ</Text>
        <Text style={styles.sub}>Huzur Bakanlığı · Görev Telefonu</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>KAYIT TESTİ</Text>
          <Text style={styles.cardText}>Açılış sayısı: {save?.launches ?? '…'}</Text>
          <Text style={styles.cardHint}>Uygulamayı kapatıp aç; sayı artmalı.</Text>
        </View>
      </View>

      <View style={styles.buttons}>
        <View style={styles.row}>
          <Pressable style={[styles.btn, styles.btnDanger]} onPress={wrongDecision}>
            <Text style={[styles.btnText, { color: colors.dangerText }]}>HATA TİTREŞİMİ</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.btnOk]} onPress={tapDecision}>
            <Text style={[styles.btnText, { color: colors.okText }]}>KISA TİTREŞİM</Text>
          </Pressable>
        </View>
        <Pressable style={styles.cta} onPress={reset}>
          <Text style={styles.ctaText}>KAYDI SIFIRLA</Text>
        </Pressable>
        <Text style={styles.platform}>Platform: {Platform.OS}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.night,
    borderBottomWidth: 4,
    borderBottomColor: colors.line,
  },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, letterSpacing: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  logo: { fontFamily: fonts.bold, fontSize: 56, color: colors.paper, letterSpacing: 8 },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  card: {
    marginTop: 32,
    alignSelf: 'stretch',
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderColor: colors.night,
    padding: 12,
    gap: 4,
    shadowColor: colors.night,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  cardLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.inkMuted },
  cardText: { fontFamily: fonts.bold, fontSize: 18, color: colors.bg },
  cardHint: { fontFamily: fonts.regular, fontSize: 12, color: colors.inkMuted },
  buttons: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, height: 52, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  btnDanger: { backgroundColor: colors.dangerBg, borderColor: colors.danger },
  btnOk: { backgroundColor: colors.okBg, borderColor: colors.ok },
  btnText: { fontFamily: fonts.semibold, fontSize: 12 },
  cta: {
    height: 56,
    backgroundColor: colors.warm,
    borderWidth: 4,
    borderColor: colors.night,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 2, color: colors.bg },
  platform: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, textAlign: 'center' },
});
