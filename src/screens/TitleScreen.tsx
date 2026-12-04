import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import RainWindow from '../components/RainWindow';
import SettingsSheet from '../components/SettingsSheet';
import { PrimaryButton } from '../components/ui';
import { body, colors, fonts } from '../theme';

type Props = {
  /** Day the saved game continues from, or null when there is nothing to continue. */
  savedDay: number | null;
  onContinue: () => void;
  onNewGame: () => void;
};

export default function TitleScreen({ savedDay, onContinue, onNewGame }: Props) {
  const insets = useSafeAreaInsets();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);

  const newGame = () => {
    // Starting over wipes the save, so ask once.
    if (savedDay != null && !confirmNew) setConfirmNew(true);
    else onNewGame();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <RainWindow height={220} />
      <View style={styles.center}>
        <Text style={styles.logo}>AKIŞ</Text>
        <Text style={styles.tagline}>Huzur Bakanlığı · İçerik Denetim Birimi</Text>
        <Text style={styles.tagline}>Selvara. Yağmur hiç dinmiyor.</Text>
      </View>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {savedDay != null ? <PrimaryButton label={`DEVAM ET · GÜN ${savedDay}`} onPress={onContinue} /> : null}
        <PrimaryButton
          label={confirmNew ? 'EMİN MİSİN? KAYIT SİLİNİR' : 'YENİ OYUN'}
          tone={savedDay != null ? 'navy' : 'warm'}
          onPress={newGame}
        />
        <Pressable style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]} onPress={() => setSettingsOpen(true)}>
          <Text style={styles.linkText}>AYARLAR</Text>
        </Pressable>
      </View>
      <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 24 },
  logo: { fontFamily: fonts.bold, fontSize: 64, letterSpacing: 10, color: colors.paper },
  tagline: { fontFamily: fonts.regular, fontSize: body(13), color: colors.muted, textAlign: 'center', letterSpacing: 1 },
  footer: { paddingHorizontal: 16, gap: 12 },
  link: { alignItems: 'center', paddingVertical: 12 },
  linkText: { fontFamily: fonts.semibold, fontSize: 14, letterSpacing: 2, color: colors.muted },
});
