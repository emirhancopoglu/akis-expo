import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { onSettingsChange, Settings, settings, updateSettings } from '../settings';
import { colors, fonts } from '../theme';
import Sheet from './Sheet';

const rows: { key: keyof Settings; label: string }[] = [
  { key: 'sound', label: 'Ses efektleri' },
  { key: 'music', label: 'Müzik' },
  { key: 'ambience', label: 'Yağmur sesi' },
  { key: 'haptics', label: 'Titreşim' },
];

type Props = { visible: boolean; onClose: () => void; title?: string; subtitle?: string; children?: React.ReactNode };

export default function SettingsSheet({ visible, onClose, title = 'AYARLAR', subtitle, children }: Props) {
  const [s, setS] = useState(settings);
  useEffect(() => onSettingsChange(setS), []);

  return (
    <Sheet visible={visible} title={title} subtitle={subtitle} onClose={onClose}>
      {rows.map((r) => (
        <Pressable
          key={r.key}
          accessibilityRole="switch"
          accessibilityState={{ checked: s[r.key] }}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          onPress={() => updateSettings({ [r.key]: !s[r.key] })}
        >
          <Text style={styles.label}>{r.label}</Text>
          <View style={[styles.box, s[r.key] && styles.boxOn]}>
            <Text style={[styles.state, s[r.key] && styles.stateOn]}>{s[r.key] ? 'AÇIK' : 'KAPALI'}</Text>
          </View>
        </Pressable>
      ))}
      {children}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 3,
    borderColor: colors.bg,
    paddingHorizontal: 12,
    height: 52,
  },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.bg },
  box: { minWidth: 78, borderWidth: 3, borderColor: colors.inkMuted, paddingVertical: 4, alignItems: 'center' },
  boxOn: { borderColor: colors.bg, backgroundColor: colors.bg },
  state: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: colors.inkMuted },
  stateOn: { color: colors.warm },
});
