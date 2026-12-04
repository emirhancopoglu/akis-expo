import { Pressable, StyleSheet, Text } from 'react-native';

import type { TagLabel } from '../engine/types';
import { colors, fonts } from '../theme';
import Sheet from './Sheet';

export const TAG_LABELS: { id: TagLabel; text: string }[] = [
  { id: 'yalan_haber', text: 'YALAN HABER' },
  { id: 'inceleniyor', text: 'İNCELENİYOR' },
];

type Props = { visible: boolean; onPick: (label: TagLabel) => void; onClose: () => void };

// GDD: swipe up to tag, the middle road when a rule allows it.
export default function TagPicker({ visible, onPick, onClose }: Props) {
  return (
    <Sheet visible={visible} title="ETİKETLE" subtitle="vazgeç ▼" onClose={onClose}>
      {TAG_LABELS.map((t) => (
        <Pressable key={t.id} style={styles.option} onPress={() => onPick(t.id)}>
          <Text style={styles.text}>{t.text}</Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  option: {
    height: 52,
    borderWidth: 3,
    borderColor: colors.ozge,
    backgroundColor: colors.ozgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: fonts.bold, fontSize: 15, letterSpacing: 2, color: colors.ozgeText },
});
