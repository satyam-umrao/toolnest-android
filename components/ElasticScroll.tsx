import React, { useContext, useImperativeHandle } from "react";
import { Platform, ScrollView, View, type ScrollViewProps } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Motion } from "./ui";

function eventTime() {
  "worklet";
  return performance.now();
}

const spring = { damping: 24, stiffness: 250, mass: 0.8 };
type Props = React.ComponentProps<typeof ScrollView>;

// VirtualizedList attaches its own scroll ref and event handlers to this element.
export function renderElasticScroll(props: ScrollViewProps) {
  return <ElasticScroll {...props} />;
}

export function ElasticScroll(props: Props) {
  const motion = useContext(Motion);
  if (Platform.OS !== "android")
    return <ScrollView {...props} bounces={motion} directionalLockEnabled />;
  return <AndroidScroll {...props} motion={motion} />;
}

function AndroidScroll({ motion, ref, ...props }: Props & { motion: boolean }) {
  const horizontal = !!props.horizontal;
  const enabled = motion && props.scrollEnabled !== false;
  // GestureDetector may wrap the view ref. Only the original animated ref
  // supports offset observation. Expose the actual view to list and screen refs.
  const scrollRef = useAnimatedRef<typeof ScrollView>();
  const offset = useScrollOffset(enabled ? scrollRef : null);
  useImperativeHandle(ref, () => scrollRef.current!, [scrollRef]);
  const content = useSharedValue(0);
  const viewport = useSharedValue(0);
  const shift = useSharedValue(0);
  const pull = useSharedValue(0);
  const release = useSharedValue({ speed: 0, time: 0 });

  // Observe the native scroll gesture without taking over its fling or taps.
  const pan = Gesture.Pan().enabled(enabled).maxPointers(1);
  if (horizontal) pan.activeOffsetX([-9, 9]).failOffsetY([-9, 9]);
  else pan.activeOffsetY([-9, 9]).failOffsetX([-9, 9]);
  pan
    .onBegin(() => {
      "worklet";
      release.value = { speed: 0, time: 0 };
      pull.value = 0;
    })
    .onChange((e) => {
      "worklet";
      const delta = horizontal ? e.changeX : e.changeY;
      const end = Math.max(0, content.value - viewport.value);
      const next = pull.value + delta;
      const outward = next > 0 ? offset.value <= 1 : offset.value >= end - 1;
      pull.value = outward ? next : 0;
      // Increasing resistance caps the displacement even on very long pulls.
      const limit = Math.min(72, viewport.value * 0.2);
      shift.value = limit * Math.tanh((pull.value * 0.44) / Math.max(1, limit));
    })
    .onEnd((e, success) => {
      "worklet";
      if (success && !pull.value) {
        release.value = {
          speed: horizontal ? e.velocityX : e.velocityY,
          time: eventTime(),
        };
      }
    })
    .onFinalize(() => {
      "worklet";
      if (pull.value) shift.value = withSpring(0, spring);
      pull.value = 0;
    });

  // A quick flick that reaches an edge after release gets a smaller rebound.
  useAnimatedReaction(
    () => offset.value,
    (position, previous) => {
      if (!enabled || previous === null || position === previous) return;
      const { speed, time } = release.value;
      const end = content.value - viewport.value;
      const atEdge = speed > 0 ? position <= 1 : position >= end - 1;
      const age = eventTime() - time;
      if (end <= 1 || !atEdge || age > 650 || Math.abs(speed) < 450) return;
      release.value = { speed: 0, time: 0 };
      const distance =
        Math.max(-24, Math.min(24, speed * 0.006)) * (1 - age / 700);
      shift.value = withSequence(
        withTiming(distance, { duration: 75 }),
        withSpring(0, spring),
      );
    },
  );
  const elastic = useAnimatedStyle(() => ({
    transform: horizontal
      ? [{ translateX: shift.value }]
      : [{ translateY: shift.value }],
  }));
  return (
    <View
      style={{
        overflow: "hidden",
        flexGrow: horizontal ? 0 : 1,
        flexShrink: 1,
      }}
    >
      <GestureDetector gesture={Gesture.Simultaneous(Gesture.Native(), pan)}>
        <Animated.ScrollView
          {...props}
          ref={scrollRef}
          style={[props.style, enabled && elastic]}
          decelerationRate={enabled ? 0.989 : "normal"}
          overScrollMode="never"
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            viewport.set(horizontal ? width : height);
            props.onLayout?.(e);
          }}
          onContentSizeChange={(width, height) => {
            content.set(horizontal ? width : height);
            props.onContentSizeChange?.(width, height);
          }}
        />
      </GestureDetector>
    </View>
  );
}
