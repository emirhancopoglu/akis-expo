import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Scene from '../components/Scene';
import { PrimaryButton, TopBar } from '../components/ui';
import { sfx, SoundName } from '../engine/audio';
import type { Broadcast } from '../engine/radio';
import { body, colors, fonts } from '../theme';

/** Milliseconds per letter; the voice blips on every other letter. */
const TYPE_MS = 32;
const VOICES: SoundName[] = ['voice_1', 'voice_2', 'voice_3'];
/** S-09, the kitchen radio, is drawn 2:1 (960x480). */
const SCENE_RATIO = 960 / 480;

type Props = { day: number; broadcast: Broadcast; onDone: () => void };

// The kitchen radio before the bulletin: the ministry's announcer types out the morning,
// then reads the news that follows from yesterday's decisions.
export default function RadioScreen({ day, broadcast, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
      <Scene name="S-09" height={Math.round(width / SCENE_RATIO)} label="Mutfak masasında eski bir radyo" />
      <OnAir talking={!done} />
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

/** A small red "on air" light that blinks while the announcer is talking. */
function OnAir({ talking }: { talking: boolean }) {
  const [blink, setBlink] = useState(true);
  useEffect(() => {
    if (!talking) return;
    const id = setInterval(() => setBlink((b) => !b), 500);
    return () => clearInterval(id);
  }, [talking]);
  const lit = talking && blink;
  return (
    <View style={styles.onAir}>
      <View style={[styles.onAirDot, { backgroundColor: lit ? colors.danger : colors.line }]} />
      <Text style={[styles.onAirText, { color: talking ? colors.danger : colors.muted }]}>
        {talking ? 'YAYINDA' : 'YAYIN BİTTİ'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.night },
  onAir: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 14 },
  onAirDot: { width: 8, height: 8 },
  onAirText: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2 },
  scroll: { padding: 20, gap: 12 },
  station: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.warm },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 2, color: colors.muted, marginTop: 6 },
  text: { fontFamily: fonts.regular, fontSize: body(15), lineHeight: body(22), color: colors.paper },
  news: { color: '#e8d9a8' },
  hint: { fontFamily: fonts.regular, fontSize: body(11), color: colors.muted, textAlign: 'center' },
  footer: { paddingHorizontal: 16, gap: 10 },
});
