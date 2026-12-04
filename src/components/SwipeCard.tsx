import {
  Ref,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
} from "react-native";

import type { Post } from "../engine/types";
import { colors, fonts } from "../theme";
import PostCard from "./PostCard";

export type SwipeCardHandle = {
  /** Animate the card off screen as if swiped, then report the decision. */
  fling: (decision: "approve" | "delete" | "report") => void;
  /** True while the card is flying off; other actions must wait for the decision. */
  isBusy: () => boolean;
};

type Props = {
  post: Post;
  width: number;
  onDecide: (decision: "approve" | "delete" | "report") => void;
  onTagRequest: () => void;
  /** False before tagging unlocks: swiping up does nothing. */
  canTag?: boolean;
  onInspect: () => void;
  /** A tap without dragging, e.g. to open the post's comments. */
  onTap?: () => void;
  ref?: Ref<SwipeCardHandle>;
};

const SWIPE_X = 110;
const SWIPE_UP = 110;
const LONG_PRESS_MS = 450;
const MOVE_SLOP = 8;
const native = Platform.OS !== "web";

// GDD controls: right = approve, left = delete, up = tag, long press = inspect.
// While dragging the card tilts and tints (red delete, green approve).
export default function SwipeCard({
  post,
  width,
  onDecide,
  onTagRequest,
  canTag = true,
  onInspect,
  onTap,
  ref,
}: Props) {
  const [pan] = useState(() => new Animated.ValueXY());
  const [enter] = useState(() => new Animated.Value(0));
  const busy = useRef(false);

  // Each new post drops onto the desk instead of popping in.
  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      useNativeDriver: native,
      friction: 7,
      tension: 80,
    }).start();
  }, [enter]);
  const handlers = useRef({ onDecide, onTagRequest, onInspect, onTap });
  useLayoutEffect(() => {
    handlers.current = { onDecide, onTagRequest, onInspect, onTap };
  });

  const springBack = () =>
    Animated.spring(pan, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: native,
      friction: 6,
    }).start();

  // Report flies off to the left like delete: the post is removed either way.
  const flyOut = (decision: "approve" | "delete" | "report") => {
    if (busy.current) return;
    busy.current = true;
    Animated.timing(pan, {
      toValue: { x: decision === "approve" ? 600 : -600, y: 40 },
      duration: 180,
      useNativeDriver: native,
    }).start(() => handlers.current.onDecide(decision));
  };

  useImperativeHandle(ref, () => ({
    fling: flyOut,
    isBusy: () => busy.current,
  }));

  // PanResponder callbacks run on touch events, never during render; the compiler
  // cannot see that through PanResponder.create, so the refs rule misfires here.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() => {
    const g0: {
      timer: ReturnType<typeof setTimeout> | null;
      longPressed: boolean;
    } = {
      timer: null,
      longPressed: false,
    };
    const clear = () => {
      if (g0.timer) clearTimeout(g0.timer);
      g0.timer = null;
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !busy.current,
      onMoveShouldSetPanResponder: () => !busy.current,
      onPanResponderGrant: () => {
        g0.longPressed = false;
        g0.timer = setTimeout(() => {
          g0.longPressed = true;
          handlers.current.onInspect();
        }, LONG_PRESS_MS);
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) > MOVE_SLOP || Math.abs(g.dy) > MOVE_SLOP) clear();
        if (!g0.longPressed) pan.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: (_, g) => {
        clear();
        if (g0.longPressed) return springBack();
        if (Math.abs(g.dx) <= MOVE_SLOP && Math.abs(g.dy) <= MOVE_SLOP) {
          springBack();
          return handlers.current.onTap?.();
        }
        if (g.dx > SWIPE_X) return flyOut("approve");
        if (g.dx < -SWIPE_X) return flyOut("delete");
        if (g.dy < -SWIPE_UP && Math.abs(g.dx) < SWIPE_X) {
          springBack();
          return handlers.current.onTagRequest();
        }
        springBack();
      },
      onPanResponderTerminate: () => {
        clear();
        springBack();
      },
    });
  });

  const rotate = pan.x.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ["-12deg", "0deg", "12deg"],
  });
  const deleteOpacity = pan.x.interpolate({
    inputRange: [-SWIPE_X, -20],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  const approveOpacity = pan.x.interpolate({
    inputRange: [20, SWIPE_X],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const tagOpacity = pan.y.interpolate({
    inputRange: [-SWIPE_UP, -20],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        // On web a drag that starts on text would select it instead of moving the card.
        noSelect,
        {
          opacity: enter,
          transform: [
            { translateX: pan.x },
            { translateY: pan.y },
            { rotate },
            {
              scale: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [0.92, 1],
              }),
            },
          ],
        },
      ]}
    >
      <PostCard post={post} width={width} />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tint,
          {
            backgroundColor: colors.danger,
            opacity: Animated.multiply(deleteOpacity, 0.25),
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tint,
          {
            backgroundColor: colors.ok,
            opacity: Animated.multiply(approveOpacity, 0.25),
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stamp,
          styles.stampLeft,
          { borderColor: colors.danger, opacity: deleteOpacity },
        ]}
      >
        <Text style={[styles.stampText, { color: colors.danger }]}>SİL</Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stamp,
          styles.stampRight,
          { borderColor: colors.ok, opacity: approveOpacity },
        ]}
      >
        <Text style={[styles.stampText, { color: "#2f8a3a" }]}>ONAY</Text>
      </Animated.View>
      {canTag ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.stamp,
            styles.stampTop,
            { borderColor: colors.ozge, opacity: tagOpacity },
          ]}
        >
          <Text style={[styles.stampText, { color: colors.ozge }]}>ETİKET</Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const noSelect = (
  Platform.OS === "web" ? { userSelect: "none" } : {}
) as object;

const styles = StyleSheet.create({
  tint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  stamp: {
    position: "absolute",
    top: 70,
    borderWidth: 4,
    paddingHorizontal: 12,
    paddingVertical: 2,
    backgroundColor: "rgba(236,232,220,0.7)",
  },
  stampLeft: { right: 18, transform: [{ rotate: "14deg" }] },
  stampRight: { left: 18, transform: [{ rotate: "-14deg" }] },
  stampTop: { alignSelf: "center", top: 110 },
  stampText: { fontFamily: fonts.bold, fontSize: 26, letterSpacing: 3 },
});
