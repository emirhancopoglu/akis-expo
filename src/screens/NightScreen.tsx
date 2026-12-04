import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Avatar from '../components/Avatar';
import RainWindow from '../components/RainWindow';
import { PrimaryButton } from '../components/ui';
import { authors } from '../data';
import { sfx } from '../engine/audio';
import { addEffect, nightFor } from '../engine/economy';
import { tapDecision } from '../engine/haptics';
import type { HiddenStats } from '../save';
import { colors, fonts } from '../theme';

type Sender = { name: string; color: string; avatar?: string };

const senders: Record<string, Sender> = {
  halis: { name: 'Denetçi Halis Bey', color: colors.lineSoft, avatar: 'A-02' },
  bilinmeyen: { name: 'Bilinmeyen numara', color: colors.warm, avatar: 'V-12' },
};

function sender(id: string): Sender {
  if (senders[id]) return senders[id];
  const a = authors[id];
  return a ? { name: a.name, color: a.color, avatar: a.avatar } : { name: id, color: colors.muted };
}

export type NightOutcome = { stats: HiddenStats; flags: string[]; spent: number };

type Props = {
  day: number;
  flags: string[];
  stats: HiddenStats;
  savings: number;
  motherHealth: number;
  onSleep: (outcome: NightOutcome) => void;
};

// GDD night (optional): private messages, Yankı ciphers, short talks with Ela.
export default function NightScreen({ day, flags, stats: dayStats, savings, motherHealth, onSleep }: Props) {
  const insets = useSafeAreaInsets();
  const messages = nightFor(day, flags, dayStats);
  const [picked, setPicked] = useState<Record<string, number>>({});

  // GDD: the mother's cough at night. The sicker she is, the louder.
  useEffect(() => {
    const id = setTimeout(() => sfx('cough', 0.35 + (3 - motherHealth) * 0.2), 1200);
    return () => clearTimeout(id);
  }, [motherHealth]);

  const sleep = () => {
    const stats: HiddenStats = { sadakat: 0, vicdan: 0, para: 0, yanki: 0 };
    const gained: string[] = [];
    let spent = 0;
    for (const m of messages) {
      const i = picked[m.id];
      if (i != null) {
        addEffect(stats, gained, m.replies?.[i]?.effects);
        spent += m.replies?.[i]?.cost ?? 0;
      }
    }
    onSleep({ stats, flags: gained, spent });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <RainWindow height={120} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>GECE · {day}. GÜN</Text>
        {messages.length === 0 ? <Text style={styles.narration}>Telefon sessiz. Sadece yağmur.</Text> : null}
        {messages.map((m) => {
          if (m.from === 'ev') {
            return (
              <Text key={m.id} style={styles.narration}>
                {m.text}
              </Text>
            );
          }
          const s = sender(m.from);
          const choice = picked[m.id];
          return (
            <View key={m.id} style={styles.thread}>
              <View style={styles.incoming}>
                <Avatar name={s.name} color={s.color} avatar={s.avatar} size={32} />
                <View style={styles.bubble}>
                  <Text style={styles.from}>{s.name}</Text>
                  <Text style={styles.text}>{m.text}</Text>
                </View>
              </View>
              {m.replies && choice == null
                ? m.replies.map((r, i) => (
                    <Pressable
                      key={r.text}
                      // A reply that costs more than the savings cannot be chosen.
                      disabled={(r.cost ?? 0) > savings}
                      accessibilityState={{ disabled: (r.cost ?? 0) > savings }}
                      style={({ pressed }) => [
                        styles.replyOption,
                        (r.cost ?? 0) > savings && { opacity: 0.35 },
                        pressed && { opacity: 0.7 },
                      ]}
                      onPress={() => {
                        tapDecision();
                        setPicked((p) => ({ ...p, [m.id]: i }));
                      }}
                    >
                      <Text style={styles.replyOptionText}>{r.text}</Text>
                    </Pressable>
                  ))
                : null}
              {m.replies && choice != null ? (
                <View style={styles.outgoing}>
                  <Text style={styles.outgoingText}>{m.replies[choice].text}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <PrimaryButton label="UYU" tone="navy" onPress={sleep} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  scroll: { padding: 16, gap: 18 },
  title: { fontFamily: fonts.bold, fontSize: 18, letterSpacing: 2, color: colors.paper },
  narration: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.muted, fontStyle: 'italic' },
  thread: { gap: 8 },
  incoming: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', maxWidth: '90%' },
  bubble: { flex: 1, backgroundColor: colors.panel, borderWidth: 3, borderColor: colors.lineSoft, padding: 10, gap: 4 },
  from: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.paper },
  replyOption: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.lineSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  replyOptionText: { fontFamily: fonts.regular, fontSize: 14, color: colors.paper },
  outgoing: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.line, paddingHorizontal: 12, paddingVertical: 8 },
  outgoingText: { fontFamily: fonts.regular, fontSize: 14, color: colors.paper },
  footer: { paddingHorizontal: 16 },
});
