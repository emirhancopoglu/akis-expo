import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, TopBar } from '../components/ui';
import { sfx, SoundName } from '../engine/audio';
import type { Broadcast } from '../engine/radio';
import { body, colors, fonts } from '../theme';

/** Milliseconds per letter; the voice blips on every other letter. */
const TYPE_MS = 32;
const VOICES: SoundName[] = ['voice_1', 'voice_2', 'voice_3'];

type Props = { day: number; broadcast: Broadcast; onDone: () => void };

// The kitchen radio before the bulletin: the ministry's announcer types out the morning,
// then reads the news that follows from yesterday's decisions.
export default function RadioScreen({ day, broadcast, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const parts = useMemo(() => [broadcast.text, ...broadcast.news], [broadcast]);
  const script = useMemo(() => parts.join(''), [parts]);
  const [shown, setShown] = useState(0);
  const pos = useRef(0);
  const done = shown >= script.length;
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => {
      const n = pos.current;
      if (n >= script.length) return;
      pos.current = n + 1;
      setShown(n + 1);
      if (script[n].trim() && n % 2 === 0) sfx(VOICES[Math.floor(Math.random() * VOICES.length)], 0.45);
    }, TYPE_MS);
    return () => clearInterval(id);
  }, [done, script]);

  const showAll = () => {
    pos.current = script.length;
    setShown(script.length);
  };

  // Each part gets the letters typed so far, in order.
  let left = shown;
  const visible = parts.map((p) => {
    const take = Math.max(0, Math.min(p.length, left));
    left -= take;
    return p.slice(0, take);
  });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <TopBar left={`GÜN ${day} · 06:55`} right="Mutfak" />
      <RadioSet talking={!done} />
      <Pressable style={{ flex: 1 }} onPress={showAll} accessibilityLabel="Yayını hızlı geç">
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.scroll}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          <Text style={styles.station}>SELVARA RADYOSU · SABAH HABERLERİ</Text>
          <Text style={styles.text}>{visible[0]}</Text>
          {broadcast.news.length > 0 && visible[1] ? <Text style={styles.label}>DÜNDEN HABERLER</Text> : null}
          {visible.slice(1).map((t, i) =>
            t ? (
              <Text key={i} style={[styles.text, styles.news]}>
                · {t}
              </Text>
            ) : null,
          )}
        </ScrollView>
      </Pressable>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {!done ? <Text style={styles.hint}>dokun: hepsini göster</Text> : null}
        <PrimaryButton label="BÜLTENE GEÇ" onPress={onDone} />
      </View>
    </View>
  );
}

/** A pixel kitchen radio: wooden case, speaker grille, tuning dial, a lamp that glows while someone talks. */
function RadioSet({ talking }: { talking: boolean }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!talking) return;
    const id = setInterval(() => setBlink((b) => !b), 260);
    return () => clearInterval(id);
  }, [talking]);
  const lit = talking && blink;
  return (
    <View style={styles.radioWrap}>
      <View style={styles.radio}>
        <View style={styles.grille}>
          {Array.from({ length: 6 }, (_, i) => (
            <View key={i} style={styles.grilleRow} />
          ))}
        </View>
        <View style={styles.right}>
          <View style={styles.dial}>
            <View style={styles.needle} />
          </View>
          <View style={styles.knobs}>
            <View style={[styles.lamp, { backgroundColor: lit ? colors.warm : '#5a3a18' }]} />
            <View style={styles.knob} />
            <View style={styles.knob} />
          </View>
        </View>
      </View>
      <View style={styles.feet}>
        <View style={styles.foot} />
        <View style={styles.foot} />
      </View>
    </View>
  );
}

const WOOD = '#6b4426';
const WOOD_DARK = '#3d2614';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  radioWrap: { alignItems: 'center', paddingTop: 22, paddingBottom: 6 },
  radio: {
    width: 230,
    height: 104,
    backgroundColor: WOOD,
    borderWidth: 4,
    borderColor: WOOD_DARK,
    flexDirection: 'row',
    padding: 10,
    gap: 10,
  },
  grille: { flex: 1, backgroundColor: '#2a1a0e', padding: 6, justifyContent: 'space-between' },
  grilleRow: { height: 4, backgroundColor: '#8a6a44' },
  right: { width: 84, justifyContent: 'space-between' },
  dial: { height: 34, backgroundColor: '#e8d9a8', borderWidth: 3, borderColor: WOOD_DARK, justifyContent: 'center' },
  needle: { position: 'absolute', left: 34, top: 2, bottom: 2, width: 3, backgroundColor: colors.dangerDeep },
  knobs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lamp: { width: 12, height: 12, borderWidth: 2, borderColor: WOOD_DARK },
  knob: { width: 22, height: 22, backgroundColor: '#2a1a0e', borderWidth: 3, borderColor: '#8a6a44' },
  feet: { width: 200, flexDirection: 'row', justifyContent: 'space-between' },
  foot: { width: 16, height: 6, backgroundColor: WOOD_DARK },
  scroll: { padding: 20, gap: 12 },
  station: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.warm },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.muted, marginTop: 6 },
  text: { fontFamily: fonts.regular, fontSize: body(15), lineHeight: body(22), color: colors.paper },
  news: { color: '#e8d9a8' },
  hint: { fontFamily: fonts.regular, fontSize: body(11), color: colors.muted, textAlign: 'center' },
  footer: { paddingHorizontal: 16, gap: 10 },
});
