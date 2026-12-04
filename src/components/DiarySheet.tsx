import { StyleSheet, Text, View } from 'react-native';

import { cluesFound, diaryUpTo, people } from '../engine/diary';
import { body, colors, fonts } from '../theme';
import Avatar from './Avatar';
import Sheet from './Sheet';

type Props = { visible: boolean; day: number; flags: string[]; onClose: () => void };

// Deniz's notebook: who is who, what happened each day, what the magnifier turned up.
// It is the player's way back into the story after a break.
export default function DiarySheet({ visible, day, flags, onClose }: Props) {
  const clues = cluesFound(flags);
  return (
    <Sheet visible={visible} title="DENİZ'İN DEFTERİ" onClose={onClose}>
      <Text style={styles.label}>KİŞİLER</Text>
      {people(day, flags).map((p) => (
        <View key={p.name} style={styles.person}>
          <Avatar name={p.name} color={colors.lineSoft} avatar={p.avatar} size={36} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{p.name}</Text>
            <Text style={styles.text}>{p.text}</Text>
          </View>
        </View>
      ))}

      {clues.length ? (
        <>
          <Text style={styles.label}>İNCELERKEN NOT ALDIKLARIM</Text>
          {clues.map((c) => (
            <Text key={c.text} style={[styles.text, styles.clue]}>
              {c.day}. gün · {c.text}
            </Text>
          ))}
        </>
      ) : null}

      <Text style={styles.label}>GÜNLÜK</Text>
      {diaryUpTo(day, flags).map((l) => (
        <Text key={`${l.day}-${l.text}`} style={styles.text}>
          <Text style={styles.day}>{l.day}. gün · </Text>
          {l.text}
        </Text>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 2, color: colors.inkMuted, marginTop: 6 },
  person: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  name: { fontFamily: fonts.bold, fontSize: 14, color: colors.bg },
  text: { fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(20), color: colors.bg },
  day: { fontFamily: fonts.semibold, color: colors.inkMuted },
  clue: { color: '#7a4708' },
});
