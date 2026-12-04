import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Avatar from '../components/Avatar';
import DiarySheet from '../components/DiarySheet';
import { PrimaryButton, SecondaryButton, TopBar } from '../components/ui';
import { dayConfig } from '../data';
import { activeRules, newRules } from '../engine/rules';
import { feedFor } from '../engine/shift';
import { body, colors, fonts } from '../theme';

// GDD morning step (20-30 s): new rules, Halis Bey's note, today's quota.
type Props = {
  day: number;
  lastWarnings: number;
  flags: string[];
  /** ÖZGE agreement so far in percent, once she has made suggestions. */
  ozgeUyum: number | null;
  onStart: () => void;
};

export default function BulletinScreen({ day, lastWarnings, flags, ozgeUyum, onStart }: Props) {
  const insets = useSafeAreaInsets();
  const config = dayConfig(day);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const fresh = newRules(day);
  const older = activeRules(day).filter((r) => r.from_day !== day && !r.info);
  const quota = feedFor(day, flags).length;
  // Halis Bey remembers yesterday's mistakes.
  const note = (lastWarnings > 0 ? `Dün ${lastWarnings} hata yaptın, #0417. ` : '') + config.halis_note;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <TopBar left={`GÜN ${day} · 07:00`} right="Moderatör #0417" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.paper}>
          <View style={styles.paperHead}>
            <Text style={styles.ministry}>HUZUR BAKANLIĞI</Text>
            <Text style={styles.bulletin}>GÜNÜN BÜLTENİ</Text>
          </View>

          {fresh.length === 0 ? (
            <Text style={styles.noRule}>Bugün yeni kural yok.</Text>
          ) : (
            fresh.map((r) => (
              <View key={r.id} style={styles.newRule}>
                <Text style={styles.newRuleBadge}>{r.info ? 'DUYURU' : 'YENİ KURAL'} · {r.code}</Text>
                <Text style={styles.newRuleText}>{r.text}</Text>
              </View>
            ))
          )}

          {older.length > 0 ? (
            <View style={styles.list}>
              <Text style={styles.listLabel}>YÜRÜRLÜKTEKİ KURALLAR</Text>
              {older.map((r) => (
                <Text key={r.id} style={styles.listItem}>
                  {r.code}. {r.text}
                </Text>
              ))}
            </View>
          ) : null}

          {ozgeUyum != null ? <Text style={styles.listLabel}>ÖZGE UYUMUN: %{ozgeUyum}</Text> : null}

          <View style={styles.stampRow}>
            <Text style={styles.stamp}>ONAYLANDI</Text>
          </View>
        </View>

        <View style={styles.note}>
          <Avatar name="Halis" color={colors.lineSoft} avatar="A-02" size={48} />
          <View style={styles.bubble}>
            <Text style={styles.bubbleName}>Denetçi Halis Bey</Text>
            <Text style={styles.bubbleText}>{note}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.quota}>
          Bugünkü kota: {quota} gönderi
        </Text>
        <SecondaryButton label="DEFTER" onPress={() => setDiaryOpen(true)} />
        <PrimaryButton label="VARDİYAYA BAŞLA" onPress={onStart} />
      </View>
      <DiarySheet visible={diaryOpen} day={day - 1} flags={flags} onClose={() => setDiaryOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: 16, gap: 20 },
  paper: {
    backgroundColor: colors.paper,
    borderWidth: 4,
    borderColor: colors.night,
    shadowColor: colors.night,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  paperHead: { backgroundColor: colors.line, paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
  ministry: { fontFamily: fonts.regular, fontSize: body(11), letterSpacing: 2, color: '#c7cbe0' },
  bulletin: { fontFamily: fonts.bold, fontSize: 17, letterSpacing: 1, color: colors.paper },
  noRule: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkMuted, margin: 12 },
  newRule: {
    margin: 12,
    marginTop: 18,
    borderWidth: 3,
    borderColor: colors.danger,
    backgroundColor: '#f6ddd8',
    padding: 10,
    paddingTop: 14,
  },
  newRuleBadge: {
    position: 'absolute',
    top: -11,
    left: 8,
    backgroundColor: colors.danger,
    color: '#fff',
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  newRuleText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.bg },
  list: { paddingHorizontal: 12, paddingBottom: 4, gap: 4 },
  listLabel: { fontFamily: fonts.regular, fontSize: body(11), letterSpacing: 2, color: colors.inkMuted },
  listItem: { fontFamily: fonts.regular, fontSize: body(13), lineHeight: body(18), color: colors.bg },
  stampRow: { alignItems: 'flex-end', padding: 12 },
  stamp: {
    borderWidth: 3,
    borderColor: colors.line,
    color: colors.line,
    fontFamily: fonts.bold,
    fontSize: 12,
    letterSpacing: 2,
    paddingHorizontal: 10,
    paddingVertical: 4,
    transform: [{ rotate: '-6deg' }],
  },
  note: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bubble: { flex: 1, backgroundColor: colors.panel, borderWidth: 3, borderColor: colors.lineSoft, padding: 10, gap: 4 },
  bubbleName: { fontFamily: fonts.regular, fontSize: body(12), color: colors.muted },
  bubbleText: { fontFamily: fonts.regular, fontSize: body(14), lineHeight: body(19), color: colors.paper },
  footer: { paddingHorizontal: 16, gap: 10 },
  quota: { fontFamily: fonts.regular, fontSize: body(11), color: colors.muted, textAlign: 'center' },
});
