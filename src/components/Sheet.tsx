import { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '../theme';
import PixelIcon from './PixelIcon';

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
};

// Bottom drawer used by the rulebook, inspect view and tag picker.
export default function Sheet({ visible, title, subtitle, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={styles.head} onPress={onClose}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.close}>
              <Text style={styles.subtitle}>{subtitle ?? 'kapat'}</Text>
              <PixelIcon name="down" size={11} color={colors.bg} />
            </View>
          </Pressable>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(13,15,22,0.6)' },
  sheet: {
    maxHeight: '75%',
    backgroundColor: colors.paper,
    borderTopWidth: 4,
    borderTopColor: colors.night,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 3,
    borderBottomColor: colors.bg,
  },
  title: { fontFamily: fonts.bold, fontSize: 14, color: colors.bg },
  close: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subtitle: { fontFamily: fonts.semibold, fontSize: 12, color: colors.bg },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { padding: 16, gap: 10 },
});
